/**
 * LIBRAX Dedicated Admin Page (Operations Hub & Desk Overview)
 */
import { getState } from '../services/storage.js';
import {
  getDashboardMetrics,
  getReservationsWithDetails,
  getFinesWithDetails,
  approveReservation,
  expireOverdueReservations
} from '../services/transaction-service.js';
import { showToast } from '../components/toast.js';
import { handleAppError } from '../utils/error-handler.js';
import { escapeHTML, formatCurrency, formatDate, formatDateTime } from '../utils/formatters.js';
import { renderIcons } from '../utils/icons.js';

export function renderAdminPortalPage(container, navigate) {
  function draw() {
    const state = getState();
    const metrics = getDashboardMetrics();
    const reservations = getReservationsWithDetails();
    const pendingRes = reservations.filter((r) => r.status === 'Pending');
    const readyRes = reservations.filter((r) => r.status === 'Ready for Collection');
    const fines = getFinesWithDetails();
    const outstandingFines = fines.filter((f) => f.status === 'Outstanding');
    const outstandingSum = outstandingFines.reduce((s, f) => s + Number(f.amount || 0), 0);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <span class="badge badge-info" style="margin-bottom:0.45rem;">Administrator Workspace</span>
          <h1>Admin Operations Portal</h1>
          <p class="text-muted" style="margin:0;">Centralized librarian workspace for circulation approvals, overdue escalations, catalog governance, and system policies.</p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" data-admin-go="student">
            <i data-lucide="graduation-cap" style="width:16px;height:16px;"></i>
            <span>Switch to Student Page</span>
          </button>
          <button type="button" class="btn btn-primary" data-admin-go="issue-return">
            <i data-lucide="arrow-left-right" style="width:16px;height:16px;"></i>
            <span>Open Circulation Desk</span>
          </button>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="glass-card kpi-card interactive">
          <div class="kpi-value">${metrics.kpis.totalBooks}</div>
          <div class="kpi-label">Catalog Copies (${metrics.kpis.totalTitles} Titles)</div>
        </div>
        <div class="glass-card kpi-card interactive">
          <div class="kpi-value" style="color:var(--success);">${metrics.kpis.availableBooks}</div>
          <div class="kpi-label">Available on Shelf</div>
        </div>
        <div class="glass-card kpi-card interactive">
          <div class="kpi-value" style="color:var(--accent-gold);">${metrics.kpis.issuedBooks}</div>
          <div class="kpi-label">Active Issued Loans</div>
        </div>
        <div class="glass-card kpi-card interactive">
          <div class="kpi-value" style="color:var(--danger);">${metrics.kpis.overdueBooks}</div>
          <div class="kpi-label">Overdue Escalations</div>
        </div>
        <div class="glass-card kpi-card interactive">
          <div class="kpi-value" style="color:var(--warning);">${pendingRes.length}</div>
          <div class="kpi-label">Pending Approvals</div>
        </div>
        <div class="glass-card kpi-card interactive">
          <div class="kpi-value" style="color:var(--danger);">${formatCurrency(outstandingSum, state.settings.currency)}</div>
          <div class="kpi-label">Unpaid Fines (${outstandingFines.length})</div>
        </div>
      </section>

      <div class="grid-3" style="margin-bottom:1.25rem;">
        <button type="button" class="glass-card interactive" data-admin-go="books" style="text-align:left;cursor:pointer;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
            <i data-lucide="book-open" style="color:var(--accent-gold);"></i>
            <span class="badge badge-neutral">${state.books.length} Titles</span>
          </div>
          <h3 style="margin:0 0 0.25rem 0;">Catalog Management</h3>
          <p class="text-muted" style="margin:0;font-size:0.84rem;">Add, edit, verify ISBNs, and manage shelf copies.</p>
        </button>

        <button type="button" class="glass-card interactive" data-admin-go="students" style="text-align:left;cursor:pointer;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
            <i data-lucide="users" style="color:var(--success);"></i>
            <span class="badge badge-neutral">${state.students.length} Members</span>
          </div>
          <h3 style="margin:0 0 0.25rem 0;">Student Directory</h3>
          <p class="text-muted" style="margin:0;font-size:0.84rem;">Register members, inspect profiles, or suspend accounts.</p>
        </button>

        <button type="button" class="glass-card interactive" data-admin-go="analytics" style="text-align:left;cursor:pointer;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
            <i data-lucide="bar-chart-3" style="color:var(--info);"></i>
            <span class="badge badge-neutral">Reports</span>
          </div>
          <h3 style="margin:0 0 0.25rem 0;">Analytics & Print Reports</h3>
          <p class="text-muted" style="margin:0;font-size:0.84rem;">Date-filtered Chart.js circulation and fine reports.</p>
        </button>
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="bookmark-check" style="width:18px;height:18px;color:var(--accent-gold);"></i> Reservation Queue Approvals</h3>
            <div class="toolbar-group">
              <button type="button" class="btn btn-secondary btn-sm" id="admin-expire-holds">Expire Old Holds</button>
              <button type="button" class="btn btn-ghost btn-sm" data-admin-go="reservations">Manage All</button>
            </div>
          </div>
          ${
            pendingRes.length === 0 && readyRes.length === 0
              ? `<div class="empty-state"><p class="text-muted" style="margin:0;">No pending or active holds in the queue.</p></div>`
              : `<div class="step-list">
                  ${pendingRes
                    .slice(0, 4)
                    .map(
                      (r) => `
                    <div class="step-check">
                      <div>
                        <strong>${escapeHTML(r.bookTitle)}</strong>
                        <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(r.studentName)} (${escapeHTML(r.studentId)}) · Requested ${formatDate(r.requestedAt)}</div>
                      </div>
                      <button type="button" class="btn btn-primary btn-sm" data-admin-approve="${escapeHTML(r.reservationId)}">Approve Hold</button>
                    </div>`
                    )
                    .join('')}
                  ${readyRes
                    .slice(0, 3)
                    .map(
                      (r) => `
                    <div class="step-check pass">
                      <div>
                        <strong>${escapeHTML(r.bookTitle)}</strong>
                        <div class="text-muted" style="font-size:0.78rem;">Ready for ${escapeHTML(r.studentName)} · Collect by ${formatDate(r.collectionDeadline)}</div>
                      </div>
                      <span class="badge badge-success">Ready</span>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="alert-triangle" style="width:18px;height:18px;color:var(--danger);"></i> Overdue Loans & Policy Summary</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-admin-go="fines">Fine Ledger</button>
          </div>
          <div class="step-list" style="margin-bottom:1rem;">
            <div class="step-check">
              <span>Active Policy</span>
              <span class="mono">${state.settings.borrowingPeriodDays}d Loan · ${escapeHTML(state.settings.currency)}${state.settings.finePerDay}/day Fine · Limit ${state.settings.defaultBorrowingLimit}</span>
            </div>
          </div>
          ${
            metrics.overdueRecords.length === 0
              ? `<div class="empty-state"><p class="text-muted" style="margin:0;">No overdue books currently requiring follow-up.</p></div>`
              : `<div class="step-list">
                  ${metrics.overdueRecords
                    .slice(0, 4)
                    .map(
                      (o) => `
                    <div class="step-check fail">
                      <div>
                        <strong>${escapeHTML(o.bookTitle)}</strong>
                        <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(o.studentName)} · Due ${formatDate(o.dueDate)}</div>
                      </div>
                      <span class="badge badge-danger">${o.overdueDays}d · ${escapeHTML(state.settings.currency)}${o.overdueDays * state.settings.finePerDay}</span>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>

      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="history" style="width:18px;height:18px;color:var(--info);"></i> Recent Admin Audit Trail</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-admin-go="settings">Settings & Backup</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Event</th><th>Description</th></tr></thead>
            <tbody>
              ${state.auditLogs
                .slice(0, 6)
                .map(
                  (log) => `
                <tr>
                  <td class="mono" style="font-size:0.76rem;white-space:nowrap;">${formatDateTime(log.timestamp)}</td>
                  <td><span class="badge badge-info">${escapeHTML(log.action)}</span></td>
                  <td>${escapeHTML(log.details)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    renderIcons(container);

    container.querySelectorAll('[data-admin-go]').forEach((el) => {
      el.addEventListener('click', () => navigate(el.dataset.adminGo));
    });

    container.querySelectorAll('[data-admin-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try {
          const res = approveReservation(btn.dataset.adminApprove);
          showToast(`Hold ${res.reservationId} approved until ${res.collectionDeadline}.`, 'success', 'Reservation Ready');
          draw();
        } catch (err) {
          handleAppError(err, 'Approve Hold');
        }
      });
    });

    document.getElementById('admin-expire-holds')?.addEventListener('click', () => {
      const { expiredCount, promotedCount } = expireOverdueReservations();
      showToast(
        expiredCount ? `Expired ${expiredCount} hold(s), promoted ${promotedCount}.` : 'No overdue reservation holds found.',
        expiredCount ? 'success' : 'info',
        'Queue Checked'
      );
      draw();
    });
  }

  draw();
}
