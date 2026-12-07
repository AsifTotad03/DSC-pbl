/**
 * LIBRAX Fine Management Page
 * Outstanding vs Collected Fines (Indian Rupees ₹), Double-Payment Guard, Payment Receipts.
 */
import { getState } from '../services/storage.js';
import { getFinesWithDetails, payFine } from '../services/transaction-service.js';
import { openModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatCurrency, formatDate } from '../utils/formatters.js';
import { handleAppError } from '../utils/error-handler.js';
import { printFineReceipt } from '../utils/print-utils.js';
import { renderIcons } from '../utils/icons.js';

export function renderFinesPage(container) {
  let statusFilter = 'all';
  let search = '';

  function draw() {
    const settings = getState().settings;
    const allFines = getFinesWithDetails();

    const outstandingTotal = allFines
      .filter((f) => f.status === 'Outstanding')
      .reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const collectedTotal = allFines
      .filter((f) => f.status === 'Paid')
      .reduce((sum, f) => sum + Number(f.amount || 0), 0);

    const filtered = allFines.filter((f) => {
      const matchStatus = statusFilter === 'all' || f.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        f.studentName.toLowerCase().includes(q) ||
        f.studentId.toLowerCase().includes(q) ||
        f.transactionId.toLowerCase().includes(q) ||
        f.fineId.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Fine Management & Ledger</h1>
          <p class="text-muted" style="margin:0;">Track overdue penalties (${escapeHTML(settings.currency)}${settings.finePerDay}/day), collect payments, and issue receipts.</p>
        </div>
      </div>

      <div class="grid-3">
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:var(--danger);">${formatCurrency(outstandingTotal, settings.currency)}</div>
          <div class="kpi-label">Outstanding Fines (${allFines.filter((f) => f.status === 'Outstanding').length} Pending)</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:var(--success);">${formatCurrency(collectedTotal, settings.currency)}</div>
          <div class="kpi-label">Collected Fines (${allFines.filter((f) => f.status === 'Paid').length} Settled)</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value">${formatCurrency(outstandingTotal + collectedTotal, settings.currency)}</div>
          <div class="kpi-label">Total Assessed Fines</div>
        </div>
      </div>

      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="input-with-icon" style="flex:1;min-width:220px;">
            <span class="input-icon"><i data-lucide="search" style="width:16px;height:16px;"></i></span>
            <input type="search" class="form-control" id="fine-search" placeholder="Search by student name, ID, or transaction ID..." value="${escapeHTML(search)}" />
          </div>
          <select class="form-control" id="fine-status-filter" style="width:auto;" aria-label="Filter fines by status">
            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Fines</option>
            <option value="Outstanding" ${statusFilter === 'Outstanding' ? 'selected' : ''}>Outstanding Only</option>
            <option value="Paid" ${statusFilter === 'Paid' ? 'selected' : ''}>Paid Only</option>
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="check-circle"></i></div>
              <h3>No Fine Records Match</h3>
              <p class="text-muted">Adjust your search or status filter.</p>
            </div>`
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Fine ID</th>
                    <th>Student</th>
                    <th>Txn / Book</th>
                    <th>Overdue Days</th>
                    <th>Fine Amount</th>
                    <th>Status</th>
                    <th>Payment Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered
                    .map(
                      (f) => `
                    <tr>
                      <td class="mono">${escapeHTML(f.fineId)}</td>
                      <td>
                        <strong>${escapeHTML(f.studentName)}</strong>
                        <div class="mono text-muted" style="font-size:0.75rem;">${escapeHTML(f.studentId)}</div>
                      </td>
                      <td>
                        <div class="mono" style="font-size:0.8rem;">${escapeHTML(f.transactionId)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(f.bookTitle)}</div>
                      </td>
                      <td>${f.overdueDays} day(s)</td>
                      <td><strong>${formatCurrency(f.amount, settings.currency)}</strong></td>
                      <td>
                        <span class="badge ${f.status === 'Paid' ? 'badge-success' : 'badge-danger'}">${escapeHTML(f.status)}</span>
                      </td>
                      <td>${f.paidAt ? `${formatDate(f.paidAt)} (${escapeHTML(f.paymentMethod || 'Cash')})` : '—'}</td>
                      <td>
                        ${
                          f.status === 'Outstanding'
                            ? `<button type="button" class="btn btn-primary btn-sm" data-pay-fine="${escapeHTML(f.fineId)}">Record Payment</button>`
                            : `<button type="button" class="btn btn-secondary btn-sm" data-print-fine="${escapeHTML(f.fineId)}">Print Receipt</button>`
                        }
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;

    renderIcons(container);
    bindEvents(allFines, settings);
  }

  function bindEvents(allFines, settings) {
    document.getElementById('fine-search')?.addEventListener('input', (e) => {
      search = e.target.value;
      draw();
      const restored = document.getElementById('fine-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('fine-status-filter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });

    container.querySelectorAll('[data-pay-fine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fine = allFines.find((f) => f.fineId === btn.dataset.payFine);
        if (!fine) return;

        openModal({
          title: `Collect Fine · ${fine.fineId}`,
          size: 'sm',
          bodyHTML: `
            <div class="step-list" style="margin-bottom:1rem;">
              <div class="step-check"><span>Student</span><strong>${escapeHTML(fine.studentName)}</strong></div>
              <div class="step-check"><span>Amount Due</span><strong style="color:var(--danger);">${formatCurrency(fine.amount, settings.currency)}</strong></div>
            </div>
            <div class="form-group">
              <label class="form-label" for="fine-pay-method">Payment Method</label>
              <select class="form-control" id="fine-pay-method">
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Debit / Credit Card</option>
              </select>
            </div>
          `,
          footerHTML: `
            <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="btn btn-primary" id="confirm-pay-fine">Mark Paid & Print Receipt</button>
          `,
          onMount: (dialog) => {
            dialog.querySelector('#confirm-pay-fine')?.addEventListener('click', () => {
              const method = dialog.querySelector('#fine-pay-method')?.value || 'UPI';
              try {
                const receipt = payFine(fine.fineId, method);
                closeModal();
                showToast(`Collected ${formatCurrency(receipt.fine.amount, settings.currency)} via ${method}.`, 'success', 'Fine Paid');
                printFineReceipt(receipt);
                draw();
              } catch (err) {
                closeModal();
                handleAppError(err, 'Fine Payment');
              }
            });
          }
        });
      });
    });

    container.querySelectorAll('[data-print-fine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fine = allFines.find((f) => f.fineId === btn.dataset.printFine);
        if (!fine) return;
        const student = getState().students.find((s) => s.studentId === fine.studentId);
        printFineReceipt({ fine, student, settings });
      });
    });
  }

  draw();
}
