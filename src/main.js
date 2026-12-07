/**
 * LIBRAX – Smart Library Management System
 * Main Application Entry & Portal Router (Landing / Admin Portal / Student Portal)
 */
import './styles/main.css';
import './styles/components.css';
import './styles/dashboard.css';
import './styles/responsive.css';

import { getState, updateState } from './services/storage.js';
import { getDashboardMetrics } from './services/transaction-service.js';
import { attachGlobalErrorHandlers } from './utils/error-handler.js';
import { renderIcons } from './utils/icons.js';
import { renderSidebar } from './components/sidebar.js';
import { renderNavbar } from './components/navbar.js';

import { renderLandingPage } from './pages/landing.js';
import { renderAdminPortalPage } from './pages/admin-portal.js';
import { renderStudentPortalPage } from './pages/student-portal.js';
import { renderDashboardPage } from './pages/dashboard.js';
import { renderBooksPage } from './pages/books.js';
import { renderStudentsPage } from './pages/students.js';
import { renderIssueReturnPage } from './pages/issue-return.js';
import { renderReservationsPage } from './pages/reservations.js';
import { renderFinesPage } from './pages/fines.js';
import { renderAnalyticsPage } from './pages/analytics.js';
import { renderRecommendationsPage } from './pages/recommendations.js';
import { renderMathematicsPage } from './pages/mathematics.js';
import { renderSettingsPage } from './pages/settings.js';

const VALID_ROUTES = new Set([
  'landing',
  'admin',
  'student',
  'dashboard',
  'books',
  'students',
  'issue-return',
  'reservations',
  'fines',
  'analytics',
  'recommendations',
  'mathematics',
  'settings'
]);

let currentRoute = 'landing';
let activePortalMode = 'admin';
let activePageCleanup = null;

function applyThemeFromState() {
  const theme = getState().settings.theme || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
}

function getRouteFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_ROUTES.has(hash) ? hash : 'landing';
}

function navigate(route) {
  const safeRoute = VALID_ROUTES.has(route) ? route : 'dashboard';
  if (safeRoute === 'student') {
    activePortalMode = 'student';
  } else if (safeRoute === 'admin' || safeRoute === 'dashboard' || safeRoute === 'books' || safeRoute === 'students' || safeRoute === 'issue-return' || safeRoute === 'reservations' || safeRoute === 'fines' || safeRoute === 'analytics' || safeRoute === 'settings') {
    activePortalMode = 'admin';
  }
  currentRoute = safeRoute;
  if (window.location.hash !== `#/${safeRoute}`) {
    window.location.hash = `#/${safeRoute}`;
  }
  renderApp();
}

function renderApp() {
  if (typeof activePageCleanup === 'function') {
    try {
      activePageCleanup();
    } catch (err) {
      console.warn('[LIBRAX Cleanup]', err);
    }
    activePageCleanup = null;
  }

  applyThemeFromState();
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  if (currentRoute === 'landing') {
    activePageCleanup = renderLandingPage(appRoot, navigate) || null;
    renderIcons(appRoot);
    window.scrollTo({ top: 0 });
    return;
  }

  const state = getState();
  const metrics = getDashboardMetrics();

  appRoot.innerHTML = `
    <div class="app-shell">
      ${renderSidebar(currentRoute, metrics, activePortalMode)}
      <div class="main-area">
        ${renderNavbar(currentRoute, state.settings, activePortalMode)}
        <main class="page-content" id="page-stage"></main>
      </div>
    </div>
  `;

  const stage = document.getElementById('page-stage');
  switch (currentRoute) {
    case 'admin':
      activePageCleanup = renderAdminPortalPage(stage, navigate) || null;
      break;
    case 'student':
      activePageCleanup = renderStudentPortalPage(stage, navigate) || null;
      break;
    case 'dashboard':
      activePageCleanup = renderDashboardPage(stage, navigate) || null;
      break;
    case 'books':
      activePageCleanup = renderBooksPage(stage) || null;
      break;
    case 'students':
      activePageCleanup = renderStudentsPage(stage) || null;
      break;
    case 'issue-return':
      activePageCleanup = renderIssueReturnPage(stage) || null;
      break;
    case 'reservations':
      activePageCleanup = renderReservationsPage(stage) || null;
      break;
    case 'fines':
      activePageCleanup = renderFinesPage(stage) || null;
      break;
    case 'analytics':
      activePageCleanup = renderAnalyticsPage(stage) || null;
      break;
    case 'recommendations':
      activePageCleanup = renderRecommendationsPage(stage, navigate) || null;
      break;
    case 'mathematics':
      activePageCleanup = renderMathematicsPage(stage) || null;
      break;
    case 'settings':
      activePageCleanup = renderSettingsPage(stage, () => applyThemeFromState()) || null;
      break;
    default:
      activePageCleanup = renderDashboardPage(stage, navigate) || null;
  }

  bindShellEvents();
  renderIcons(appRoot);
  window.scrollTo({ top: 0 });
}

function bindShellEvents() {
  const sidebar = document.getElementById('app-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');

  const closeDrawer = () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('open');
  };

  document.getElementById('open-sidebar-btn')?.addEventListener('click', () => {
    sidebar?.classList.add('open');
    backdrop?.classList.add('open');
  });

  document.getElementById('close-sidebar-btn')?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDrawer();
      navigate(btn.dataset.nav);
    });
  });

  document.querySelectorAll('[data-quick-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.quickNav));
  });

  document.getElementById('toggle-theme-btn')?.addEventListener('click', () => {
    updateState((draft) => {
      draft.settings.theme = draft.settings.theme === 'light' ? 'dark' : 'light';
    });
    renderApp();
  });
}

function bootstrap() {
  attachGlobalErrorHandlers();
  getState();
  currentRoute = getRouteFromHash();
  if (currentRoute === 'student') activePortalMode = 'student';

  window.addEventListener('hashchange', () => {
    const next = getRouteFromHash();
    if (next !== currentRoute) {
      currentRoute = next;
      if (next === 'student') activePortalMode = 'student';
      else if (next === 'admin' || next === 'dashboard') activePortalMode = 'admin';
      renderApp();
    }
  });

  renderApp();
}

bootstrap();
