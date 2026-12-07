/**
 * LIBRAX Book Service – Catalog CRUD, Search, Filtering, Sorting & Pagination
 */
import { getState, updateState, appendAuditLog, generateUniqueId } from './storage.js';
import { validateBookInput } from '../utils/validators.js';
import { generateCoverDataURI } from '../utils/formatters.js';
import { todayISO } from '../utils/date-utils.js';
import { LibraxError } from '../utils/error-handler.js';

export function getAllBooks() {
  return getState().books;
}

export function getBookById(bookId) {
  return getState().books.find((b) => b.bookId === bookId) || null;
}

export function getBookCategories() {
  const cats = new Set(getState().books.map((b) => b.category).filter(Boolean));
  return Array.from(cats).sort();
}

export function getNextBookId() {
  return generateUniqueId('BK', getState().books, 'bookId');
}

export function addBook(bookData) {
  const current = getState();
  const validation = validateBookInput(bookData, current.books, null);
  if (!validation.valid) {
    const err = new LibraxError('VALIDATION_FAILED', 'Book details contain validation errors.');
    err.fieldErrors = validation.errors;
    throw err;
  }

  const cleanTitle = bookData.title.trim();
  const cleanCat = bookData.category.trim();
  const newBook = {
    bookId: bookData.bookId.trim().toUpperCase(),
    isbn: bookData.isbn.trim(),
    title: cleanTitle,
    author: bookData.author.trim(),
    publisher: bookData.publisher.trim(),
    category: cleanCat,
    publicationYear: Number(bookData.publicationYear),
    language: bookData.language.trim(),
    shelfNumber: bookData.shelfNumber.trim().toUpperCase(),
    totalCopies: Number(bookData.totalCopies),
    availableCopies: Number(bookData.availableCopies),
    description: String(bookData.description || '').trim(),
    coverImage: String(bookData.coverImage || '').trim() || generateCoverDataURI(cleanTitle, cleanCat),
    addedAt: todayISO()
  };

  updateState((draft) => {
    draft.books.unshift(newBook);
    appendAuditLog(draft, 'BOOK_ADDED', `Added book ${newBook.bookId}: "${newBook.title}" (${newBook.totalCopies} copies).`);
  });

  return newBook;
}

export function updateBook(bookId, bookData) {
  const current = getState();
  const existing = current.books.find((b) => b.bookId === bookId);
  if (!existing) {
    throw new LibraxError('RECORD_NOT_FOUND', `Book "${bookId}" does not exist.`);
  }

  const activeIssuedCount = current.transactions.filter(
    (t) => t.bookId === bookId && t.status === 'Issued'
  ).length;

  const validation = validateBookInput(bookData, current.books, bookId);
  if (!validation.valid) {
    const err = new LibraxError('VALIDATION_FAILED', 'Book update has validation errors.');
    err.fieldErrors = validation.errors;
    throw err;
  }

  if (Number(bookData.totalCopies) < activeIssuedCount) {
    const err = new LibraxError(
      'VALIDATION_FAILED',
      `Total copies cannot be less than currently issued copies (${activeIssuedCount}).`
    );
    err.fieldErrors = {
      totalCopies: `At least ${activeIssuedCount} copies are currently issued to students.`
    };
    throw err;
  }

  const maxAllowedAvailable = Number(bookData.totalCopies) - activeIssuedCount;
  if (Number(bookData.availableCopies) > maxAllowedAvailable) {
    const err = new LibraxError(
      'VALIDATION_FAILED',
      `Available copies cannot exceed ${maxAllowedAvailable} because ${activeIssuedCount} copy/copies are currently issued.`
    );
    err.fieldErrors = {
      availableCopies: `Max available is ${maxAllowedAvailable} (${activeIssuedCount} currently issued).`
    };
    throw err;
  }

  const cleanTitle = bookData.title.trim();
  const cleanCat = bookData.category.trim();

  return updateState((draft) => {
    const idx = draft.books.findIndex((b) => b.bookId === bookId);
    const updated = {
      ...draft.books[idx],
      bookId: bookData.bookId.trim().toUpperCase(),
      isbn: bookData.isbn.trim(),
      title: cleanTitle,
      author: bookData.author.trim(),
      publisher: bookData.publisher.trim(),
      category: cleanCat,
      publicationYear: Number(bookData.publicationYear),
      language: bookData.language.trim(),
      shelfNumber: bookData.shelfNumber.trim().toUpperCase(),
      totalCopies: Number(bookData.totalCopies),
      availableCopies: Number(bookData.availableCopies),
      description: String(bookData.description || '').trim(),
      coverImage: String(bookData.coverImage || '').trim() || generateCoverDataURI(cleanTitle, cleanCat)
    };
    draft.books[idx] = updated;
    appendAuditLog(draft, 'BOOK_UPDATED', `Updated book ${updated.bookId}: "${updated.title}".`);
    return updated;
  });
}

export function deleteBook(bookId) {
  const current = getState();
  const book = current.books.find((b) => b.bookId === bookId);
  if (!book) {
    throw new LibraxError('RECORD_NOT_FOUND', `Book "${bookId}" was not found.`);
  }

  const activeIssues = current.transactions.filter((t) => t.bookId === bookId && t.status === 'Issued');
  if (activeIssues.length > 0) {
    throw new LibraxError(
      'BOOK_IN_USE',
      `Cannot delete "${book.title}" because ${activeIssues.length} copy/copies are currently issued.`,
      'Return all active copies before deleting this book.'
    );
  }

  updateState((draft) => {
    draft.books = draft.books.filter((b) => b.bookId !== bookId);
    draft.reservations = draft.reservations.filter((r) => r.bookId !== bookId);
    appendAuditLog(draft, 'BOOK_DELETED', `Deleted book ${book.bookId}: "${book.title}".`);
  });
}

export function queryBooks({
  search = '',
  searchField = 'all',
  category = 'all',
  availability = 'all',
  sortBy = 'title-asc',
  page = 1,
  pageSize = 8
} = {}) {
  const q = search.trim().toLowerCase();
  let items = [...getAllBooks()];

  if (q) {
    items = items.filter((b) => {
      if (searchField === 'title') return b.title.toLowerCase().includes(q);
      if (searchField === 'author') return b.author.toLowerCase().includes(q);
      if (searchField === 'isbn') return b.isbn.toLowerCase().includes(q);
      return (
        b.bookId.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }

  if (category !== 'all') {
    items = items.filter((b) => b.category === category);
  }

  if (availability === 'available') {
    items = items.filter((b) => b.availableCopies > 0);
  } else if (availability === 'unavailable') {
    items = items.filter((b) => b.availableCopies === 0);
  }

  items.sort((a, b) => {
    switch (sortBy) {
      case 'title-desc':
        return b.title.localeCompare(a.title);
      case 'year-desc':
        return b.publicationYear - a.publicationYear;
      case 'year-asc':
        return a.publicationYear - b.publicationYear;
      case 'avail-desc':
        return b.availableCopies - a.availableCopies;
      case 'newest':
        return String(b.addedAt).localeCompare(String(a.addedAt));
      case 'title-asc':
      default:
        return a.title.localeCompare(b.title);
    }
  });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    total,
    page: safePage,
    totalPages
  };
}
