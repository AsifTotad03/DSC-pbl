/**
 * LIBRAX Reservations Page (FCFS Queue Management)
 */
import { getState } from '../services/storage.js';
import {
  getReservationsWithDetails,
  createReservation,
  approveReservation,
  cancelReservation,
  expireOverdueReservations
} from '../services/transaction-service.js';
import { openModal, closeModal } from '../components/modal.js';
import { confirmAction } from '../components/confirmation.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatDate } from '../utils/formatters.js';
import { handleAppError } from '../utils/error-handler.js';
import { renderIcons } from '../utils/icons.js';

export function renderReservationsPage(container) {
  let statusFilter = 'all';

  function draw() {
    const all = getReservationsWithDetails();
    const filtered = statusFilter === 'all' ? all : all.filter((r) => r.status === statusFilter);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Book Reservation Queue</h1>
          <p class="text-muted" style="margin:0;">First-come, first-served (FCFS) waitlist for out-of-stock titles with automatic collection holds.</p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-secondary" id="btn-expire-res">
            <i data-lucide="clock-alert" style="width:16px;height:16px;"></i>
            <span>Process Expired Holds</span>
          </button>
          <button type="button" class="btn btn-primary" id="btn-new-res">
            <i data-lucide="bookmark-plus" style="width:16px;height:16px;"></i>
            <span>New Reservation</span>
          </button>
        </div>
      </div>

      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="toolbar-group">
            <label class="form-label" style="margin:0;">Filter Status:
              <select class="form-control" id="res-status-filter" style="width:auto;display:inline-block;margin-left:8px;">
                <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Statuses (${all.length})</option>
                <option value="Pending" ${statusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Ready for Collection" ${statusFilter === 'Ready for Collection' ? 'selected' : ''}>Ready for Collection</option>
                <option value="Collected" ${statusFilter === 'Collected' ? 'selected' : ''}>Collected</option>
                <option value="Cancelled" ${statusFilter === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                <option value="Expired" ${statusFilter === 'Expired' ? 'selected' : ''}>Expired</option>
              </select>
            </label>
          </div>
          <span class="badge badge-info">FCFS Priority Queue</span>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="bookmark"></i></div>
              <h3>No Reservations Found</h3>
              <p class="text-muted">Create a reservation when a book has 0 available copies.</p>
            </div>`
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Res ID</th>
                    <th>Queue</th>
                    <th>Student</th>
                    <th>Book</th>
                    <th>Requested</th>
                    <th>Collection Deadline</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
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
                          <td>${r.queuePosition ? `<span class="badge badge-violet">#${r.queuePosition}</span>` : '—'}</td>
                          <td>
                            <strong>${escapeHTML(r.studentName)}</strong>
                            <div class="mono text-muted" style="font-size:0.75rem;">${escapeHTML(r.studentId)}</div>
                          </td>
                          <td>
                            <strong>${escapeHTML(r.bookTitle)}</strong>
                            <div class="text-muted" style="font-size:0.75rem;">${r.availableCopies} copies avail</div>
                          </td>
                          <td>${formatDate(r.requestedAt)}</td>
                          <td>${r.collectionDeadline ? formatDate(r.collectionDeadline) : '—'}</td>
                          <td><span class="badge ${badgeCls}">${escapeHTML(r.status)}</span></td>
                          <td>
                            <div class="toolbar-group">
                              ${
                                r.status === 'Pending'
                                  ? `<button type="button" class="btn btn-success btn-sm" data-res-approve="${escapeHTML(r.reservationId)}">Approve Hold</button>`
                                  : ''
                              }
                              ${
                                r.status === 'Pending' || r.status === 'Ready for Collection'
                                  ? `<button type="button" class="btn btn-danger btn-sm" data-res-cancel="${escapeHTML(r.reservationId)}">Cancel</button>`
                                  : '<span class="text-muted" style="font-size:0.78rem;">Closed</span>'
                              }
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;

    renderIcons(container);
    bindEvents();
  }

  function bindEvents() {
    document.getElementById('res-status-filter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });

    document.getElementById('btn-expire-res')?.addEventListener('click', () => {
      const { expiredCount, promotedCount } = expireOverdueReservations();
      if (expiredCount === 0) {
        showToast('No holds have passed their collection deadline.', 'info', 'Queue Up-to-Date');
      } else {
        showToast(`Expired ${expiredCount} hold(s) and promoted ${promotedCount} student(s) in queue.`, 'success', 'Queue Updated');
        draw();
      }
    });

    document.getElementById('btn-new-res')?.addEventListener('click', () => {
      const state = getState();
      const unavailableBooks = state.books.filter((b) => b.availableCopies === 0);

      openModal({
        title: 'Place Book Reservation',
        size: 'md',
        bodyHTML: `
          <form id="reservation-form">
            <div class="form-grid">
              <div class="form-group full-span">
                <label class="form-label">Select Student <span class="required">*</span></label>
                <select class="form-control" name="studentId" required>
                  <option value="">-- Choose active student --</option>
                  ${state.students
                    .map(
                      (s) => `
                    <option value="${escapeHTML(s.studentId)}">
                      ${escapeHTML(s.studentId)} — ${escapeHTML(s.fullName)} (${escapeHTML(s.status)})
                    </option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-group full-span">
                <label class="form-label">Select Unavailable Book <span class="required">*</span></label>
                <select class="form-control" name="bookId" required>
                  <option value="">-- Choose book (${unavailableBooks.length} currently out of stock) --</option>
                  ${state.books
                    .map(
                      (b) => `
                    <option value="${escapeHTML(b.bookId)}">
                      ${escapeHTML(b.bookId)} — ${escapeHTML(b.title)} (${b.availableCopies} avail)
                    </option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-group full-span">
                <label class="form-label">Notes</label>
                <input class="form-control" name="notes" placeholder="Optional priority or request note" />
              </div>
            </div>
          </form>
        `,
        footerHTML: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
          <button type="submit" form="reservation-form" class="btn btn-primary">Join Queue</button>
        `,
        onMount: (dialog) => {
          const form = dialog.querySelector('#reservation-form');
          form?.addEventListener('submit', (e) => {
            e.preventDefault();
            const payload = Object.fromEntries(new FormData(form).entries());
            try {
              const res = createReservation(payload);
              closeModal();
              showToast(`Reservation ${res.reservationId} added to queue.`, 'success', 'Reserved');
              draw();
            } catch (err) {
              handleAppError(err, 'Create Reservation');
            }
          });
        }
      });
    });

    container.querySelectorAll('[data-res-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try {
          const res = approveReservation(btn.dataset.resApprove);
          showToast(`Hold ${res.reservationId} is Ready for Collection until ${res.collectionDeadline}.`, 'success', 'Student Notified');
          draw();
        } catch (err) {
          handleAppError(err, 'Approve Reservation');
        }
      });
    });

    container.querySelectorAll('[data-res-cancel]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const resId = btn.dataset.resCancel;
        const ok = await confirmAction({
          title: 'Cancel Reservation',
          message: `Cancel reservation ${resId}? If a copy is available, the next student in queue will be promoted automatically.`,
          confirmText: 'Cancel Reservation'
        });
        if (!ok) return;
        try {
          const { promoted } = cancelReservation(resId);
          showToast(`Reservation ${resId} cancelled.${promoted ? ` Promoted ${promoted.reservationId}.` : ''}`, 'success', 'Cancelled');
          draw();
        } catch (err) {
          handleAppError(err, 'Cancel Reservation');
        }
      });
    });
  }

  draw();
}
