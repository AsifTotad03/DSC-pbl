/**
 * LIBRAX Sidebar Navigation Component
 * Supports dedicated Admin Portal and Student Portal navigation contexts.
 */
import { escapeHTML } from '../utils/formatters.js';

export const ADMIN_NAV_GROUPS = [
  {
    label: 'Admin Portal',
    items: [
      { id: 'admin', label: 'Admin Page', icon: 'shield' },
      { id: 'dashboard', label: 'Dashboard & KPIs', icon: 'layout-dashboard' },
      { id: 'analytics', label: 'Analytics & Reports', icon: 'bar-chart-3' }
    ]
  },
  {
    label: 'Library Operations',
    items: [
      { id: 'books', label: 'Book Catalog', icon: 'book-open' },
      { id: 'students', label: 'Student Directory', icon: 'users' },
      { id: 'issue-return', label: 'Issue & Return Desk', icon: 'arrow-left-right' },
      { id: 'reservations', label: 'Reservation Queue', icon: 'bookmark-check' },
      { id: 'fines', label: 'Fine Management', icon: 'indian-rupee' }
    ]
  },
  {
    label: 'Intelligence & Math',
    items: [
      { id: 'mathematics', label: 'Mathematics Lab', icon: 'sigma' },
      { id: 'recommendations', label: 'Recommendations', icon: 'sparkles' }
    ]
  },
  {
    label: 'Portals & System',
    items: [
      { id: 'student', label: 'Student Page', icon: 'graduation-cap' },
      { id: 'settings', label: 'Settings & Backup', icon: 'settings' },
      { id: 'landing', label: 'Landing Home', icon: 'home' }
    ]
  }
];

export const STUDENT_NAV_GROUPS = [
  {
    label: 'Student Portal',
    items: [
      { id: 'student', label: 'Student Page', icon: 'graduation-cap' },
      { id: 'recommendations', label: 'Recommendations', icon: 'sparkles' },
      { id: 'mathematics', label: 'Mathematics Lab', icon: 'sigma' }
    ]
  },
  {
    label: 'Switch Workspace',
    items: [
      { id: 'admin', label: 'Admin Page', icon: 'shield' },
      { id: 'dashboard', label: 'Admin Dashboard', icon: 'layout-dashboard' },
      { id: 'landing', label: 'Landing Home', icon: 'home' }
    ]
  }
];

export function renderSidebar(activeRoute, metrics, portalMode = 'admin') {
  const overdueBadge = metrics?.kpis?.overdueBooks || 0;
  const resBadge = metrics?.kpis?.pendingReservations || 0;
  const groups = portalMode === 'student' ? STUDENT_NAV_GROUPS : ADMIN_NAV_GROUPS;

  return `
    <aside class="sidebar" id="app-sidebar" aria-label="Primary Navigation">
      <div class="sidebar-header">
        <div class="brand-mark">
          <div class="brand-icon" aria-hidden="true">
            <i data-lucide="library" style="width:20px;height:20px;"></i>
          </div>
          <div>
            <div style="font-size:1.08rem;line-height:1;">LIBRAX</div>
            <div style="font-size:0.65rem;color:var(--accent-gold);letter-spacing:0.1em;font-weight:600;margin-top:2px;">
              ${portalMode === 'student' ? 'STUDENT PORTAL' : 'ADMIN PORTAL'}
            </div>
          </div>
        </div>
        <button type="button" class="btn btn-ghost icon-btn mobile-menu-btn" id="close-sidebar-btn" aria-label="Close navigation menu">
          <i data-lucide="x" style="width:18px;height:18px;"></i>
        </button>
      </div>

      <nav class="sidebar-nav">
        ${groups
          .map(
            (group) => `
          <div class="nav-section-label">${escapeHTML(group.label)}</div>
          ${group.items
            .map((item) => {
              const isActive = activeRoute === item.id;
              let badge = '';
              if (item.id === 'issue-return' && overdueBadge > 0) {
                badge = `<span class="nav-badge" style="background:rgba(212,106,106,0.2);color:#e59393;">${overdueBadge}</span>`;
              } else if (item.id === 'reservations' && resBadge > 0) {
                badge = `<span class="nav-badge">${resBadge}</span>`;
              }
              return `
                <button
                  type="button"
                  class="nav-item ${isActive ? 'active' : ''}"
                  data-nav="${item.id}"
                  ${isActive ? 'aria-current="page"' : ''}
                >
                  <i data-lucide="${item.icon}" style="width:18px;height:18px;"></i>
                  <span>${escapeHTML(item.label)}</span>
                  ${badge}
                </button>
              `;
            })
            .join('')}
        `
          )
          .join('')}
      </nav>

      <div class="sidebar-footer">
        <div style="font-weight:600;color:var(--text-secondary);">SMARTER LIBRARY.</div>
        <div>INTELLIGENT LEARNING.</div>
        <div style="margin-top:6px;font-size:0.72rem;opacity:0.8;">Discrete Structures PBL · LocalStorage</div>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
  `;
}
