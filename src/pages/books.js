/**
 * LIBRAX Book Management Page
 * Catalog Cards & Table View, Search (Title/Author/ISBN), Filters, Sort, Pagination & CRUD Modals.
 */
import {
  queryBooks,
  getBookCategories,
  getBookById,
  getNextBookId,
  addBook,
  updateBook,
  deleteBook
} from '../services/book-service.js';
import { openModal, closeModal } from '../components/modal.js';
import { confirmAction } from '../components/confirmation.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatDate, generateCoverDataURI } from '../utils/formatters.js';
import { applyFieldErrors, handleAppError } from '../utils/error-handler.js';
import { renderIcons } from '../utils/icons.js';

export function renderBooksPage(container) {
  const filters = {
    search: '',
    searchField: 'all',
    category: 'all',
    availability: 'all',
    sortBy: 'title-asc',
    page: 1,
    pageSize: 8,
    viewMode: 'cards'
  };

  function draw() {
    const categories = getBookCategories();
    const result = queryBooks(filters);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Book Catalog Management</h1>
          <p class="text-muted" style="margin:0;">Manage titles, ISBN validation, shelf locations, and live copy availability (${result.total} matching titles).</p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-primary" id="btn-add-book">
            <i data-lucide="plus" style="width:16px;height:16px;"></i>
            <span>Add New Book</span>
          </button>
        </div>
      </div>

      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="toolbar-group" style="flex:1;min-width:260px;">
            <div class="input-with-icon" style="flex:1;min-width:200px;">
              <span class="input-icon"><i data-lucide="search" style="width:16px;height:16px;"></i></span>
              <input type="search" class="form-control" id="book-search-input" placeholder="Search books..." value="${escapeHTML(filters.search)}" aria-label="Search books" />
            </div>
            <select class="form-control" id="book-search-field" style="width:auto;" aria-label="Search field">
              <option value="all" ${filters.searchField === 'all' ? 'selected' : ''}>All Fields</option>
              <option value="title" ${filters.searchField === 'title' ? 'selected' : ''}>By Title</option>
              <option value="author" ${filters.searchField === 'author' ? 'selected' : ''}>By Author</option>
              <option value="isbn" ${filters.searchField === 'isbn' ? 'selected' : ''}>By ISBN</option>
            </select>
          </div>

          <div class="toolbar-group">
            <select class="form-control" id="book-cat-filter" style="width:auto;" aria-label="Filter by category">
              <option value="all">All Categories</option>
              ${categories.map((c) => `<option value="${escapeHTML(c)}" ${filters.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
            </select>

            <select class="form-control" id="book-avail-filter" style="width:auto;" aria-label="Filter by availability">
              <option value="all" ${filters.availability === 'all' ? 'selected' : ''}>All Availability</option>
              <option value="available" ${filters.availability === 'available' ? 'selected' : ''}>Available Now</option>
              <option value="unavailable" ${filters.availability === 'unavailable' ? 'selected' : ''}>Out of Stock (0)</option>
            </select>

            <select class="form-control" id="book-sort" style="width:auto;" aria-label="Sort books">
              <option value="title-asc" ${filters.sortBy === 'title-asc' ? 'selected' : ''}>Title (A–Z)</option>
              <option value="title-desc" ${filters.sortBy === 'title-desc' ? 'selected' : ''}>Title (Z–A)</option>
              <option value="year-desc" ${filters.sortBy === 'year-desc' ? 'selected' : ''}>Year (Newest)</option>
              <option value="year-asc" ${filters.sortBy === 'year-asc' ? 'selected' : ''}>Year (Oldest)</option>
              <option value="avail-desc" ${filters.sortBy === 'avail-desc' ? 'selected' : ''}>Most Available</option>
            </select>

            <div class="tab-bar" style="margin:0;padding:0.2rem;">
              <button type="button" class="tab-btn ${filters.viewMode === 'cards' ? 'active' : ''}" data-view="cards" title="Card View" style="padding:0.4rem 0.65rem;">
                <i data-lucide="layout-grid" style="width:15px;height:15px;"></i>
              </button>
              <button type="button" class="tab-btn ${filters.viewMode === 'table' ? 'active' : ''}" data-view="table" title="Table View" style="padding:0.4rem 0.65rem;">
                <i data-lucide="table" style="width:15px;height:15px;"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      ${
        result.items.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="book-x"></i></div>
              <h3>No Matching Books Found</h3>
              <p class="text-muted">Try adjusting your search keyword or clearing active category/availability filters.</p>
              <button type="button" class="btn btn-secondary" id="reset-book-filters">Reset Filters</button>
            </div>`
          : filters.viewMode === 'cards'
            ? renderBookCards(result.items)
            : renderBookTable(result.items)
      }

      ${
        result.total > 0
          ? `<div class="pagination">
              <div class="text-muted" style="font-size:0.85rem;">
                Showing page <strong>${result.page}</strong> of <strong>${result.totalPages}</strong> (${result.total} total books)
              </div>
              <div class="pagination-controls">
                <button type="button" class="btn btn-secondary btn-sm" id="page-prev" ${result.page <= 1 ? 'disabled' : ''}>Previous</button>
                <button type="button" class="btn btn-secondary btn-sm" id="page-next" ${result.page >= result.totalPages ? 'disabled' : ''}>Next</button>
              </div>
            </div>`
          : ''
      }
    `;

    renderIcons(container);
    bindEvents(result);
  }

  function renderBookCards(items) {
    return `
      <div class="book-grid">
        ${items
          .map((book) => {
            const availBadge = book.availableCopies > 0
              ? `<span class="badge badge-success">${book.availableCopies}/${book.totalCopies} Available</span>`
              : `<span class="badge badge-danger">0/${book.totalCopies} Issued Out</span>`;
            const fallback = generateCoverDataURI(book.title, book.category);
            return `
              <article class="glass-card interactive book-card">
                <div class="book-cover-banner">
                  <div class="book-cover-overlay">
                    <span class="badge badge-info">${escapeHTML(book.bookId)}</span>
                    ${availBadge}
                  </div>
                  <div class="book-3d-stage" aria-hidden="true">
                    <div class="book-3d-volume">
                      <div class="book-3d-spine"></div>
                      <div class="book-3d-front">
                        <img src="${escapeHTML(book.coverImage || fallback)}" alt="${escapeHTML(book.title)} cover" loading="lazy" onerror="this.src='${fallback}'" />
                      </div>
                      <div class="book-3d-pages"></div>
                    </div>
                  </div>
                </div>
                <div class="book-card-body">
                  <div style="font-size:0.75rem;color:var(--accent-cyan);font-weight:600;">${escapeHTML(book.category)} · Shelf ${escapeHTML(book.shelfNumber)}</div>
                  <h3 class="book-card-title">${escapeHTML(book.title)}</h3>
                  <div class="text-muted" style="font-size:0.84rem;">${escapeHTML(book.author)} (${book.publicationYear})</div>
                  <div class="mono text-muted" style="font-size:0.75rem;">ISBN: ${escapeHTML(book.isbn)}</div>
                  <div class="book-card-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-book-view="${escapeHTML(book.bookId)}">Details</button>
                    <div class="toolbar-group">
                      <button type="button" class="btn btn-secondary btn-sm" data-book-edit="${escapeHTML(book.bookId)}" aria-label="Edit ${escapeHTML(book.title)}">
                        <i data-lucide="pencil" style="width:14px;height:14px;"></i>
                      </button>
                      <button type="button" class="btn btn-danger btn-sm" data-book-delete="${escapeHTML(book.bookId)}" aria-label="Delete ${escapeHTML(book.title)}">
                        <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderBookTable(items) {
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Book ID</th>
              <th>Title & Author</th>
              <th>ISBN</th>
              <th>Category</th>
              <th>Shelf</th>
              <th>Year</th>
              <th>Availability</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${items
              .map(
                (book) => `
              <tr>
                <td class="mono">${escapeHTML(book.bookId)}</td>
                <td>
                  <strong>${escapeHTML(book.title)}</strong>
                  <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(book.author)}</div>
                </td>
                <td class="mono" style="font-size:0.8rem;">${escapeHTML(book.isbn)}</td>
                <td><span class="badge badge-violet">${escapeHTML(book.category)}</span></td>
                <td class="mono">${escapeHTML(book.shelfNumber)}</td>
                <td>${book.publicationYear}</td>
                <td>
                  <span class="badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-danger'}">
                    ${book.availableCopies} / ${book.totalCopies}
                  </span>
                </td>
                <td>
                  <div class="toolbar-group">
                    <button type="button" class="btn btn-ghost btn-sm" data-book-view="${escapeHTML(book.bookId)}">View</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-book-edit="${escapeHTML(book.bookId)}">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" data-book-delete="${escapeHTML(book.bookId)}">Delete</button>
                  </div>
                </td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function bindEvents(result) {
    document.getElementById('btn-add-book')?.addEventListener('click', () => openBookFormModal(null));

    const searchInput = document.getElementById('book-search-input');
    searchInput?.addEventListener('input', (e) => {
      filters.search = e.target.value;
      filters.page = 1;
      draw();
      const restored = document.getElementById('book-search-input');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('book-search-field')?.addEventListener('change', (e) => {
      filters.searchField = e.target.value;
      filters.page = 1;
      draw();
    });

    document.getElementById('book-cat-filter')?.addEventListener('change', (e) => {
      filters.category = e.target.value;
      filters.page = 1;
      draw();
    });

    document.getElementById('book-avail-filter')?.addEventListener('change', (e) => {
      filters.availability = e.target.value;
      filters.page = 1;
      draw();
    });

    document.getElementById('book-sort')?.addEventListener('change', (e) => {
      filters.sortBy = e.target.value;
      filters.page = 1;
      draw();
    });

    container.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filters.viewMode = btn.dataset.view;
        draw();
      });
    });

    document.getElementById('reset-book-filters')?.addEventListener('click', () => {
      filters.search = '';
      filters.searchField = 'all';
      filters.category = 'all';
      filters.availability = 'all';
      filters.page = 1;
      draw();
    });

    document.getElementById('page-prev')?.addEventListener('click', () => {
      if (filters.page > 1) {
        filters.page -= 1;
        draw();
      }
    });

    document.getElementById('page-next')?.addEventListener('click', () => {
      if (filters.page < result.totalPages) {
        filters.page += 1;
        draw();
      }
    });

    container.querySelectorAll('[data-book-view]').forEach((btn) => {
      btn.addEventListener('click', () => openBookDetailsModal(btn.dataset.bookView));
    });

    container.querySelectorAll('[data-book-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openBookFormModal(btn.dataset.bookEdit));
    });

    container.querySelectorAll('[data-book-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const book = getBookById(btn.dataset.bookDelete);
        if (!book) return;
        const confirmed = await confirmAction({
          title: 'Delete Book',
          message: `Are you sure you want to delete "${book.title}" (${book.bookId})? This action cannot be undone.`,
          confirmText: 'Delete Book'
        });
        if (!confirmed) return;
        try {
          deleteBook(book.bookId);
          showToast(`Removed "${book.title}" from catalog.`, 'success', 'Book Deleted');
          draw();
        } catch (err) {
          handleAppError(err, 'Delete Book');
        }
      });
    });
  }

  function openBookDetailsModal(bookId) {
    const book = getBookById(bookId);
    if (!book) return;
    const fallback = generateCoverDataURI(book.title, book.category);

    openModal({
      title: `Book Details · ${book.bookId}`,
      size: 'md',
      bodyHTML: `
        <div style="display:flex;gap:1.1rem;flex-wrap:wrap;margin-bottom:1rem;">
          <img src="${escapeHTML(book.coverImage || fallback)}" alt="${escapeHTML(book.title)}" style="width:170px;height:110px;object-fit:cover;border-radius:10px;border:1px solid var(--border-subtle);" onerror="this.src='${fallback}'" />
          <div style="flex:1;min-width:220px;">
            <span class="badge badge-violet" style="margin-bottom:0.4rem;">${escapeHTML(book.category)}</span>
            <h3 style="margin:0 0 0.35rem 0;">${escapeHTML(book.title)}</h3>
            <p class="text-muted" style="margin:0;">by ${escapeHTML(book.author)} · ${escapeHTML(book.publisher)} (${book.publicationYear})</p>
          </div>
        </div>
        <div class="form-grid">
          <div class="step-check"><span>ISBN</span><strong class="mono">${escapeHTML(book.isbn)}</strong></div>
          <div class="step-check"><span>Shelf Number</span><strong class="mono">${escapeHTML(book.shelfNumber)}</strong></div>
          <div class="step-check"><span>Language</span><strong>${escapeHTML(book.language)}</strong></div>
          <div class="step-check"><span>Copies (Avail / Total)</span><strong>${book.availableCopies} / ${book.totalCopies}</strong></div>
          <div class="step-check full-span"><span>Added Date</span><strong>${formatDate(book.addedAt)}</strong></div>
        </div>
        <div style="margin-top:1rem;">
          <div class="form-label" style="margin-bottom:0.35rem;">Description</div>
          <p class="text-muted" style="margin:0;">${escapeHTML(book.description || 'No description provided.')}</p>
        </div>
      `,
      footerHTML: `<button type="button" class="btn btn-secondary" data-modal-close>Close</button>`
    });
  }

  function openBookFormModal(editingId) {
    const isEdit = Boolean(editingId);
    const existing = isEdit ? getBookById(editingId) : null;
    const defaultId = isEdit ? existing.bookId : getNextBookId();

    openModal({
      title: isEdit ? `Edit Book · ${existing.bookId}` : 'Add New Book',
      size: 'lg',
      bodyHTML: `
        <form id="book-form" novalidate>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Book ID <span class="required">*</span></label>
              <input class="form-control mono" name="bookId" value="${escapeHTML(existing?.bookId || defaultId)}" ${isEdit ? 'readonly' : ''} required />
              <div class="error-hint" data-error-for="bookId"></div>
            </div>
            <div class="form-group">
              <label class="form-label">ISBN (10 or 13 digits) <span class="required">*</span></label>
              <input class="form-control mono" name="isbn" value="${escapeHTML(existing?.isbn || '')}" placeholder="9780262046305" required />
              <div class="error-hint" data-error-for="isbn"></div>
            </div>
            <div class="form-group full-span">
              <label class="form-label">Book Title <span class="required">*</span></label>
              <input class="form-control" name="title" value="${escapeHTML(existing?.title || '')}" placeholder="Enter complete book title" required />
              <div class="error-hint" data-error-for="title"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Author <span class="required">*</span></label>
              <input class="form-control" name="author" value="${escapeHTML(existing?.author || '')}" required />
              <div class="error-hint" data-error-for="author"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Publisher <span class="required">*</span></label>
              <input class="form-control" name="publisher" value="${escapeHTML(existing?.publisher || '')}" required />
              <div class="error-hint" data-error-for="publisher"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Category <span class="required">*</span></label>
              <input class="form-control" name="category" list="librax-categories" value="${escapeHTML(existing?.category || 'Computer Science')}" required />
              <datalist id="librax-categories">
                <option value="Computer Science"></option>
                <option value="Mathematics"></option>
                <option value="Data Structures"></option>
                <option value="Artificial Intelligence"></option>
                <option value="Electronics"></option>
                <option value="Physics"></option>
                <option value="Management"></option>
              </datalist>
              <div class="error-hint" data-error-for="category"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Publication Year <span class="required">*</span></label>
              <input type="number" class="form-control" name="publicationYear" value="${escapeHTML(existing?.publicationYear ?? 2024)}" required />
              <div class="error-hint" data-error-for="publicationYear"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Language <span class="required">*</span></label>
              <input class="form-control" name="language" value="${escapeHTML(existing?.language || 'English')}" required />
              <div class="error-hint" data-error-for="language"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Shelf Number <span class="required">*</span></label>
              <input class="form-control mono" name="shelfNumber" value="${escapeHTML(existing?.shelfNumber || 'CSE-A1')}" required />
              <div class="error-hint" data-error-for="shelfNumber"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Total Copies <span class="required">*</span></label>
              <input type="number" min="1" class="form-control" name="totalCopies" value="${escapeHTML(existing?.totalCopies ?? 3)}" required />
              <div class="error-hint" data-error-for="totalCopies"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Available Copies <span class="required">*</span></label>
              <input type="number" min="0" class="form-control" name="availableCopies" value="${escapeHTML(existing?.availableCopies ?? 3)}" required />
              <div class="error-hint" data-error-for="availableCopies"></div>
            </div>
            <div class="form-group full-span">
              <label class="form-label">Cover Image URL (Optional — auto-generated SVG cover if blank)</label>
              <input class="form-control" name="coverImage" value="${escapeHTML(existing?.coverImage?.startsWith('data:') ? '' : existing?.coverImage || '')}" placeholder="https://..." />
              <div class="error-hint" data-error-for="coverImage"></div>
            </div>
            <div class="form-group full-span">
              <label class="form-label">Description</label>
              <textarea class="form-control" name="description" rows="2">${escapeHTML(existing?.description || '')}</textarea>
            </div>
          </div>
        </form>
      `,
      footerHTML: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="book-form" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Book'}</button>
      `,
      onMount: (dialog) => {
        const form = dialog.querySelector('#book-form');
        form?.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const payload = Object.fromEntries(fd.entries());
          try {
            if (isEdit) {
              updateBook(editingId, payload);
              showToast(`Updated "${payload.title}".`, 'success', 'Book Updated');
            } else {
              addBook(payload);
              showToast(`Added "${payload.title}" to catalog.`, 'success', 'Book Added');
            }
            closeModal();
            draw();
          } catch (err) {
            if (err.fieldErrors) {
              applyFieldErrors(form, err.fieldErrors);
            }
            handleAppError(err, isEdit ? 'Update Book' : 'Add Book');
          }
        });
      }
    });
  }

  draw();
}
