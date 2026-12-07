/**
 * LIBRAX Smart Book Recommendations Page
 * Transparent rule-based recommendation engine over actual catalog & borrowing history.
 */
import { getState } from '../services/storage.js';
import { getSmartRecommendations } from '../services/mathematics-service.js';
import { escapeHTML, formatDate } from '../utils/formatters.js';
import { renderIcons } from '../utils/icons.js';

export function renderRecommendationsPage(container, navigate) {
  const store = getState();
  let selectedStudentId = store.students[0]?.studentId || '';
  let selectedCategory = 'all';

  function draw() {
    const state = getState();
    const result = getSmartRecommendations(selectedStudentId, 6);
    const categories = Array.from(new Set(state.books.map((b) => b.category))).sort();
    const similarBooks =
      selectedCategory === 'all'
        ? state.books.slice(0, 6)
        : state.books.filter((b) => b.category === selectedCategory).slice(0, 6);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Smart Book Recommendations</h1>
          <p class="text-muted" style="margin:0;">Explainable rule-based suggestions derived from borrowing history, department alignment, popularity, and live availability.</p>
        </div>
        <button type="button" class="btn btn-violet" id="rec-open-math">
          <i data-lucide="sigma" style="width:16px;height:16px;"></i>
          <span>View Math Model (Unit 6)</span>
        </button>
      </div>

      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="toolbar-group">
            <label class="form-label" style="margin:0;">Target Student Profile:
              <select class="form-control" id="rec-student-select" style="width:auto;display:inline-block;margin-left:8px;">
                ${state.students
                  .map(
                    (s) => `
                  <option value="${escapeHTML(s.studentId)}" ${selectedStudentId === s.studentId ? 'selected' : ''}>
                    ${escapeHTML(s.studentId)} — ${escapeHTML(s.fullName)} (${escapeHTML(s.department)})
                  </option>`
                  )
                  .join('')}
              </select>
            </label>
          </div>
          <span class="badge badge-info">Rule-Based Scoring Engine</span>
        </div>
      </div>

      <h3 style="margin-bottom:0.85rem;">Recommended for ${escapeHTML(result.student?.fullName || 'Student')}</h3>
      <div class="book-grid" style="margin-bottom:1.75rem;">
        ${result.recommendations
          .map(
            ({ book, score, reasons }) => `
          <article class="glass-card interactive">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
              <span class="badge badge-violet">Relevance ${score}</span>
              <span class="badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-warning'}">${book.availableCopies}/${book.totalCopies} avail</span>
            </div>
            <h4 style="margin:0 0 0.3rem 0;">${escapeHTML(book.title)}</h4>
            <div class="text-muted" style="font-size:0.84rem;margin-bottom:0.65rem;">${escapeHTML(book.author)} · ${escapeHTML(book.category)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);background:rgba(212,168,83,0.08);padding:0.55rem;border-radius:8px;border:1px solid rgba(212,168,83,0.22);">
              <strong>Why recommended:</strong> ${escapeHTML(reasons.join(' • '))}
            </div>
          </article>`
          )
          .join('')}
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="flame" style="width:18px;height:18px;color:var(--warning);"></i> Most Borrowed & Popular Books</h3>
          </div>
          <div class="step-list">
            ${result.popularBooks
              .map(
                ({ book, borrows }) => `
              <div class="step-check">
                <div>
                  <strong>${escapeHTML(book.title)}</strong>
                  <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(book.author)} · ${escapeHTML(book.category)}</div>
                </div>
                <span class="badge badge-info">${borrows} borrows</span>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="clock" style="width:18px;height:18px;color:var(--success);"></i> Recently Added Titles</h3>
          </div>
          <div class="step-list">
            ${result.recentBooks
              .map(
                (book) => `
              <div class="step-check">
                <div>
                  <strong>${escapeHTML(book.title)}</strong>
                  <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(book.category)} · Added ${formatDate(book.addedAt)}</div>
                </div>
                <span class="badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-danger'}">${book.availableCopies}/${book.totalCopies}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title">Explore Similar Category Books</h3>
          <select class="form-control" id="rec-cat-select" style="width:auto;">
            <option value="all">All Categories</option>
            ${categories.map((c) => `<option value="${escapeHTML(c)}" ${selectedCategory === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
          </select>
        </div>
        <div class="book-grid">
          ${similarBooks
            .map(
              (b) => `
            <div class="step-check" style="flex-direction:column;align-items:flex-start;gap:0.35rem;">
              <span class="badge badge-info">${escapeHTML(b.category)}</span>
              <strong>${escapeHTML(b.title)}</strong>
              <span class="text-muted" style="font-size:0.8rem;">${escapeHTML(b.author)} · ${b.availableCopies} available</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;

    renderIcons(container);

    document.getElementById('rec-student-select')?.addEventListener('change', (e) => {
      selectedStudentId = e.target.value;
      draw();
    });

    document.getElementById('rec-cat-select')?.addEventListener('change', (e) => {
      selectedCategory = e.target.value;
      draw();
    });

    document.getElementById('rec-open-math')?.addEventListener('click', () => navigate('mathematics'));
  }

  draw();
}
