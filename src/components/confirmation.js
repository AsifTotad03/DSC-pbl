/**
 * LIBRAX Confirmation Dialog Component
 */
import { openModal, closeModal } from './modal.js';
import { escapeHTML } from '../utils/formatters.js';

export function confirmAction({
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger'
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      closeModal();
      resolve(result);
    };

    const btnClass = variant === 'danger' ? 'btn-danger' : 'btn-primary';
    openModal({
      title,
      size: 'sm',
      bodyHTML: `<p style="margin:0;color:var(--text-secondary);">${escapeHTML(message)}</p>`,
      footerHTML: `
        <button type="button" class="btn btn-secondary" data-confirm-no>${escapeHTML(cancelText)}</button>
        <button type="button" class="btn ${btnClass}" data-confirm-yes>${escapeHTML(confirmText)}</button>
      `,
      onMount: (dialog) => {
        dialog.querySelector('[data-confirm-no]')?.addEventListener('click', () => finish(false));
        dialog.querySelector('[data-confirm-yes]')?.addEventListener('click', () => finish(true));
        dialog.querySelector('[data-modal-close]')?.addEventListener('click', () => finish(false));
      }
    });
  });
}
