/**
 * LIBRAX Student Service – Member CRUD, Profile & Borrowing Summaries
 */
import { getState, updateState, appendAuditLog, generateUniqueId } from './storage.js';
import { validateStudentInput } from '../utils/validators.js';
import { calculateOverdueDays, diffInDays, todayISO } from '../utils/date-utils.js';
import { LibraxError } from '../utils/error-handler.js';

export function getAllStudents() {
  return getState().students;
}

export function getStudentById(studentId) {
  return getState().students.find((s) => s.studentId === studentId) || null;
}

export function getNextStudentId() {
  return generateUniqueId('STU', getState().students, 'studentId');
}

export function isStudentMembershipValid(student) {
  if (!student) return false;
  if (student.status !== 'Active') return false;
  const remaining = diffInDays(todayISO(), student.membershipExpiry);
  return remaining !== null && remaining >= 0;
}

export function getStudentProfileSummary(studentId) {
  const state = getState();
  const student = state.students.find((s) => s.studentId === studentId);
  if (!student) return null;

  const history = state.transactions
    .filter((t) => t.studentId === studentId)
    .map((t) => {
      const book = state.books.find((b) => b.bookId === t.bookId);
      const overdueDays = t.status === 'Issued' ? calculateOverdueDays(t.dueDate) : t.overdueDays;
      return { ...t, bookTitle: book?.title || t.bookId, overdueDays };
    });

  const currentIssued = history.filter((t) => t.status === 'Issued');
  const overdueLoans = currentIssued.filter((t) => t.overdueDays > 0);
  const fineHistory = state.fines
    .filter((f) => f.studentId === studentId)
    .map((f) => {
      const book = state.books.find((b) => b.bookId === f.bookId);
      return { ...f, bookTitle: book?.title || f.bookId };
    });

  const outstandingFines = fineHistory
    .filter((f) => f.status === 'Outstanding')
    .reduce((sum, f) => sum + Number(f.amount || 0), 0);

  return {
    student,
    isMembershipValid: isStudentMembershipValid(student),
    history,
    currentIssued,
    overdueLoans,
    fineHistory,
    outstandingFines
  };
}

export function addStudent(studentData) {
  const current = getState();
  const validation = validateStudentInput(studentData, current.students, null);
  if (!validation.valid) {
    const err = new LibraxError('VALIDATION_FAILED', 'Student details contain validation errors.');
    err.fieldErrors = validation.errors;
    throw err;
  }

  const newStudent = {
    studentId: studentData.studentId.trim().toUpperCase(),
    fullName: studentData.fullName.trim(),
    email: studentData.email.trim().toLowerCase(),
    phone: studentData.phone.trim(),
    department: studentData.department.trim(),
    course: studentData.course.trim(),
    semester: Number(studentData.semester),
    membershipType: studentData.membershipType || 'Standard',
    registrationDate: studentData.registrationDate,
    membershipExpiry: studentData.membershipExpiry,
    borrowingLimit: Number(studentData.borrowingLimit),
    status: studentData.status || 'Active'
  };

  updateState((draft) => {
    draft.students.unshift(newStudent);
    appendAuditLog(draft, 'STUDENT_ADDED', `Registered student ${newStudent.studentId}: ${newStudent.fullName}.`);
  });

  return newStudent;
}

export function updateStudent(studentId, studentData) {
  const current = getState();
  const existing = current.students.find((s) => s.studentId === studentId);
  if (!existing) {
    throw new LibraxError('RECORD_NOT_FOUND', `Student "${studentId}" was not found.`);
  }

  const validation = validateStudentInput(studentData, current.students, studentId);
  if (!validation.valid) {
    const err = new LibraxError('VALIDATION_FAILED', 'Student update has validation errors.');
    err.fieldErrors = validation.errors;
    throw err;
  }

  return updateState((draft) => {
    const idx = draft.students.findIndex((s) => s.studentId === studentId);
    const updated = {
      ...draft.students[idx],
      studentId: studentData.studentId.trim().toUpperCase(),
      fullName: studentData.fullName.trim(),
      email: studentData.email.trim().toLowerCase(),
      phone: studentData.phone.trim(),
      department: studentData.department.trim(),
      course: studentData.course.trim(),
      semester: Number(studentData.semester),
      membershipType: studentData.membershipType || 'Standard',
      registrationDate: studentData.registrationDate,
      membershipExpiry: studentData.membershipExpiry,
      borrowingLimit: Number(studentData.borrowingLimit),
      status: studentData.status || 'Active'
    };
    draft.students[idx] = updated;
    appendAuditLog(draft, 'STUDENT_UPDATED', `Updated student ${updated.studentId}: ${updated.fullName} (${updated.status}).`);
    return updated;
  });
}

export function toggleStudentStatus(studentId) {
  const current = getState();
  const student = current.students.find((s) => s.studentId === studentId);
  if (!student) {
    throw new LibraxError('RECORD_NOT_FOUND', `Student "${studentId}" not found.`);
  }

  const nextStatus = student.status === 'Active' ? 'Inactive' : 'Active';
  return updateState((draft) => {
    const target = draft.students.find((s) => s.studentId === studentId);
    target.status = nextStatus;
    appendAuditLog(
      draft,
      nextStatus === 'Inactive' ? 'STUDENT_DEACTIVATED' : 'STUDENT_ACTIVATED',
      `${target.fullName} (${target.studentId}) marked ${nextStatus}. History preserved.`
    );
    return target;
  });
}

export function deleteStudent(studentId) {
  const current = getState();
  const student = current.students.find((s) => s.studentId === studentId);
  if (!student) {
    throw new LibraxError('RECORD_NOT_FOUND', `Student "${studentId}" not found.`);
  }

  const activeIssues = current.transactions.filter((t) => t.studentId === studentId && t.status === 'Issued');
  if (activeIssues.length > 0) {
    throw new LibraxError(
      'VALIDATION_FAILED',
      `Cannot delete ${student.fullName} while ${activeIssues.length} book(s) are still issued.`,
      'Deactivate the student instead to preserve borrowing history.'
    );
  }

  updateState((draft) => {
    draft.students = draft.students.filter((s) => s.studentId !== studentId);
    draft.reservations = draft.reservations.filter((r) => r.studentId !== studentId);
    appendAuditLog(draft, 'STUDENT_DELETED', `Removed student record ${student.studentId}: ${student.fullName}.`);
  });
}

export function queryStudents({ search = '', department = 'all', status = 'all' } = {}) {
  const q = search.trim().toLowerCase();
  return getAllStudents().filter((s) => {
    const matchQuery =
      !q ||
      s.studentId.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.course.toLowerCase().includes(q);
    const matchDept = department === 'all' || s.department === department;
    const matchStatus = status === 'all' || s.status === status;
    return matchQuery && matchDept && matchStatus;
  });
}
