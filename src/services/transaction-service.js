/**
 * LIBRAX Transaction Service
 * Issue, Return, Reservations (FCFS Queue), Fines, Dashboard KPIs & Analytics
 */
import { getState, updateState, appendAuditLog, generateUniqueId } from './storage.js';
import { isStudentMembershipValid } from './student-service.js';
import {
  todayISO,
  addDays,
  parseLocalDate,
  calculateOverdueDays,
  isValidDateOrder,
  monthKey,
  formatMonthLabel
} from '../utils/date-utils.js';
import { LibraxError } from '../utils/error-handler.js';

/**
 * Evaluates all 14-step eligibility & reservation checks before issuing a book.
 */
export function evaluateIssueEligibility(studentId, bookId, issueDate = todayISO()) {
  const state = getState();
  const student = state.students.find((s) => s.studentId === studentId) || null;
  const book = state.books.find((b) => b.bookId === bookId) || null;

  const studentActiveLoans = state.transactions.filter(
    (t) => t.studentId === studentId && t.status === 'Issued'
  );
  const studentOverdueLoans = studentActiveLoans.filter(
    (t) => calculateOverdueDays(t.dueDate, issueDate) > 0
  );
  const duplicateActiveLoan = studentActiveLoans.find((t) => t.bookId === bookId) || null;

  // Reservation queue check: if someone else is 'Ready for Collection' and only 1 copy left
  const bookReservations = state.reservations
    .filter((r) => r.bookId === bookId && (r.status === 'Pending' || r.status === 'Ready for Collection'))
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));

  const readyHold = bookReservations.find((r) => r.status === 'Ready for Collection');
  const blockedByHold = Boolean(
    book &&
    readyHold &&
    readyHold.studentId !== studentId &&
    book.availableCopies <= 1
  );

  const checks = [
    {
      label: 'Valid Student Record',
      passed: Boolean(student),
      detail: student ? `${student.fullName} (${student.studentId})` : 'Select a valid registered student.'
    },
    {
      label: 'Active & Unexpired Membership',
      passed: Boolean(student && isStudentMembershipValid(student)),
      detail: student
        ? student.status !== 'Active'
          ? 'Account is Inactive.'
          : !isStudentMembershipValid(student)
            ? `Membership expired on ${student.membershipExpiry}.`
            : `Active until ${student.membershipExpiry}`
        : 'Pending student selection'
    },
    {
      label: 'Borrowing Limit Check',
      passed: Boolean(student && studentActiveLoans.length < student.borrowingLimit),
      detail: student
        ? `${studentActiveLoans.length} / ${student.borrowingLimit} books currently issued`
        : 'Pending student selection'
    },
    {
      label: 'No Overdue Books Restriction',
      passed: Boolean(student && studentOverdueLoans.length === 0),
      detail: student
        ? studentOverdueLoans.length > 0
          ? `${studentOverdueLoans.length} overdue book(s) must be returned first.`
          : 'Clear (0 overdue books)'
        : 'Pending student selection'
    },
    {
      label: 'Valid Book & Copy Availability',
      passed: Boolean(book && book.availableCopies > 0),
      detail: book
        ? book.availableCopies > 0
          ? `${book.availableCopies} of ${book.totalCopies} copies available`
          : '0 copies available — place a reservation instead'
        : 'Select a catalog book'
    },
    {
      label: 'No Duplicate Active Issue',
      passed: Boolean(!duplicateActiveLoan),
      detail: duplicateActiveLoan
        ? `Student already holds this book (${duplicateActiveLoan.transactionId}).`
        : 'No duplicate active loan'
    },
    {
      label: 'Reservation Queue Priority',
      passed: Boolean(!blockedByHold),
      detail: blockedByHold
        ? `Last copy is held for reservation ${readyHold.reservationId} (${readyHold.studentId}).`
        : readyHold && readyHold.studentId === studentId
          ? `Matches student's Ready reservation (${readyHold.reservationId})`
          : 'No conflicting holds'
    }
  ];

  const eligible = checks.every((c) => c.passed);
  const dueDate = addDays(issueDate, state.settings.borrowingPeriodDays);

  return { eligible, student, book, checks, issueDate, dueDate, readyHold };
}

export function issueBook({ studentId, bookId, issueDate = todayISO() }) {
  if (!parseLocalDate(issueDate)) {
    throw new LibraxError('INVALID_DATES', 'Please select a valid issue date.');
  }
  const evaluation = evaluateIssueEligibility(studentId, bookId, issueDate);

  if (!evaluation.student) {
    throw new LibraxError('RECORD_NOT_FOUND', 'Selected student ID does not exist.');
  }
  if (!isStudentMembershipValid(evaluation.student)) {
    throw new LibraxError(
      'STUDENT_INACTIVE',
      `${evaluation.student.fullName} has an ${evaluation.student.status.toLowerCase()} or expired membership.`,
      'Activate/renew membership in Student Management first.'
    );
  }
  if (!evaluation.book) {
    throw new LibraxError('RECORD_NOT_FOUND', 'Selected book ID does not exist.');
  }
  if (evaluation.book.availableCopies <= 0) {
    throw new LibraxError(
      'BOOK_UNAVAILABLE',
      `"${evaluation.book.title}" currently has 0 available copies.`,
      'Use the Reservations module to join the queue.'
    );
  }

  const failingCheck = evaluation.checks.find((c) => !c.passed);
  if (failingCheck) {
    const codeMap = {
      'Borrowing Limit Check': 'BORROW_LIMIT_REACHED',
      'No Overdue Books Restriction': 'OVERDUE_RESTRICTION',
      'No Duplicate Active Issue': 'DUPLICATE_ACTIVE_ISSUE'
    };
    throw new LibraxError(
      codeMap[failingCheck.label] || 'VALIDATION_FAILED',
      failingCheck.detail
    );
  }

  return updateState((draft) => {
    const book = draft.books.find((b) => b.bookId === bookId);
    const student = draft.students.find((s) => s.studentId === studentId);
    if (!book || book.availableCopies <= 0) {
      throw new LibraxError('BOOK_UNAVAILABLE', 'Book copy became unavailable.');
    }

    const txnId = generateUniqueId('TXN', draft.transactions, 'transactionId');
    const dueDate = addDays(issueDate, draft.settings.borrowingPeriodDays);

    const txn = {
      transactionId: txnId,
      studentId,
      bookId,
      issueDate,
      dueDate,
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    };

    book.availableCopies -= 1;
    draft.transactions.unshift(txn);

    // If student had an active/ready reservation for this book, mark Collected
    const res = draft.reservations.find(
      (r) =>
        r.bookId === bookId &&
        r.studentId === studentId &&
        (r.status === 'Ready for Collection' || r.status === 'Pending')
    );
    if (res) {
      res.status = 'Collected';
      res.notes = `Collected via transaction ${txnId}`;
    }

    appendAuditLog(
      draft,
      'BOOK_ISSUED',
      `Issued "${book.title}" (${book.bookId}) to ${student.fullName} (${student.studentId}). Due ${dueDate}.`
    );

    return {
      transaction: txn,
      student,
      book,
      settings: draft.settings
    };
  });
}

export function previewReturn(transactionId, returnDate = todayISO()) {
  const state = getState();
  const txn = state.transactions.find((t) => t.transactionId === transactionId);
  if (!txn) return null;
  const student = state.students.find((s) => s.studentId === txn.studentId) || null;
  const book = state.books.find((b) => b.bookId === txn.bookId) || null;
  const overdueDays = calculateOverdueDays(txn.dueDate, returnDate);
  const fineAmount = overdueDays * Number(state.settings.finePerDay || 5);
  return { txn, student, book, returnDate, overdueDays, fineAmount, finePerDay: state.settings.finePerDay };
}

export function returnBook(transactionId, returnDate = todayISO()) {
  const current = getState();
  const txn = current.transactions.find((t) => t.transactionId === transactionId);
  if (!txn) {
    throw new LibraxError('RECORD_NOT_FOUND', `Transaction "${transactionId}" was not found.`);
  }
  if (txn.status === 'Returned') {
    throw new LibraxError('ALREADY_RETURNED', `Transaction ${transactionId} has already been returned on ${txn.returnDate}.`);
  }
  if (!isValidDateOrder(txn.issueDate, returnDate)) {
    throw new LibraxError('INVALID_DATES', `Return date (${returnDate}) cannot be earlier than issue date (${txn.issueDate}).`);
  }

  return updateState((draft) => {
    const targetTxn = draft.transactions.find((t) => t.transactionId === transactionId);
    const book = draft.books.find((b) => b.bookId === targetTxn.bookId);
    const student = draft.students.find((s) => s.studentId === targetTxn.studentId);

    const overdueDays = calculateOverdueDays(targetTxn.dueDate, returnDate);
    const fineAmount = overdueDays * Number(draft.settings.finePerDay || 5);

    targetTxn.status = 'Returned';
    targetTxn.returnDate = returnDate;
    targetTxn.overdueDays = overdueDays;
    targetTxn.fineAmount = fineAmount;

    if (book) {
      book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
    }

    let createdFine = null;
    if (fineAmount > 0) {
      createdFine = {
        fineId: generateUniqueId('FINE', draft.fines, 'fineId'),
        transactionId: targetTxn.transactionId,
        studentId: targetTxn.studentId,
        bookId: targetTxn.bookId,
        overdueDays,
        amount: fineAmount,
        status: 'Outstanding',
        createdAt: returnDate,
        paidAt: null,
        paymentMethod: null
      };
      draft.fines.unshift(createdFine);
    }

    // Check FCFS reservation queue for this book
    let notifiedReservation = null;
    const nextPending = draft.reservations
      .filter((r) => r.bookId === targetTxn.bookId && r.status === 'Pending')
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))[0];

    if (nextPending) {
      nextPending.status = 'Ready for Collection';
      nextPending.collectionDeadline = addDays(returnDate, draft.settings.reservationCollectionDays || 3);
      nextPending.notified = true;
      nextPending.notes = `Copy returned (${targetTxn.transactionId}); held until ${nextPending.collectionDeadline}`;
      notifiedReservation = { ...nextPending };
      const resStudent = draft.students.find((s) => s.studentId === nextPending.studentId);
      if (resStudent) {
        notifiedReservation.studentName = resStudent.fullName;
      }
    }

    appendAuditLog(
      draft,
      'BOOK_RETURNED',
      `Returned "${book?.title || targetTxn.bookId}" from ${student?.fullName || targetTxn.studentId}. Overdue: ${overdueDays}d, Fine: ${draft.settings.currency}${fineAmount}.`
    );

    return {
      transaction: targetTxn,
      student,
      book,
      fine: createdFine,
      notifiedReservation,
      settings: draft.settings
    };
  });
}

// ============================================================================
// RESERVATION SYSTEM (FCFS QUEUE)
// ============================================================================

export function getReservationsWithDetails() {
  const state = getState();
  return state.reservations.map((r) => {
    const student = state.students.find((s) => s.studentId === r.studentId);
    const book = state.books.find((b) => b.bookId === r.bookId);
    const queue = state.reservations
      .filter((q) => q.bookId === r.bookId && (q.status === 'Pending' || q.status === 'Ready for Collection'))
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
    const position = queue.findIndex((q) => q.reservationId === r.reservationId);
    return {
      ...r,
      studentName: student?.fullName || r.studentId,
      bookTitle: book?.title || r.bookId,
      availableCopies: book?.availableCopies ?? 0,
      queuePosition: position >= 0 ? position + 1 : null
    };
  });
}

export function createReservation({ studentId, bookId, notes = '' }) {
  const state = getState();
  const student = state.students.find((s) => s.studentId === studentId);
  const book = state.books.find((b) => b.bookId === bookId);

  if (!student) throw new LibraxError('RECORD_NOT_FOUND', 'Select a valid student.');
  if (!isStudentMembershipValid(student)) {
    throw new LibraxError('STUDENT_INACTIVE', `${student.fullName} is inactive or expired and cannot reserve books.`);
  }
  if (!book) throw new LibraxError('RECORD_NOT_FOUND', 'Select a valid book.');

  if (book.availableCopies > 0) {
    throw new LibraxError(
      'VALIDATION_FAILED',
      `"${book.title}" currently has ${book.availableCopies} available copy/copies.`,
      'Issue the book directly from the Issue & Return page instead of reserving.'
    );
  }

  const duplicate = state.reservations.find(
    (r) =>
      r.studentId === studentId &&
      r.bookId === bookId &&
      (r.status === 'Pending' || r.status === 'Ready for Collection')
  );
  if (duplicate) {
    throw new LibraxError(
      'DUPLICATE_RESERVATION',
      `${student.fullName} already has an active reservation (${duplicate.reservationId}) for "${book.title}".`
    );
  }

  const alreadyBorrowed = state.transactions.find(
    (t) => t.studentId === studentId && t.bookId === bookId && t.status === 'Issued'
  );
  if (alreadyBorrowed) {
    throw new LibraxError(
      'DUPLICATE_ACTIVE_ISSUE',
      `${student.fullName} already holds a borrowed copy of "${book.title}".`
    );
  }

  return updateState((draft) => {
    const reservation = {
      reservationId: generateUniqueId('RES', draft.reservations, 'reservationId'),
      studentId,
      bookId,
      requestedAt: todayISO(),
      status: 'Pending',
      collectionDeadline: null,
      notified: false,
      notes: notes.trim() || 'Added to FCFS reservation queue'
    };
    draft.reservations.unshift(reservation);
    appendAuditLog(draft, 'RESERVATION_CREATED', `${student.fullName} reserved "${book.title}" (${reservation.reservationId}).`);
    return reservation;
  });
}

export function approveReservation(reservationId) {
  const state = getState();
  const res = state.reservations.find((r) => r.reservationId === reservationId);
  if (!res) throw new LibraxError('RECORD_NOT_FOUND', 'Reservation not found.');
  if (res.status !== 'Pending') {
    throw new LibraxError('VALIDATION_FAILED', `Only Pending reservations can be approved (current: ${res.status}).`);
  }

  return updateState((draft) => {
    const target = draft.reservations.find((r) => r.reservationId === reservationId);
    const deadline = addDays(todayISO(), draft.settings.reservationCollectionDays || 3);
    target.status = 'Ready for Collection';
    target.collectionDeadline = deadline;
    target.notified = true;
    target.notes = `Approved for collection until ${deadline}`;
    appendAuditLog(draft, 'RESERVATION_APPROVED', `Reservation ${target.reservationId} marked Ready for Collection until ${deadline}.`);
    return target;
  });
}

export function cancelReservation(reservationId) {
  const state = getState();
  const res = state.reservations.find((r) => r.reservationId === reservationId);
  if (!res) throw new LibraxError('RECORD_NOT_FOUND', 'Reservation not found.');

  return updateState((draft) => {
    const target = draft.reservations.find((r) => r.reservationId === reservationId);
    target.status = 'Cancelled';
    target.notes = `Cancelled on ${todayISO()}`;

    // Promote next pending student if a Ready hold was cancelled and copy is available
    let promoted = null;
    const book = draft.books.find((b) => b.bookId === target.bookId);
    if (book && book.availableCopies > 0) {
      const next = draft.reservations
        .filter((r) => r.bookId === target.bookId && r.status === 'Pending')
        .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))[0];
      if (next) {
        next.status = 'Ready for Collection';
        next.collectionDeadline = addDays(todayISO(), draft.settings.reservationCollectionDays || 3);
        next.notified = true;
        promoted = next;
      }
    }

    appendAuditLog(draft, 'RESERVATION_CANCELLED', `Reservation ${target.reservationId} cancelled.`);
    return { cancelled: target, promoted };
  });
}

export function expireOverdueReservations() {
  const today = todayISO();
  return updateState((draft) => {
    let expiredCount = 0;
    let promotedCount = 0;

    draft.reservations.forEach((r) => {
      if (r.status === 'Ready for Collection' && r.collectionDeadline && r.collectionDeadline < today) {
        r.status = 'Expired';
        r.notes = `Expired after deadline ${r.collectionDeadline}`;
        expiredCount += 1;

        const next = draft.reservations
          .filter((p) => p.bookId === r.bookId && p.status === 'Pending')
          .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))[0];
        if (next) {
          next.status = 'Ready for Collection';
          next.collectionDeadline = addDays(today, draft.settings.reservationCollectionDays || 3);
          next.notified = true;
          next.notes = `Promoted from queue after ${r.reservationId} expired`;
          promotedCount += 1;
        }
      }
    });

    if (expiredCount > 0) {
      appendAuditLog(
        draft,
        'RESERVATIONS_EXPIRED',
        `Expired ${expiredCount} uncollected reservation(s); promoted ${promotedCount} next in queue.`
      );
    }

    return { expiredCount, promotedCount };
  });
}

// ============================================================================
// FINES MANAGEMENT
// ============================================================================

export function getFinesWithDetails() {
  const state = getState();
  return state.fines.map((f) => {
    const student = state.students.find((s) => s.studentId === f.studentId);
    const book = state.books.find((b) => b.bookId === f.bookId);
    return {
      ...f,
      studentName: student?.fullName || f.studentId,
      bookTitle: book?.title || f.bookId
    };
  });
}

export function payFine(fineId, paymentMethod = 'UPI') {
  const current = getState();
  const fine = current.fines.find((f) => f.fineId === fineId);
  if (!fine) throw new LibraxError('RECORD_NOT_FOUND', 'Fine record not found.');
  if (fine.status === 'Paid') {
    throw new LibraxError('FINE_ALREADY_PAID', `Fine ${fineId} was already paid on ${fine.paidAt}.`);
  }

  return updateState((draft) => {
    const target = draft.fines.find((f) => f.fineId === fineId);
    const student = draft.students.find((s) => s.studentId === target.studentId);
    target.status = 'Paid';
    target.paidAt = todayISO();
    target.paymentMethod = paymentMethod;
    appendAuditLog(
      draft,
      'FINE_PAID',
      `Collected ${draft.settings.currency}${target.amount} fine (${target.fineId}) from ${student?.fullName || target.studentId} via ${paymentMethod}.`
    );
    return { fine: target, student, settings: draft.settings };
  });
}

// ============================================================================
// DASHBOARD & ANALYTICS AGGREGATIONS (ALWAYS LIVE FROM STORED RECORDS)
// ============================================================================

export function getDashboardMetrics() {
  const state = getState();
  const today = todayISO();

  const totalBooks = state.books.reduce((sum, b) => sum + Number(b.totalCopies || 0), 0);
  const availableBooks = state.books.reduce((sum, b) => sum + Number(b.availableCopies || 0), 0);
  const issuedBooks = state.transactions.filter((t) => t.status === 'Issued').length;
  const registeredStudents = state.students.length;
  const activeStudentsCount = state.students.filter((s) => s.status === 'Active').length;

  const overdueRecords = state.transactions
    .filter((t) => t.status === 'Issued')
    .map((t) => ({
      ...t,
      overdueDays: calculateOverdueDays(t.dueDate, today),
      studentName: state.students.find((s) => s.studentId === t.studentId)?.fullName || t.studentId,
      bookTitle: state.books.find((b) => b.bookId === t.bookId)?.title || t.bookId
    }))
    .filter((t) => t.overdueDays > 0)
    .sort((a, b) => b.overdueDays - a.overdueDays);

  const pendingReservations = state.reservations.filter(
    (r) => r.status === 'Pending' || r.status === 'Ready for Collection'
  ).length;

  const recentTransactions = state.transactions.slice(0, 6).map((t) => ({
    ...t,
    studentName: state.students.find((s) => s.studentId === t.studentId)?.fullName || t.studentId,
    bookTitle: state.books.find((b) => b.bookId === t.bookId)?.title || t.bookId
  }));

  const recentlyAddedBooks = [...state.books]
    .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)))
    .slice(0, 5);

  // Borrow counts per book from actual transactions
  const borrowCountMap = new Map();
  state.transactions.forEach((t) => {
    borrowCountMap.set(t.bookId, (borrowCountMap.get(t.bookId) || 0) + 1);
  });

  const mostBorrowedBooks = state.books
    .map((b) => ({ ...b, borrowCount: borrowCountMap.get(b.bookId) || 0 }))
    .sort((a, b) => b.borrowCount - a.borrowCount)
    .slice(0, 5);

  const categoryCounts = {};
  state.books.forEach((b) => {
    categoryCounts[b.category] = (categoryCounts[b.category] || 0) + Number(b.totalCopies || 0);
  });

  return {
    kpis: {
      totalTitles: state.books.length,
      totalBooks,
      availableBooks,
      issuedBooks,
      registeredStudents,
      activeStudentsCount,
      overdueBooks: overdueRecords.length,
      pendingReservations
    },
    recentTransactions,
    recentlyAddedBooks,
    mostBorrowedBooks,
    overdueRecords,
    categoryCounts
  };
}

export function getAnalyticsReport({ startDate = '', endDate = '' } = {}) {
  const state = getState();
  const today = todayISO();

  const filteredTxns = state.transactions.filter((t) => {
    if (startDate && t.issueDate < startDate) return false;
    if (endDate && t.issueDate > endDate) return false;
    return true;
  });

  const issuedCount = filteredTxns.length;
  const returnedCount = filteredTxns.filter((t) => t.status === 'Returned').length;
  const activeCount = filteredTxns.filter((t) => t.status === 'Issued').length;
  const overdueRecords = filteredTxns.filter(
    (t) => t.status === 'Issued' && calculateOverdueDays(t.dueDate, today) > 0
  );

  // Monthly trends
  const monthlyMap = new Map();
  filteredTxns.forEach((t) => {
    const key = monthKey(t.issueDate);
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, { key, label: formatMonthLabel(key), issued: 0, returned: 0 });
    }
    monthlyMap.get(key).issued += 1;
    if (t.status === 'Returned' && t.returnDate) {
      const rKey = monthKey(t.returnDate);
      if (!monthlyMap.has(rKey)) {
        monthlyMap.set(rKey, { key: rKey, label: formatMonthLabel(rKey), issued: 0, returned: 0 });
      }
      monthlyMap.get(rKey).returned += 1;
    }
  });

  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key));

  // Category popularity from transactions
  const categoryBorrows = {};
  filteredTxns.forEach((t) => {
    const book = state.books.find((b) => b.bookId === t.bookId);
    const cat = book?.category || 'Other';
    categoryBorrows[cat] = (categoryBorrows[cat] || 0) + 1;
  });

  // Most borrowed books
  const bookCounts = new Map();
  filteredTxns.forEach((t) => {
    bookCounts.set(t.bookId, (bookCounts.get(t.bookId) || 0) + 1);
  });
  const topBooks = Array.from(bookCounts.entries())
    .map(([bookId, count]) => {
      const b = state.books.find((item) => item.bookId === bookId);
      return { bookId, title: b?.title || bookId, author: b?.author || '', category: b?.category || '', count };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  // Fine collection
  const filteredFines = state.fines.filter((f) => {
    if (startDate && f.createdAt < startDate) return false;
    if (endDate && f.createdAt > endDate) return false;
    return true;
  });
  const totalPaidFines = filteredFines
    .filter((f) => f.status === 'Paid')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);
  const totalOutstandingFines = filteredFines
    .filter((f) => f.status === 'Outstanding')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  return {
    totalInventory: state.books.reduce((s, b) => s + Number(b.totalCopies || 0), 0),
    activeStudents: state.students.filter((s) => s.status === 'Active').length,
    issuedCount,
    returnedCount,
    activeCount,
    overdueCount: overdueRecords.length,
    monthlySeries,
    categoryBorrows,
    topBooks,
    totalPaidFines,
    totalOutstandingFines,
    filteredTxnsCount: filteredTxns.length
  };
}
