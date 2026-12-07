/**
 * LIBRAX Issue & Return Workflows Page
 * Implements full 14-step Issue Validation, Confirmation Summary, Receipts,
 * Return Fine Calculation, and Active/Historical Transaction Ledger.
 */
import { getState } from '../services/storage.js';
import {
  evaluateIssueEligibility,
  issueBook,
  previewReturn,
  returnBook
} from '../services/transaction-service.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatCurrency, formatDate } from '../utils/formatters.js';
import { todayISO, calculateOverdueDays } from '../utils/date-utils.js';
import { handleAppError } from '../utils/error-handler.js';
import { printIssueReceipt, printReturnReceipt } from '../utils/print-utils.js';
import { renderIcons } from '../utils/icons.js';

export function renderIssueReturnPage(container) {
  let activeTab = 'issue';
  let selectedStudentId = '';
  let selectedBookId = '';
  let issueDate = todayISO();
  let returnSearch = '';
  let returnDate = todayISO();
  let lastReceipt = null;

  function draw() {
    const state = getState();
    const evaluation = evaluateIssueEligibility(selectedStudentId, selectedBookId, issueDate);

    const activeLoans = state.transactions
      .filter((t) => t.status === 'Issued')
      .map((t) => {
        const stu = state.students.find((s) => s.studentId === t.studentId);
        const bk = state.books.find((b) => b.bookId === t.bookId);
        const overdueDays = calculateOverdueDays(t.dueDate, returnDate);
        return {
          ...t,
          studentName: stu?.fullName || t.studentId,
          bookTitle: bk?.title || t.bookId,
          overdueDays,
          estFine: overdueDays * Number(state.settings.finePerDay || 5)
        };
      })
      .filter((t) => {
        const q = returnSearch.trim().toLowerCase();
        if (!q) return true;
        return (
          t.transactionId.toLowerCase().includes(q) ||
          t.studentId.toLowerCase().includes(q) ||
          t.studentName.toLowerCase().includes(q) ||
          t.bookId.toLowerCase().includes(q) ||
          t.bookTitle.toLowerCase().includes(q)
        );
      });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Book Issue & Return Center</h1>
          <p class="text-muted" style="margin:0;">
            Default borrowing period: <strong>${state.settings.borrowingPeriodDays} days</strong> · Late fine rate: <strong>${escapeHTML(state.settings.currency)}${state.settings.finePerDay}/day</strong> (configurable in Settings).
          </p>
        </div>
      </div>

      <div class="tab-bar">
        <button type="button" class="tab-btn ${activeTab === 'issue' ? 'active' : ''}" data-ir-tab="issue">
          <i data-lucide="book-up" style="width:16px;height:16px;"></i>
          <span>Issue Book</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'return' ? 'active' : ''}" data-ir-tab="return">
          <i data-lucide="book-down" style="width:16px;height:16px;"></i>
          <span>Return Book (${state.transactions.filter((t) => t.status === 'Issued').length} Active)</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-ir-tab="history">
          <i data-lucide="history" style="width:16px;height:16px;"></i>
          <span>Transaction Ledger (${state.transactions.length})</span>
        </button>
      </div>

      ${activeTab === 'issue' ? renderIssueView(state, evaluation) : activeTab === 'return' ? renderReturnView(state, activeLoans) : renderHistoryView(state)}
    `;

    renderIcons(container);
    bindEvents();
  }

  function renderIssueView(state, evaluation) {
    return `
      <div class="workflow-grid">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="clipboard-check" style="width:18px;height:18px;color:var(--accent-cyan);"></i> Issue Workflow</h3>
            <span class="badge ${evaluation.eligible ? 'badge-success' : 'badge-warning'}">
              ${evaluation.eligible ? 'Ready to Issue' : 'Checks Incomplete'}
            </span>
          </div>

          <div class="form-grid" style="margin-bottom:1.15rem;">
            <div class="form-group full-span">
              <label class="form-label" for="issue-student-select">1. Select Student <span class="required">*</span></label>
              <select class="form-control" id="issue-student-select">
                <option value="">-- Choose a registered student --</option>
                ${state.students
                  .map(
                    (s) => `
                  <option value="${escapeHTML(s.studentId)}" ${selectedStudentId === s.studentId ? 'selected' : ''}>
                    ${escapeHTML(s.studentId)} — ${escapeHTML(s.fullName)} (${escapeHTML(s.status)} · Limit ${s.borrowingLimit})
                  </option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="form-group full-span">
              <label class="form-label" for="issue-book-select">2. Select Book <span class="required">*</span></label>
              <select class="form-control" id="issue-book-select">
                <option value="">-- Choose a book from catalog --</option>
                ${state.books
                  .map(
                    (b) => `
                  <option value="${escapeHTML(b.bookId)}" ${selectedBookId === b.bookId ? 'selected' : ''}>
                    ${escapeHTML(b.bookId)} — ${escapeHTML(b.title)} (${b.availableCopies}/${b.totalCopies} avail)
                  </option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label" for="issue-date-input">3. Issue Date</label>
              <input type="date" class="form-control" id="issue-date-input" value="${escapeHTML(issueDate)}" />
            </div>

            <div class="form-group">
              <label class="form-label">4. Calculated Due Date (+${state.settings.borrowingPeriodDays} days)</label>
              <input type="text" class="form-control mono" value="${escapeHTML(evaluation.dueDate || '—')}" readonly />
            </div>
          </div>

          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-review-issue">
              <i data-lucide="check-circle-2" style="width:16px;height:16px;"></i>
              <span>Confirm & Issue Book</span>
            </button>
            ${
              lastReceipt?.type === 'issue'
                ? `<button type="button" class="btn btn-secondary" id="btn-reprint-last">
                    <i data-lucide="printer" style="width:16px;height:16px;"></i>
                    <span>Print Last Issue Receipt (${escapeHTML(lastReceipt.data.transaction.transactionId)})</span>
                  </button>`
                : ''
            }
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="shield-check" style="width:18px;height:18px;color:var(--accent-violet);"></i> Live Eligibility Rules</h3>
          </div>
          <div class="step-list">
            ${evaluation.checks
              .map(
                (c) => `
              <div class="step-check ${c.passed ? 'pass' : 'fail'}">
                <div>
                  <strong>${escapeHTML(c.label)}</strong>
                  <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHTML(c.detail)}</div>
                </div>
                <span class="badge ${c.passed ? 'badge-success' : 'badge-danger'}">${c.passed ? 'PASS' : 'BLOCK'}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderReturnView(state, activeLoans) {
    return `
      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="input-with-icon" style="flex:1;min-width:240px;">
            <span class="input-icon"><i data-lucide="search" style="width:16px;height:16px;"></i></span>
            <input type="search" class="form-control" id="return-search-input" placeholder="Search active loans by Txn ID, Student, or Book..." value="${escapeHTML(returnSearch)}" />
          </div>
          <div class="toolbar-group">
            <label class="form-label" style="margin:0;">Return Date:
              <input type="date" class="form-control" id="return-date-input" value="${escapeHTML(returnDate)}" style="width:auto;display:inline-block;margin-left:6px;" />
            </label>
            ${
              lastReceipt?.type === 'return'
                ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-reprint-last">
                    <i data-lucide="printer" style="width:15px;height:15px;"></i>
                    <span>Print Last Return Receipt</span>
                  </button>`
                : ''
            }
          </div>
        </div>
      </div>

      ${
        activeLoans.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="check-circle"></i></div>
              <h3>No Matching Active Loans</h3>
              <p class="text-muted">All matching books have already been returned or no active issues match your search.</p>
            </div>`
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Txn ID</th>
                    <th>Student</th>
                    <th>Book</th>
                    <th>Issue / Due Date</th>
                    <th>Overdue</th>
                    <th>Est. Fine</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${activeLoans
                    .map(
                      (loan) => `
                    <tr>
                      <td class="mono">${escapeHTML(loan.transactionId)}</td>
                      <td>
                        <strong>${escapeHTML(loan.studentName)}</strong>
                        <div class="mono text-muted" style="font-size:0.75rem;">${escapeHTML(loan.studentId)}</div>
                      </td>
                      <td>
                        <strong>${escapeHTML(loan.bookTitle)}</strong>
                        <div class="mono text-muted" style="font-size:0.75rem;">${escapeHTML(loan.bookId)}</div>
                      </td>
                      <td>
                        <div>${formatDate(loan.issueDate)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">Due: ${formatDate(loan.dueDate)}</div>
                      </td>
                      <td>
                        <span class="badge ${loan.overdueDays > 0 ? 'badge-danger' : 'badge-success'}">
                          ${loan.overdueDays > 0 ? `${loan.overdueDays} day(s)` : 'On Time'}
                        </span>
                      </td>
                      <td><strong>${formatCurrency(loan.estFine, state.settings.currency)}</strong></td>
                      <td>
                        <button type="button" class="btn btn-primary btn-sm" data-process-return="${escapeHTML(loan.transactionId)}">
                          Process Return
                        </button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  }

  function renderHistoryView(state) {
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Txn ID</th>
              <th>Student</th>
              <th>Book</th>
              <th>Issued</th>
              <th>Due</th>
              <th>Returned</th>
              <th>Fine</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.transactions
              .map((t) => {
                const stu = state.students.find((s) => s.studentId === t.studentId);
                const bk = state.books.find((b) => b.bookId === t.bookId);
                return `
                  <tr>
                    <td class="mono">${escapeHTML(t.transactionId)}</td>
                    <td>${escapeHTML(stu?.fullName || t.studentId)}</td>
                    <td>${escapeHTML(bk?.title || t.bookId)}</td>
                    <td>${formatDate(t.issueDate)}</td>
                    <td>${formatDate(t.dueDate)}</td>
                    <td>${formatDate(t.returnDate)}</td>
                    <td>${formatCurrency(t.fineAmount, state.settings.currency)}</td>
                    <td><span class="badge ${t.status === 'Issued' ? 'badge-info' : 'badge-success'}">${escapeHTML(t.status)}</span></td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function bindEvents() {
    container.querySelectorAll('[data-ir-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.irTab;
        draw();
      });
    });

    document.getElementById('issue-student-select')?.addEventListener('change', (e) => {
      selectedStudentId = e.target.value;
      draw();
    });

    document.getElementById('issue-book-select')?.addEventListener('change', (e) => {
      selectedBookId = e.target.value;
      draw();
    });

    document.getElementById('issue-date-input')?.addEventListener('change', (e) => {
      issueDate = e.target.value || todayISO();
      draw();
    });

    document.getElementById('btn-review-issue')?.addEventListener('click', () => {
      const ev = evaluateIssueEligibility(selectedStudentId, selectedBookId, issueDate);
      if (!ev.eligible) {
        // Trigger service error handling so user receives clear guidance without mutating inventory
        try {
          issueBook({ studentId: selectedStudentId, bookId: selectedBookId, issueDate });
        } catch (err) {
          handleAppError(err, 'Book Issue');
        }
        return;
      }

      openModal({
        title: 'Confirm Book Issue Summary',
        size: 'md',
        bodyHTML: `
          <p class="text-muted">Review the verified transaction summary before updating inventory:</p>
          <div class="step-list">
            <div class="step-check"><span>Student</span><strong>${escapeHTML(ev.student.fullName)} (${escapeHTML(ev.student.studentId)})</strong></div>
            <div class="step-check"><span>Book</span><strong>${escapeHTML(ev.book.title)} (${escapeHTML(ev.book.bookId)})</strong></div>
            <div class="step-check"><span>Issue Date</span><strong>${formatDate(ev.issueDate)}</strong></div>
            <div class="step-check"><span>Due Date</span><strong style="color:var(--accent-cyan);">${formatDate(ev.dueDate)}</strong></div>
            <div class="step-check"><span>Inventory After Issue</span><strong>${ev.book.availableCopies - 1} / ${ev.book.totalCopies} available</strong></div>
          </div>
        `,
        footerHTML: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
          <button type="button" class="btn btn-primary" id="confirm-issue-exec">Confirm & Generate Receipt</button>
        `,
        onMount: (dialog) => {
          dialog.querySelector('#confirm-issue-exec')?.addEventListener('click', () => {
            try {
              const receipt = issueBook({ studentId: selectedStudentId, bookId: selectedBookId, issueDate });
              lastReceipt = { type: 'issue', data: receipt };
              closeModal();
              showToast(`Issued "${receipt.book.title}" (${receipt.transaction.transactionId}).`, 'success', 'Book Issued');
              printIssueReceipt(receipt);
              draw();
            } catch (err) {
              closeModal();
              handleAppError(err, 'Book Issue');
            }
          });
        }
      });
    });

    document.getElementById('return-search-input')?.addEventListener('input', (e) => {
      returnSearch = e.target.value;
      draw();
      const restored = document.getElementById('return-search-input');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('return-date-input')?.addEventListener('change', (e) => {
      returnDate = e.target.value || todayISO();
      draw();
    });

    container.querySelectorAll('[data-process-return]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const txnId = btn.dataset.processReturn;
        const preview = previewReturn(txnId, returnDate);
        if (!preview) return;
        const currency = getState().settings.currency;

        openModal({
          title: `Confirm Book Return · ${txnId}`,
          size: 'md',
          bodyHTML: `
            <div class="step-list">
              <div class="step-check"><span>Student</span><strong>${escapeHTML(preview.student?.fullName || preview.txn.studentId)}</strong></div>
              <div class="step-check"><span>Book</span><strong>${escapeHTML(preview.book?.title || preview.txn.bookId)}</strong></div>
              <div class="step-check"><span>Issue Date</span><strong>${formatDate(preview.txn.issueDate)}</strong></div>
              <div class="step-check"><span>Due Date</span><strong>${formatDate(preview.txn.dueDate)}</strong></div>
              <div class="step-check"><span>Return Date</span><strong>${formatDate(preview.returnDate)}</strong></div>
              <div class="step-check ${preview.overdueDays > 0 ? 'fail' : 'pass'}">
                <span>Overdue Days × Rate (${escapeHTML(currency)}${preview.finePerDay}/day)</span>
                <strong>${preview.overdueDays} day(s) → ${formatCurrency(preview.fineAmount, currency)}</strong>
              </div>
            </div>
          `,
          footerHTML: `
            <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="btn btn-primary" id="confirm-return-exec">Confirm Return & Receipt</button>
          `,
          onMount: (dialog) => {
            dialog.querySelector('#confirm-return-exec')?.addEventListener('click', () => {
              try {
                const receipt = returnBook(txnId, returnDate);
                lastReceipt = { type: 'return', data: receipt };
                closeModal();
                showToast(`Returned "${receipt.book?.title || txnId}".`, 'success', 'Book Returned');
                if (receipt.notifiedReservation) {
                  showToast(
                    `Next in queue: ${receipt.notifiedReservation.studentName || receipt.notifiedReservation.studentId} notified (Hold until ${receipt.notifiedReservation.collectionDeadline}).`,
                    'info',
                    'Reservation Queue Notified'
                  );
                }
                printReturnReceipt(receipt);
                draw();
              } catch (err) {
                closeModal();
                handleAppError(err, 'Book Return');
              }
            });
          }
        });
      });
    });

    document.getElementById('btn-reprint-last')?.addEventListener('click', () => {
      if (!lastReceipt) return;
      if (lastReceipt.type === 'issue') printIssueReceipt(lastReceipt.data);
      else printReturnReceipt(lastReceipt.data);
    });
  }

  draw();
}
