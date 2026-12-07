/**
 * LIBRAX Top Navbar Component
 */
import { escapeHTML } from '../utils/formatters.js';

const PAGE_TITLES = {
  admin: 'Admin Operations Portal',
  student: 'Student Self-Service Portal',
  dashboard: 'Admin Dashboard',
  books: 'Book Management',
  students: 'Student Directory',
  'issue-return': 'Book Issue & Return',
  reservations: 'Reservation Queue',
  fines: 'Fine Management',
  analytics: 'Analytics & Reports',
  recommendations: 'Smart Recommendations',
  mathematics: 'Mathematics Lab (Units 1–6)',
  settings: 'Settings & Data Management'
};

export function renderNavbar(activeRoute, settings, portalMode = 'admin') {
  const title = PAGE_TITLES[activeRoute] || 'LIBRAX';
  const themeIcon = settings.theme === 'light' ? 'moon' : 'sun';

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="btn btn-secondary icon-btn mobile-menu-btn" id="open-sidebar-btn" aria-label="Open navigation menu">
          <i data-lucide="menu" style="width:18px;height:18px;"></i>
        </button>
        <div>
          <div style="font-weight:700;font-size:1.02rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(title)}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHTML(settings.libraryName)}</div>
        </div>
      </div>

      <div class="toolbar-group">
        <div class="portal-switcher" role="group" aria-label="Switch Portal">
          <button type="button" class="portal-pill ${portalMode === 'admin' ? 'active' : ''}" data-quick-nav="admin">
            <i data-lucide="shield" style="width:13px;height:13px;"></i>
            <span>Admin Page</span>
          </button>
          <button type="button" class="portal-pill ${portalMode === 'student' ? 'active' : ''}" data-quick-nav="student">
            <i data-lucide="graduation-cap" style="width:13px;height:13px;"></i>
            <span>Student Page</span>
          </button>
        </div>

        <button type="button" class="btn btn-secondary btn-sm" data-quick-nav="mathematics">
          <i data-lucide="sigma" style="width:15px;height:15px;"></i>
          <span>Math Lab</span>
        </button>
        <button type="button" class="btn btn-secondary icon-btn" id="toggle-theme-btn" title="Toggle Dark/Light Theme" aria-label="Toggle theme">
          <i data-lucide="${themeIcon}" style="width:16px;height:16px;"></i>
        </button>
      </div>
    </header>
  `;
}
