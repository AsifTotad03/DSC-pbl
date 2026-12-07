/**
 * LIBRAX Accessible Modal Component
 */
import { escapeHTML } from '../utils/formatters.js';

let activeCleanup = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (root) {
    root.innerHTML = '';
  }
}

export function openModal({ title, bodyHTML, footerHTML = '', size = 'md', onMount = null }) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return null;

  const sizeClass = size === 'sm' ? 'modal-sm' : size === 'lg' ? 'modal-lg' : '';

  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="librax-modal-title">
      <div class="modal-dialog ${sizeClass}">
        <div class="modal-header">
          <h3 id="librax-modal-title" style="margin:0;font-size:1.12rem;">${escapeHTML(title)}</h3>
          <button type="button" class="btn btn-ghost icon-btn" data-modal-close aria-label="Close dialog">×</button>
        </div>
        <div class="modal-body">${bodyHTML}</div>
        ${footerHTML ? `<div class="modal-footer">${footerHTML}</div>` : ''}
      </div>
    </div>
  `;

  const backdrop = root.querySelector('.modal-backdrop');
  const dialog = root.querySelector('.modal-dialog');

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeModal();
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === backdrop) {
      closeModal();
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  backdrop?.addEventListener('click', handleBackdropClick);
  root.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  activeCleanup = () => {
    document.removeEventListener('keydown', handleKeyDown);
    backdrop?.removeEventListener('click', handleBackdropClick);
  };

  if (typeof onMount === 'function') {
    onMount(dialog, closeModal);
  }

  return dialog;
}
