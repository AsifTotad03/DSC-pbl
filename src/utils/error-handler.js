/**
 * LIBRAX Centralized Error Handling & User-Friendly Recovery
 */
import { showToast } from '../components/toast.js';

export class LibraxError extends Error {
  constructor(code, message, hint = '') {
    super(message);
    this.name = 'LibraxError';
    this.code = code;
    this.hint = hint;
  }
}

const FRIENDLY_MESSAGES = {
  VALIDATION_FAILED: 'Please fix the highlighted fields and try again.',
  STORAGE_READ_FAILED: 'Could not read saved library data. Default demonstration data was restored.',
  STORAGE_WRITE_FAILED: 'Could not save changes to browser storage. Free up storage space or export a backup.',
  STORAGE_QUOTA_EXCEEDED: 'Browser storage is full. Export a JSON backup and reset old records.',
  DUPLICATE_RECORD: 'A record with this identifier already exists.',
  RECORD_NOT_FOUND: 'The requested record could not be found.',
  BOOK_UNAVAILABLE: 'No available copies remain for this book. You can place a reservation instead.',
  STUDENT_INACTIVE: 'This student account is inactive or expired and cannot borrow books.',
  BORROW_LIMIT_REACHED: 'The student has reached their maximum borrowing limit.',
  OVERDUE_RESTRICTION: 'The student has overdue books that must be returned before borrowing more.',
  DUPLICATE_ACTIVE_ISSUE: 'This student already has an active loan for this book.',
  ALREADY_RETURNED: 'This transaction has already been marked as returned.',
  INVALID_DATES: 'The provided dates are invalid or out of sequence.',
  BOOK_IN_USE: 'Cannot delete a book that currently has issued copies.',
  FINE_ALREADY_PAID: 'This fine has already been settled.',
  DUPLICATE_RESERVATION: 'The student already has an active reservation for this book.',
  UNEXPECTED_ERROR: 'An unexpected error occurred while processing your request.'
};

export function handleAppError(error, context = 'Operation') {
  console.error(`[LIBRAX:${context}]`, error);

  if (error instanceof LibraxError) {
    const body = error.hint ? `${error.message} ${error.hint}` : error.message;
    showToast(body, 'error', `${context} Blocked`);
    return { ok: false, code: error.code, message: error.message, hint: error.hint };
  }

  if (error?.name === 'QuotaExceededError') {
    showToast(FRIENDLY_MESSAGES.STORAGE_QUOTA_EXCEEDED, 'error', 'Storage Quota Full');
    return { ok: false, code: 'STORAGE_QUOTA_EXCEEDED', message: FRIENDLY_MESSAGES.STORAGE_QUOTA_EXCEEDED };
  }

  const safeMsg = FRIENDLY_MESSAGES.UNEXPECTED_ERROR;
  showToast(`${safeMsg} Please retry.`, 'error', `${context} Failed`);
  return { ok: false, code: 'UNEXPECTED_ERROR', message: safeMsg };
}

export function attachGlobalErrorHandlers() {
  window.addEventListener('error', (event) => {
    console.error('[LIBRAX Global Error]', event.error || event.message);
    showToast('Something unexpected happened. Your saved data remains protected.', 'error', 'Application Notice');
  });

  window.addEventListener('unhandledrejection', (event) => {
    console.error('[LIBRAX Unhandled Promise]', event.reason);
    showToast('A background operation failed safely. Please retry.', 'warning', 'Operation Notice');
  });
}

export function applyFieldErrors(formElement, fieldErrors = {}) {
  if (!formElement) return;
  formElement.querySelectorAll('.field-error').forEach((el) => el.classList.remove('field-error'));
  formElement.querySelectorAll('.error-hint').forEach((el) => {
    el.textContent = '';
  });

  Object.entries(fieldErrors).forEach(([fieldName, message]) => {
    const input = formElement.querySelector(`[name="${fieldName}"]`);
    if (input) {
      input.classList.add('field-error');
    }
    const hint = formElement.querySelector(`[data-error-for="${fieldName}"]`);
    if (hint) {
      hint.textContent = message;
    }
  });
}
