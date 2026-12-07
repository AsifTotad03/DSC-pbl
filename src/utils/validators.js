/**
 * LIBRAX Input Validators
 * Centralized validation for Books, Students, Settings, and Math Lab inputs.
 */
import { parseLocalDate, isValidDateOrder } from './date-utils.js';

export function isNonEmpty(val) {
  return typeof val === 'string' ? val.trim().length > 0 : val !== null && val !== undefined;
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/[\s\-+()]/g, '');
  return /^\d{10,13}$/.test(digits);
}

export function isValidISBN(isbn) {
  const clean = String(isbn || '').replace(/[\s-]/g, '');
  return /^(?:\d{10}|\d{13})$/.test(clean);
}

export function validateBookInput(data, existingBooks = [], editingBookId = null) {
  const errors = {};
  const currentYear = new Date().getFullYear() + 1;

  const bookId = String(data.bookId || '').trim();
  const isbn = String(data.isbn || '').trim();
  const title = String(data.title || '').trim();
  const author = String(data.author || '').trim();
  const publisher = String(data.publisher || '').trim();
  const category = String(data.category || '').trim();
  const language = String(data.language || '').trim();
  const shelfNumber = String(data.shelfNumber || '').trim();
  const year = Number(data.publicationYear);
  const totalCopies = Number(data.totalCopies);
  const availableCopies = Number(data.availableCopies);

  if (!bookId) errors.bookId = 'Book ID is required (e.g., BK-101).';
  if (!isbn) {
    errors.isbn = 'ISBN is required.';
  } else if (!isValidISBN(isbn)) {
    errors.isbn = 'Enter a valid 10- or 13-digit ISBN (hyphens allowed).';
  }
  if (!title) errors.title = 'Book title is required.';
  if (!author) errors.author = 'Author name is required.';
  if (!publisher) errors.publisher = 'Publisher name is required.';
  if (!category) errors.category = 'Category is required.';
  if (!language) errors.language = 'Language is required.';
  if (!shelfNumber) errors.shelfNumber = 'Shelf number is required.';

  if (!Number.isInteger(year) || year < 1800 || year > currentYear) {
    errors.publicationYear = `Enter a valid publication year between 1800 and ${currentYear}.`;
  }

  if (!Number.isInteger(totalCopies) || totalCopies < 1) {
    errors.totalCopies = 'Total copies must be a whole number of at least 1.';
  }

  if (!Number.isInteger(availableCopies) || availableCopies < 0) {
    errors.availableCopies = 'Available copies cannot be negative.';
  } else if (Number.isInteger(totalCopies) && availableCopies > totalCopies) {
    errors.availableCopies = 'Available copies cannot exceed total copies.';
  }

  const normalizedIsbn = isbn.replace(/[\s-]/g, '');
  const duplicateId = existingBooks.find(
    (b) => b.bookId.toLowerCase() === bookId.toLowerCase() && b.bookId !== editingBookId
  );
  if (duplicateId) {
    errors.bookId = `Book ID "${bookId}" already exists. Choose a unique ID.`;
  }

  const duplicateIsbn = existingBooks.find(
    (b) => b.isbn.replace(/[\s-]/g, '') === normalizedIsbn && b.bookId !== editingBookId
  );
  if (duplicateIsbn && normalizedIsbn) {
    errors.isbn = `ISBN "${isbn}" is already registered to "${duplicateIsbn.title}".`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateStudentInput(data, existingStudents = [], editingStudentId = null) {
  const errors = {};
  const studentId = String(data.studentId || '').trim();
  const fullName = String(data.fullName || '').trim();
  const email = String(data.email || '').trim();
  const phone = String(data.phone || '').trim();
  const department = String(data.department || '').trim();
  const course = String(data.course || '').trim();
  const semester = Number(data.semester);
  const borrowingLimit = Number(data.borrowingLimit);
  const registrationDate = String(data.registrationDate || '').trim();
  const membershipExpiry = String(data.membershipExpiry || '').trim();

  if (!studentId) errors.studentId = 'Student ID is required (e.g., STU-2026-01).';
  if (!fullName) errors.fullName = 'Full name is required.';
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address (e.g., name@college.edu).';
  }
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Enter a valid 10–13 digit phone number.';
  }
  if (!department) errors.department = 'Department is required.';
  if (!course) errors.course = 'Course is required.';
  if (!Number.isInteger(semester) || semester < 1 || semester > 10) {
    errors.semester = 'Semester must be a whole number between 1 and 10.';
  }
  if (!Number.isInteger(borrowingLimit) || borrowingLimit < 1 || borrowingLimit > 15) {
    errors.borrowingLimit = 'Borrowing limit must be between 1 and 15 books.';
  }

  if (!parseLocalDate(registrationDate)) {
    errors.registrationDate = 'Enter a valid registration date.';
  }
  if (!parseLocalDate(membershipExpiry)) {
    errors.membershipExpiry = 'Enter a valid membership expiry date.';
  } else if (registrationDate && !isValidDateOrder(registrationDate, membershipExpiry)) {
    errors.membershipExpiry = 'Membership expiry must be on or after the registration date.';
  }

  const duplicateId = existingStudents.find(
    (s) => s.studentId.toLowerCase() === studentId.toLowerCase() && s.studentId !== editingStudentId
  );
  if (duplicateId) {
    errors.studentId = `Student ID "${studentId}" is already registered.`;
  }

  const duplicateEmail = existingStudents.find(
    (s) => s.email.toLowerCase() === email.toLowerCase() && s.studentId !== editingStudentId
  );
  if (duplicateEmail && email) {
    errors.email = `Email "${email}" is already used by ${duplicateEmail.fullName}.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSettingsInput(data) {
  const errors = {};
  if (!isNonEmpty(data.libraryName)) errors.libraryName = 'Library name cannot be empty.';
  const borrowDays = Number(data.borrowingPeriodDays);
  if (!Number.isInteger(borrowDays) || borrowDays < 1 || borrowDays > 90) {
    errors.borrowingPeriodDays = 'Borrowing period must be between 1 and 90 days.';
  }
  const fineRate = Number(data.finePerDay);
  if (!Number.isFinite(fineRate) || fineRate < 0 || fineRate > 500) {
    errors.finePerDay = 'Fine per day must be between 0 and 500.';
  }
  const limit = Number(data.defaultBorrowingLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 15) {
    errors.defaultBorrowingLimit = 'Default borrowing limit must be between 1 and 15.';
  }
  const resHours = Number(data.reservationCollectionDays);
  if (!Number.isInteger(resHours) || resHours < 1 || resHours > 14) {
    errors.reservationCollectionDays = 'Reservation collection window must be 1–14 days.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
