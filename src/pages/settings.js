/**
 * LIBRAX Settings, Backup Import/Export, Demo Reset & Audit Log Page
 */
import {
  getState,
  updateState,
  appendAuditLog,
  resetDemoData,
  exportBackupJSON,
  importBackupJSON
} from '../services/storage.js';
import { validateSettingsInput } from '../utils/validators.js';
import { applyFieldErrors, handleAppError } from '../utils/error-handler.js';
import { confirmAction } from '../components/confirmation.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatDateTime } from '../utils/formatters.js';
import { renderIcons } from '../utils/icons.js';

export function renderSettingsPage(container, onSettingsChanged) {
  function draw() {
    const state = getState();
    const s = state.settings;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Settings & Data Persistence</h1>
          <p class="text-muted" style="margin:0;">Configure circulation rules, theme preference, JSON backup/restore, and demonstration dataset controls.</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="sliders" style="width:18px;height:18px;color:var(--accent-cyan);"></i> Library Configuration</h3>
          </div>
          <form id="settings-form" novalidate>
            <div class="form-grid">
              <div class="form-group full-span">
                <label class="form-label">Library Name <span class="required">*</span></label>
                <input class="form-control" name="libraryName" value="${escapeHTML(s.libraryName)}" required />
                <div class="error-hint" data-error-for="libraryName"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Borrowing Period (Days) <span class="required">*</span></label>
                <input type="number" min="1" max="90" class="form-control" name="borrowingPeriodDays" value="${s.borrowingPeriodDays}" required />
                <div class="error-hint" data-error-for="borrowingPeriodDays"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Fine Per Overdue Day <span class="required">*</span></label>
                <input type="number" min="0" max="500" step="1" class="form-control" name="finePerDay" value="${s.finePerDay}" required />
                <div class="error-hint" data-error-for="finePerDay"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Default Borrowing Limit <span class="required">*</span></label>
                <input type="number" min="1" max="15" class="form-control" name="defaultBorrowingLimit" value="${s.defaultBorrowingLimit}" required />
                <div class="error-hint" data-error-for="defaultBorrowingLimit"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Reservation Hold Window (Days) <span class="required">*</span></label>
                <input type="number" min="1" max="14" class="form-control" name="reservationCollectionDays" value="${s.reservationCollectionDays}" required />
                <div class="error-hint" data-error-for="reservationCollectionDays"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Currency Symbol</label>
                <select class="form-control" name="currency">
                  <option value="₹" ${s.currency === '₹' ? 'selected' : ''}>₹ (INR)</option>
                  <option value="$" ${s.currency === '$' ? 'selected' : ''}>$ (USD)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Theme Preference</label>
                <select class="form-control" name="theme">
                  <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Obsidian & Champagne Dark</option>
                  <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Editorial Ivory Light</option>
                </select>
              </div>
            </div>
            <div style="margin-top:1.15rem;">
              <button type="submit" class="btn btn-primary">Save Settings</button>
            </div>
          </form>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="database" style="width:18px;height:18px;color:var(--accent-violet);"></i> Storage & Backup Controls</h3>
          </div>
          <p class="text-muted" style="font-size:0.86rem;">
            <strong>Academic Storage Notice:</strong> LIBRAX uses browser <code>LocalStorage</code> for persistent single-browser demonstration. It is not intended as multi-user production database storage.
          </p>

          <div class="step-list" style="margin-bottom:1.1rem;">
            <div class="step-check"><span>Books Stored</span><strong>${state.books.length}</strong></div>
            <div class="step-check"><span>Students Stored</span><strong>${state.students.length}</strong></div>
            <div class="step-check"><span>Transactions & Fines</span><strong>${state.transactions.length} txns / ${state.fines.length} fines</strong></div>
          </div>

          <div class="toolbar-group" style="margin-bottom:1rem;">
            <button type="button" class="btn btn-secondary" id="btn-export-json">
              <i data-lucide="download" style="width:16px;height:16px;"></i>
              <span>Export JSON Backup</span>
            </button>
            <label class="btn btn-secondary" style="cursor:pointer;">
              <i data-lucide="upload" style="width:16px;height:16px;"></i>
              <span>Import JSON Backup</span>
              <input type="file" id="input-import-json" accept="application/json,.json" style="display:none;" />
            </label>
            <button type="button" class="btn btn-danger" id="btn-reset-demo">
              <i data-lucide="rotate-ccw" style="width:16px;height:16px;"></i>
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>
      </div>

      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="file-text" style="width:18px;height:18px;color:var(--accent-blue);"></i> Recent Audit Logs</h3>
          <span class="badge badge-neutral">${state.auditLogs.length} entries</span>
        </div>
        <div class="table-wrap" style="max-height:280px;overflow-y:auto;">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              ${state.auditLogs
                .slice(0, 20)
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
    bindEvents();
  }

  function bindEvents() {
    const form = document.getElementById('settings-form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(form).entries());
      const validation = validateSettingsInput(payload);
      if (!validation.valid) {
        applyFieldErrors(form, validation.errors);
        showToast('Please correct the highlighted settings fields.', 'error', 'Validation Error');
        return;
      }

      try {
        updateState((draft) => {
          draft.settings = {
            libraryName: payload.libraryName.trim(),
            borrowingPeriodDays: Number(payload.borrowingPeriodDays),
            finePerDay: Number(payload.finePerDay),
            defaultBorrowingLimit: Number(payload.defaultBorrowingLimit),
            reservationCollectionDays: Number(payload.reservationCollectionDays),
            currency: payload.currency || '₹',
            theme: payload.theme || 'dark'
          };
          appendAuditLog(draft, 'SETTINGS_UPDATED', `Updated configuration (${draft.settings.borrowingPeriodDays}d loan, ${draft.settings.currency}${draft.settings.finePerDay}/day fine).`);
        });
        showToast('Settings saved persistently.', 'success', 'Settings Updated');
        onSettingsChanged?.();
        draw();
      } catch (err) {
        handleAppError(err, 'Save Settings');
      }
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      try {
        const json = exportBackupJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `librax-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Exported complete library JSON backup.', 'success', 'Backup Downloaded');
      } catch (err) {
        handleAppError(err, 'Export Backup');
      }
    });

    document.getElementById('input-import-json')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        importBackupJSON(text);
        showToast('Library JSON backup restored successfully.', 'success', 'Backup Imported');
        onSettingsChanged?.();
        draw();
      } catch (err) {
        handleAppError(err, 'Import Backup');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('btn-reset-demo')?.addEventListener('click', async () => {
      const ok = await confirmAction({
        title: 'Reset Demonstration Data',
        message: 'Restore all books, students, transactions, reservations, and fines back to the initial college PBL demonstration dataset?',
        confirmText: 'Reset Demo Data'
      });
      if (!ok) return;
      try {
        resetDemoData();
        showToast('Demonstration dataset restored (22 books, 12 students).', 'success', 'Demo Reset');
        onSettingsChanged?.();
        draw();
      } catch (err) {
        handleAppError(err, 'Reset Demo Data');
      }
    });
  }

  draw();
}
