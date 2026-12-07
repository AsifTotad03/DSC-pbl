/**
 * LIBRAX Admin Dashboard Page
 * Live KPIs, Charts from stored records, Overdue alerts, Recent & Popular books.
 */
import { getDashboardMetrics, getAnalyticsReport } from '../services/transaction-service.js';
import { getState } from '../services/storage.js';
import { escapeHTML, formatDate } from '../utils/formatters.js';
import { createChart, destroyCharts, CHART_PALETTE } from '../utils/chart-utils.js';

export function renderDashboardPage(container, navigate) {
  const metrics = getDashboardMetrics();
  const analytics = getAnalyticsReport();
  const settings = getState().settings;
  const charts = [];

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Library Control Center</h1>
        <p class="text-muted" style="margin:0;">Real-time metrics computed directly from stored catalog, student, and transaction records.</p>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn-primary" data-dash-nav="issue-return">
          <i data-lucide="arrow-left-right" style="width:16px;height:16px;"></i>
          <span>Issue / Return Book</span>
        </button>
        <button type="button" class="btn btn-secondary" data-dash-nav="books">
          <i data-lucide="plus" style="width:16px;height:16px;"></i>
          <span>Add Book</span>
        </button>
        <button type="button" class="btn btn-secondary" data-dash-nav="students">
          <i data-lucide="user-plus" style="width:16px;height:16px;"></i>
          <span>Add Student</span>
        </button>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Library Key Metrics">
      <div class="glass-card kpi-card interactive">
        <div class="kpi-icon" style="background:rgba(212,168,83,0.14);color:var(--accent-gold);"><i data-lucide="book-copy"></i></div>
        <div class="kpi-value">${metrics.kpis.totalBooks}</div>
        <div class="kpi-label">Total Books (${metrics.kpis.totalTitles} Titles)</div>
      </div>
      <div class="glass-card kpi-card interactive">
        <div class="kpi-icon" style="background:rgba(82,163,136,0.15);color:#52a388;"><i data-lucide="check-circle-2"></i></div>
        <div class="kpi-value">${metrics.kpis.availableBooks}</div>
        <div class="kpi-label">Available Copies</div>
      </div>
      <div class="glass-card kpi-card interactive">
        <div class="kpi-icon" style="background:rgba(122,158,194,0.15);color:#7a9ec2;"><i data-lucide="book-up"></i></div>
        <div class="kpi-value">${metrics.kpis.issuedBooks}</div>
        <div class="kpi-label">Issued Books</div>
      </div>
      <div class="glass-card kpi-card interactive">
        <div class="kpi-icon" style="background:rgba(157,126,168,0.15);color:#9d7ea8;"><i data-lucide="users"></i></div>
        <div class="kpi-value">${metrics.kpis.registeredStudents}</div>
        <div class="kpi-label">Registered Students</div>
      </div>
      <div class="glass-card kpi-card interactive">
        <div class="kpi-icon" style="background:rgba(212,106,106,0.15);color:#d46a6a;"><i data-lucide="alert-triangle"></i></div>
        <div class="kpi-value" style="color:${metrics.kpis.overdueBooks > 0 ? 'var(--danger)' : 'inherit'};">${metrics.kpis.overdueBooks}</div>
        <div class="kpi-label">Overdue Books</div>
      </div>
      <div class="glass-card kpi-card interactive">
        <div class="kpi-icon" style="background:rgba(212,154,69,0.15);color:#d49a45;"><i data-lucide="bookmark"></i></div>
        <div class="kpi-value">${metrics.kpis.pendingReservations}</div>
        <div class="kpi-label">Pending Reservations</div>
      </div>
    </section>

    <div class="grid-2">
      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="trending-up" style="width:18px;height:18px;color:var(--accent-cyan);"></i> Monthly Issue & Return Statistics</h3>
          <span class="badge badge-info">Live Data</span>
        </div>
        <div class="chart-box"><canvas id="dash-monthly-chart"></canvas></div>
      </div>

      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="pie-chart" style="width:18px;height:18px;color:var(--accent-violet);"></i> Category Distribution</h3>
          <span class="badge badge-violet">${Object.keys(metrics.categoryCounts).length} Categories</span>
        </div>
        <div class="chart-box"><canvas id="dash-category-chart"></canvas></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="clock" style="width:18px;height:18px;color:var(--accent-blue);"></i> Recent Transactions</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="issue-return">View All</button>
        </div>
        ${
          metrics.recentTransactions.length === 0
            ? `<div class="empty-state"><p class="text-muted">No transactions recorded yet.</p></div>`
            : `<div class="table-wrap"><table class="data-table">
                <thead><tr><th>ID</th><th>Student</th><th>Book</th><th>Date</th><th>Status</th></tr></thead>
                <tbody>
                  ${metrics.recentTransactions
                    .map(
                      (t) => `
                    <tr>
                      <td class="mono">${escapeHTML(t.transactionId)}</td>
                      <td>${escapeHTML(t.studentName)}</td>
                      <td>${escapeHTML(t.bookTitle)}</td>
                      <td>${formatDate(t.issueDate)}</td>
                      <td><span class="badge ${t.status === 'Issued' ? 'badge-info' : 'badge-success'}">${escapeHTML(t.status)}</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table></div>`
        }
      </div>

      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="bell-ring" style="width:18px;height:18px;color:var(--danger);"></i> Overdue Notifications</h3>
          <span class="badge ${metrics.overdueRecords.length ? 'badge-danger' : 'badge-success'}">
            ${metrics.overdueRecords.length} Overdue
          </span>
        </div>
        ${
          metrics.overdueRecords.length === 0
            ? `<div class="empty-state"><div class="empty-state-icon"><i data-lucide="check"></i></div><p class="text-muted" style="margin:0;">All active loans are within their due dates.</p></div>`
            : `<div class="step-list">
                ${metrics.overdueRecords
                  .slice(0, 5)
                  .map(
                    (o) => `
                  <div class="step-check fail">
                    <div>
                      <strong>${escapeHTML(o.bookTitle)}</strong>
                      <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHTML(o.studentName)} (${escapeHTML(o.studentId)}) · Due ${formatDate(o.dueDate)}</div>
                    </div>
                    <div style="text-align:right;">
                      <span class="badge badge-danger">${o.overdueDays}d overdue</span>
                      <div style="font-size:0.75rem;color:#fca5a5;margin-top:3px;">Est. ${escapeHTML(settings.currency)}${o.overdueDays * settings.finePerDay}</div>
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>`
        }
      </div>
    </div>

    <div class="grid-2">
      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="award" style="width:18px;height:18px;color:var(--warning);"></i> Most Borrowed Books</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="recommendations">Recommendations</button>
        </div>
        <div class="step-list">
          ${metrics.mostBorrowedBooks
            .map(
              (b) => `
            <div class="step-check">
              <div>
                <strong>${escapeHTML(b.title)}</strong>
                <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHTML(b.author)} · ${escapeHTML(b.category)}</div>
              </div>
              <span class="badge badge-info">${b.borrowCount} borrows</span>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="glass-card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="sparkles" style="width:18px;height:18px;color:var(--success);"></i> Recently Added Books</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-dash-nav="books">Catalog</button>
        </div>
        <div class="step-list">
          ${metrics.recentlyAddedBooks
            .map(
              (b) => `
            <div class="step-check">
              <div>
                <strong>${escapeHTML(b.title)}</strong>
                <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHTML(b.bookId)} · Added ${formatDate(b.addedAt)}</div>
              </div>
              <span class="badge ${b.availableCopies > 0 ? 'badge-success' : 'badge-warning'}">${b.availableCopies}/${b.totalCopies} avail</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-dash-nav]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.dashNav));
  });

  // Render charts from actual stored records
  const monthlyCanvas = document.getElementById('dash-monthly-chart');
  createChart(
    monthlyCanvas,
    {
      type: 'bar',
      data: {
        labels: analytics.monthlySeries.map((m) => m.label),
        datasets: [
          {
            label: 'Books Issued',
            data: analytics.monthlySeries.map((m) => m.issued),
            backgroundColor: 'rgba(212, 168, 83, 0.72)',
            borderColor: '#d4a853',
            borderRadius: 6
          },
          {
            label: 'Books Returned',
            data: analytics.monthlySeries.map((m) => m.returned),
            backgroundColor: 'rgba(82, 163, 136, 0.72)',
            borderColor: '#52a388',
            borderRadius: 6
          }
        ]
      }
    },
    charts
  );

  const catCanvas = document.getElementById('dash-category-chart');
  const catLabels = Object.keys(metrics.categoryCounts);
  createChart(
    catCanvas,
    {
      type: 'doughnut',
      data: {
        labels: catLabels,
        datasets: [
          {
            data: catLabels.map((k) => metrics.categoryCounts[k]),
            backgroundColor: CHART_PALETTE,
            borderWidth: 1,
            borderColor: 'rgba(4,7,18,0.6)'
          }
        ]
      },
      options: {
        plugins: {
          legend: { position: 'right' }
        }
      }
    },
    charts
  );

  return () => destroyCharts(charts);
}
