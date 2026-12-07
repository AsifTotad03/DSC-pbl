/**
 * LIBRAX Dedicated Student Page (Self-Service Member Portal)
 * Allows switching/previewing any student account, inspecting borrowed books,
 * checking eligibility, browsing & reserving catalog books, managing holds,
 * viewing fines, and exploring personalized rule-based recommendations.
 */
import { getState } from '../services/storage.js';
import { getStudentProfileSummary } from '../services/student-service.js';
import { queryBooks, getBookCategories } from '../services/book-service.js';
import {
  createReservation,
  cancelReservation,
  getReservationsWithDetails,
  evaluateIssueEligibility
} from '../services/transaction-service.js';
import { getSmartRecommendations } from '../services/mathematics-service.js';
import { confirmAction } from '../components/confirmation.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { handleAppError } from '../utils/error-handler.js';
import { escapeHTML, formatCurrency, formatDate, generateCoverDataURI } from '../utils/formatters.js';
import { diffInDays, todayISO } from '../utils/date-utils.js';
import { renderIcons } from '../utils/icons.js';

export function renderStudentPortalPage(container, navigate, initialTab = 'overview') {
  const state0 = getState();
  let selectedStudentId = state0.students[0]?.studentId || '';
  let activeTab = initialTab;
  let catalogSearch = '';
  let catalogCategory = 'all';

  function draw() {
    const state = getState();
    if (!state.students.some((s) => s.studentId === selectedStudentId)) {
      selectedStudentId = state.students[0]?.studentId || '';
    }

    const summary = getStudentProfileSummary(selectedStudentId);
    if (!summary) {
      container.innerHTML = `<div class="empty-state"><h3>No Students Registered</h3><p class="text-muted">Register a student in the Admin Portal first.</p></div>`;
      return;
    }

    const { student, isMembershipValid, currentIssued, overdueLoans, history, fineHistory, outstandingFines } = summary;
    const myReservations = getReservationsWithDetails().filter((r) => r.studentId === student.studentId);
    const activeResCount = myReservations.filter((r) => r.status === 'Pending' || r.status === 'Ready for Collection').length;
    const currency = state.settings.currency;

    const canBorrowMore =
      isMembershipValid &&
      currentIssued.length < student.borrowingLimit &&
      overdueLoans.length === 0;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <span class="badge badge-success" style="margin-bottom:0.45rem;">Student Self-Service Portal</span>
          <h1>Welcome, ${escapeHTML(student.fullName)}</h1>
          <p class="text-muted" style="margin:0;">${escapeHTML(student.department)} · ${escapeHTML(student.course)} (Semester ${student.semester}) · ID: <span class="mono">${escapeHTML(student.studentId)}</span></p>
        </div>
        <div class="toolbar-group">
          <label class="form-label" style="margin:0;">Active Student View:
            <select class="form-control" id="student-portal-switcher" style="width:auto;display:inline-block;margin-left:8px;">
              ${state.students
                .map(
                  (s) => `
                <option value="${escapeHTML(s.studentId)}" ${s.studentId === student.studentId ? 'selected' : ''}>
                  ${escapeHTML(s.studentId)} — ${escapeHTML(s.fullName)} (${escapeHTML(s.status)})
                </option>`
                )
                .join('')}
            </select>
          </label>
          <button type="button" class="btn btn-secondary" data-stu-nav="admin">
            <i data-lucide="shield" style="width:15px;height:15px;"></i>
            <span>Admin Page</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:${isMembershipValid ? 'var(--success)' : 'var(--danger)'};">${escapeHTML(student.status)}</div>
          <div class="kpi-label">${escapeHTML(student.membershipType)} · Exp ${formatDate(student.membershipExpiry)}</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value">${currentIssued.length} / ${student.borrowingLimit}</div>
          <div class="kpi-label">Books Currently Borrowed</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:${overdueLoans.length ? 'var(--danger)' : 'var(--success)'};">${overdueLoans.length}</div>
          <div class="kpi-label">Overdue Books</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value">${activeResCount}</div>
          <div class="kpi-label">Active Reservations</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:${outstandingFines > 0 ? 'var(--danger)' : 'var(--success)'};">${formatCurrency(outstandingFines, currency)}</div>
          <div class="kpi-label">Outstanding Fines</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:${canBorrowMore ? 'var(--success)' : 'var(--warning)'};">${canBorrowMore ? 'Eligible' : 'Restricted'}</div>
          <div class="kpi-label">Borrowing Logic Status</div>
        </div>
      </section>

      <div class="tab-bar" role="tablist">
        <button type="button" class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" data-stu-tab="overview">
          <i data-lucide="book-open" style="width:15px;height:15px;"></i>
          <span>My Borrowed Books & History</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'catalog' ? 'active' : ''}" data-stu-tab="catalog">
          <i data-lucide="search" style="width:15px;height:15px;"></i>
          <span>Browse & Reserve Books</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'reservations' ? 'active' : ''}" data-stu-tab="reservations">
          <i data-lucide="bookmark-check" style="width:15px;height:15px;"></i>
          <span>My Reservations (${myReservations.length})</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'fines' ? 'active' : ''}" data-stu-tab="fines">
          <i data-lucide="indian-rupee" style="width:15px;height:15px;"></i>
          <span>My Fines (${fineHistory.length})</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'recommended' ? 'active' : ''}" data-stu-tab="recommended">
          <i data-lucide="sparkles" style="width:15px;height:15px;"></i>
          <span>Recommended For Me</span>
        </button>
      </div>

      <div id="student-portal-stage">
        ${
          activeTab === 'overview'
            ? renderOverviewTab(student, currentIssued, history, state.settings)
            : activeTab === 'catalog'
              ? renderCatalogTab(student)
              : activeTab === 'reservations'
                ? renderReservationsTab(myReservations)
                : activeTab === 'fines'
                  ? renderFinesTab(fineHistory, currency)
                  : renderRecommendedTab(student)
        }
      </div>
    `;

    renderIcons(container);
    bindEvents(student);
  }

  function renderOverviewTab(student, currentIssued, history, settings) {
    const today = todayISO();
    return `
      <div class="grid-2">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Currently Borrowed Books (${currentIssued.length})</h3>
            <span class="badge badge-info">Quota ${currentIssued.length}/${student.borrowingLimit}</span>
          </div>
          ${
            currentIssued.length === 0
              ? `<div class="empty-state"><p class="text-muted" style="margin:0;">You have no books checked out right now. Explore the catalog to find your next read.</p></div>`
              : `<div class="step-list">
                  ${currentIssued
                    .map((loan) => {
                      const daysLeft = diffInDays(today, loan.dueDate) ?? 0;
                      const isOverdue = loan.overdueDays > 0;
                      return `
                        <div class="step-check ${isOverdue ? 'fail' : 'pass'}">
                          <div>
                            <strong>${escapeHTML(loan.bookTitle)}</strong>
                            <div class="text-muted" style="font-size:0.78rem;">Issued ${formatDate(loan.issueDate)} · Due ${formatDate(loan.dueDate)}</div>
                          </div>
                          <div style="text-align:right;">
                            <span class="badge ${isOverdue ? 'badge-danger' : 'badge-success'}">
                              ${isOverdue ? `${loan.overdueDays}d Overdue` : `${daysLeft}d left`}
                            </span>
                            ${
                              isOverdue
                                ? `<div style="font-size:0.74rem;color:var(--danger);margin-top:3px;">Est. fine ${formatCurrency(loan.overdueDays * settings.finePerDay, settings.currency)}</div>`
                                : ''
                            }
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Past Borrowing History (${history.length})</h3>
          </div>
          ${
            history.length === 0
              ? `<div class="empty-state"><p class="text-muted" style="margin:0;">No borrowing records found for this account.</p></div>`
              : `<div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Txn</th><th>Book</th><th>Issued</th><th>Returned</th><th>Status</th></tr></thead>
                    <tbody>
                      ${history
                        .slice(0, 8)
                        .map(
                          (t) => `
                        <tr>
                          <td class="mono">${escapeHTML(t.transactionId)}</td>
                          <td>${escapeHTML(t.bookTitle)}</td>
                          <td>${formatDate(t.issueDate)}</td>
                          <td>${formatDate(t.returnDate)}</td>
                          <td><span class="badge ${t.status === 'Returned' ? 'badge-success' : 'badge-info'}">${escapeHTML(t.status)}</span></td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
          }
        </div>
      </div>
    `;
  }

  function renderCatalogTab(student) {
    const categories = getBookCategories();
    const res = queryBooks({
      search: catalogSearch,
      category: catalogCategory,
      page: 1,
      pageSize: 100
    });

    return `
      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="input-with-icon" style="flex:1;min-width:220px;">
            <span class="input-icon"><i data-lucide="search" style="width:16px;height:16px;"></i></span>
            <input type="search" class="form-control" id="stu-catalog-search" placeholder="Search library catalog by title, author, or ISBN..." value="${escapeHTML(catalogSearch)}" />
          </div>
          <select class="form-control" id="stu-catalog-cat" style="width:auto;">
            <option value="all">All Categories</option>
            ${categories.map((c) => `<option value="${escapeHTML(c)}" ${catalogCategory === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="book-grid">
        ${res.items
          .map((book) => {
            const fallback = generateCoverDataURI(book.title, book.category);
            return `
              <article class="glass-card interactive book-card">
                <div class="book-cover-banner">
                  <div class="book-cover-overlay">
                    <span class="badge badge-info">${escapeHTML(book.shelfNumber)}</span>
                    <span class="badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-danger'}">
                      ${book.availableCopies > 0 ? `${book.availableCopies} Available` : 'Out of Stock'}
                    </span>
                  </div>
                  <div class="book-3d-stage" aria-hidden="true">
                    <div class="book-3d-volume">
                      <div class="book-3d-spine"></div>
                      <div class="book-3d-front">
                        <img src="${escapeHTML(book.coverImage || fallback)}" alt="${escapeHTML(book.title)}" loading="lazy" onerror="this.src='${fallback}'" />
                      </div>
                      <div class="book-3d-pages"></div>
                    </div>
                  </div>
                </div>
                <div class="book-card-body">
                  <div style="font-size:0.75rem;color:var(--accent-gold);font-weight:600;">${escapeHTML(book.category)}</div>
                  <h3 class="book-card-title">${escapeHTML(book.title)}</h3>
                  <div class="text-muted" style="font-size:0.84rem;">${escapeHTML(book.author)}</div>
                  <div class="book-card-actions">
                    <button type="button" class="btn btn-secondary btn-sm" data-stu-check-elig="${escapeHTML(book.bookId)}">Check Eligibility</button>
                    ${
                      book.availableCopies === 0
                        ? `<button type="button" class="btn btn-primary btn-sm" data-stu-reserve="${escapeHTML(book.bookId)}">Reserve Book</button>`
                        : `<span class="text-muted" style="font-size:0.76rem;">Collect at Desk</span>`
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderReservationsTab(myReservations) {
    if (myReservations.length === 0) {
      return `<div class="empty-state"><h3>No Reservations Yet</h3><p class="text-muted">Out-of-stock books can be reserved from the Browse & Reserve tab.</p></div>`;
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Res ID</th><th>Book</th><th>Queue Position</th><th>Requested</th><th>Collection Deadline</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${myReservations
              .map((r) => {
                const badgeCls =
                  r.status === 'Ready for Collection'
                    ? 'badge-success'
                    : r.status === 'Pending'
                      ? 'badge-warning'
                      : r.status === 'Collected'
                        ? 'badge-info'
                        : 'badge-danger';
                return `
                  <tr>
                    <td class="mono">${escapeHTML(r.reservationId)}</td>
                    <td><strong>${escapeHTML(r.bookTitle)}</strong></td>
                    <td>${r.queuePosition ? `<span class="badge badge-violet">#${r.queuePosition}</span>` : '—'}</td>
                    <td>${formatDate(r.requestedAt)}</td>
                    <td>${r.collectionDeadline ? formatDate(r.collectionDeadline) : '—'}</td>
                    <td><span class="badge ${badgeCls}">${escapeHTML(r.status)}</span></td>
                    <td>
                      ${
                        r.status === 'Pending' || r.status === 'Ready for Collection'
                          ? `<button type="button" class="btn btn-danger btn-sm" data-stu-cancel-res="${escapeHTML(r.reservationId)}">Cancel Hold</button>`
                          : '<span class="text-muted" style="font-size:0.78rem;">Closed</span>'
                      }
                    </td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderFinesTab(fineHistory, currency) {
    if (fineHistory.length === 0) {
      return `<div class="empty-state"><h3>No Fine Records</h3><p class="text-muted">All your books have been returned without overdue charges.</p></div>`;
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Fine ID</th><th>Book</th><th>Transaction</th><th>Overdue</th><th>Amount</th><th>Status</th><th>Paid Date</th></tr></thead>
          <tbody>
            ${fineHistory
              .map(
                (f) => `
              <tr>
                <td class="mono">${escapeHTML(f.fineId)}</td>
                <td>${escapeHTML(f.bookTitle)}</td>
                <td class="mono">${escapeHTML(f.transactionId)}</td>
                <td>${f.overdueDays} day(s)</td>
                <td><strong>${formatCurrency(f.amount, currency)}</strong></td>
                <td><span class="badge ${f.status === 'Paid' ? 'badge-success' : 'badge-danger'}">${escapeHTML(f.status)}</span></td>
                <td>${f.paidAt ? formatDate(f.paidAt) : 'Pay at Circulation Desk'}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderRecommendedTab(student) {
    const rec = getSmartRecommendations(student.studentId, 6);
    return `
      <div class="book-grid">
        ${rec.recommendations
          .map(
            ({ book, score, reasons }) => `
          <article class="glass-card interactive">
            <div style="display:flex;justify-content:space-between;margin-bottom:0.5rem;">
              <span class="badge badge-info">Relevance ${score}</span>
              <span class="badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-warning'}">${book.availableCopies}/${book.totalCopies} avail</span>
            </div>
            <h4 style="margin:0 0 0.3rem 0;">${escapeHTML(book.title)}</h4>
            <div class="text-muted" style="font-size:0.84rem;margin-bottom:0.65rem;">${escapeHTML(book.author)} · ${escapeHTML(book.category)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);background:rgba(212,168,83,0.08);padding:0.55rem;border-radius:8px;border:1px solid rgba(212,168,83,0.22);">
              <strong>Match Reason:</strong> ${escapeHTML(reasons.join(' • '))}
            </div>
          </article>`
          )
          .join('')}
      </div>
    `;
  }

  function bindEvents(student) {
    document.getElementById('student-portal-switcher')?.addEventListener('change', (e) => {
      selectedStudentId = e.target.value;
      draw();
    });

    container.querySelectorAll('[data-stu-nav]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.stuNav));
    });

    container.querySelectorAll('[data-stu-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.stuTab;
        draw();
      });
    });

    document.getElementById('stu-catalog-search')?.addEventListener('input', (e) => {
      catalogSearch = e.target.value;
      draw();
      const restored = document.getElementById('stu-catalog-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('stu-catalog-cat')?.addEventListener('change', (e) => {
      catalogCategory = e.target.value;
      draw();
    });

    container.querySelectorAll('[data-stu-reserve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try {
          const res = createReservation({ studentId: student.studentId, bookId: btn.dataset.stuReserve });
          showToast(`Reservation ${res.reservationId} placed! You are in the FCFS queue.`, 'success', 'Book Reserved');
          draw();
        } catch (err) {
          handleAppError(err, 'Reserve Book');
        }
      });
    });

    container.querySelectorAll('[data-stu-check-elig]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = evaluateIssueEligibility(student.studentId, btn.dataset.stuCheckElig);
        openModal({
          title: `Borrowing Eligibility · ${ev.book?.title || ''}`,
          size: 'md',
          bodyHTML: `
            <p class="text-muted">Live Boolean & policy evaluation for <strong>${escapeHTML(student.fullName)}</strong>:</p>
            <div class="step-list">
              ${ev.checks
                .map(
                  (c) => `
                <div class="step-check ${c.passed ? 'pass' : 'fail'}">
                  <div>
                    <strong>${escapeHTML(c.label)}</strong>
                    <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(c.detail)}</div>
                  </div>
                  <span class="badge ${c.passed ? 'badge-success' : 'badge-danger'}">${c.passed ? 'PASS' : 'BLOCK'}</span>
                </div>`
                )
                .join('')}
            </div>
          `,
          footerHTML: `<button type="button" class="btn btn-secondary" data-modal-close>Close</button>`
        });
      });
    });

    container.querySelectorAll('[data-stu-cancel-res]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const resId = btn.dataset.stuCancelRes;
        const ok = await confirmAction({
          title: 'Cancel Reservation',
          message: `Cancel your reservation ${resId}?`,
          confirmText: 'Cancel Reservation'
        });
        if (!ok) return;
        try {
          cancelReservation(resId);
          showToast(`Reservation ${resId} cancelled.`, 'success', 'Cancelled');
          draw();
        } catch (err) {
          handleAppError(err, 'Cancel Reservation');
        }
      });
    });
  }

  draw();
}
