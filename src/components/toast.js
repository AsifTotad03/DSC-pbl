/**
 * LIBRAX Toast Notification Component
 */
import { escapeHTML } from '../utils/formatters.js';

const TITLES = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Notice'
};

export function showToast(message, type = 'info', title = TITLES[type] || 'Notice', durationMs = 4200) {
  const container = document.getElementById('toast-root');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');

  const iconChar = type === 'success' ? '✓' : type === 'error' ? '!' : type === 'warning' ? '⚠' : 'ℹ';
  toast.innerHTML = `
    <span class="badge badge-${type === 'error' ? 'danger' : type}" style="width:26px;height:26px;justify-content:center;padding:0;flex-shrink:0;">${iconChar}</span>
    <div class="toast-content">
      <div class="toast-title">${escapeHTML(title)}</div>
      <div class="toast-msg">${escapeHTML(message)}</div>
    </div>
    <button type="button" class="btn btn-ghost btn-sm" aria-label="Dismiss notification" style="padding:2px 6px;">×</button>
  `;

  const closeBtn = toast.querySelector('button');
  const removeToast = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(16px)';
    toast.style.transition = '0.18s ease';
    setTimeout(() => toast.remove(), 180);
  };

  closeBtn?.addEventListener('click', removeToast);
  container.appendChild(toast);

  if (durationMs > 0) {
    setTimeout(removeToast, durationMs);
  }
}
