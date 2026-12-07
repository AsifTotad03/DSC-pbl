/**
 * LIBRAX Analytics & Printable Reports Page
 */
import { getAnalyticsReport } from '../services/transaction-service.js';
import { getState } from '../services/storage.js';
import { escapeHTML, formatCurrency, formatDate } from '../utils/formatters.js';
import { createChart, destroyCharts, CHART_PALETTE } from '../utils/chart-utils.js';
import { triggerPrintHTML } from '../utils/print-utils.js';

export function renderAnalyticsPage(container) {
  let startDate = '';
  let endDate = '';
  const charts = [];

  function draw() {
    destroyCharts(charts);
    const report = getAnalyticsReport({ startDate, endDate });
    const settings = getState().settings;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Analytics & Reports</h1>
          <p class="text-muted" style="margin:0;">Interactive Chart.js visualizations generated from stored transactions, catalog inventory, and fine records.</p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-primary" id="print-analytics-report">
            <i data-lucide="printer" style="width:16px;height:16px;"></i>
            <span>Print Report</span>
          </button>
        </div>
      </div>

      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin:0;">
          <div class="toolbar-group">
            <label class="form-label" style="margin:0;">From:
              <input type="date" class="form-control" id="analytics-start" value="${escapeHTML(startDate)}" style="width:auto;display:inline-block;margin-left:6px;" />
            </label>
            <label class="form-label" style="margin:0;">To:
              <input type="date" class="form-control" id="analytics-end" value="${escapeHTML(endDate)}" style="width:auto;display:inline-block;margin-left:6px;" />
            </label>
            <button type="button" class="btn btn-secondary btn-sm" id="analytics-apply">Apply Filter</button>
            <button type="button" class="btn btn-ghost btn-sm" id="analytics-clear">Clear</button>
          </div>
          <span class="badge badge-info">${report.filteredTxnsCount} Matching Transactions</span>
        </div>
      </div>

      <section class="kpi-grid">
        <div class="glass-card kpi-card">
          <div class="kpi-value">${report.totalInventory}</div>
          <div class="kpi-label">Total Inventory Copies</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value">${report.issuedCount}</div>
          <div class="kpi-label">Transactions (Filtered)</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:var(--success);">${report.returnedCount}</div>
          <div class="kpi-label">Books Returned</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:var(--danger);">${report.overdueCount}</div>
          <div class="kpi-label">Active Overdue</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:var(--accent-cyan);">${report.activeStudents}</div>
          <div class="kpi-label">Active Students</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-value" style="color:var(--warning);">${formatCurrency(report.totalPaidFines, settings.currency)}</div>
          <div class="kpi-label">Fines Collected (${formatCurrency(report.totalOutstandingFines, settings.currency)} Due)</div>
        </div>
      </section>

      <div class="grid-2">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Monthly Transactions Trend (Line)</h3>
          </div>
          <div class="chart-box"><canvas id="analytics-line-chart"></canvas></div>
        </div>
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Most Popular Categories (Doughnut)</h3>
          </div>
          <div class="chart-box"><canvas id="analytics-cat-chart"></canvas></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Most Borrowed Books (Bar)</h3>
          </div>
          <div class="chart-box"><canvas id="analytics-books-chart"></canvas></div>
        </div>
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Fine Collection Summary (Doughnut)</h3>
          </div>
          <div class="chart-box"><canvas id="analytics-fine-chart"></canvas></div>
        </div>
      </div>
    `;

    document.getElementById('analytics-apply')?.addEventListener('click', () => {
      startDate = document.getElementById('analytics-start')?.value || '';
      endDate = document.getElementById('analytics-end')?.value || '';
      draw();
    });

    document.getElementById('analytics-clear')?.addEventListener('click', () => {
      startDate = '';
      endDate = '';
      draw();
    });

    document.getElementById('print-analytics-report')?.addEventListener('click', () => {
      const rangeText = startDate || endDate
        ? `${startDate ? formatDate(startDate) : 'Start'} to ${endDate ? formatDate(endDate) : 'Today'}`
        : 'All Recorded Dates';
      triggerPrintHTML(`
        <h2 style="margin-top:0;">${escapeHTML(settings.libraryName)} — Analytics Report</h2>
        <p><strong>Date Scope:</strong> ${escapeHTML(rangeText)}</p>
        <table class="print-table">
          <tr><th>Total Inventory Copies</th><td>${report.totalInventory}</td></tr>
          <tr><th>Transactions in Scope</th><td>${report.issuedCount}</td></tr>
          <tr><th>Books Returned</th><td>${report.returnedCount}</td></tr>
          <tr><th>Currently Overdue</th><td>${report.overdueCount}</td></tr>
          <tr><th>Active Students</th><td>${report.activeStudents}</td></tr>
          <tr><th>Fines Collected</th><td>${formatCurrency(report.totalPaidFines, settings.currency)}</td></tr>
          <tr><th>Outstanding Fines</th><td>${formatCurrency(report.totalOutstandingFines, settings.currency)}</td></tr>
        </table>
        <h3 style="margin-top:20px;">Top Borrowed Books</h3>
        <table class="print-table">
          <thead><tr><th>Book ID</th><th>Title</th><th>Category</th><th>Borrows</th></tr></thead>
          <tbody>
            ${report.topBooks.map((b) => `<tr><td>${escapeHTML(b.bookId)}</td><td>${escapeHTML(b.title)}</td><td>${escapeHTML(b.category)}</td><td>${b.count}</td></tr>`).join('')}
          </tbody>
        </table>
      `);
    });

    createChart(
      document.getElementById('analytics-line-chart'),
      {
        type: 'line',
        data: {
          labels: report.monthlySeries.map((m) => m.label),
          datasets: [
            {
              label: 'Issued',
              data: report.monthlySeries.map((m) => m.issued),
              borderColor: '#d4a853',
              backgroundColor: 'rgba(212, 168, 83, 0.16)',
              fill: true,
              tension: 0.35
            },
            {
              label: 'Returned',
              data: report.monthlySeries.map((m) => m.returned),
              borderColor: '#52a388',
              backgroundColor: 'rgba(82, 163, 136, 0.12)',
              fill: true,
              tension: 0.35
            }
          ]
        }
      },
      charts
    );

    const catKeys = Object.keys(report.categoryBorrows);
    createChart(
      document.getElementById('analytics-cat-chart'),
      {
        type: 'doughnut',
        data: {
          labels: catKeys.length ? catKeys : ['No Data'],
          datasets: [
            {
              data: catKeys.length ? catKeys.map((k) => report.categoryBorrows[k]) : [1],
              backgroundColor: CHART_PALETTE
            }
          ]
        }
      },
      charts
    );

    createChart(
      document.getElementById('analytics-books-chart'),
      {
        type: 'bar',
        data: {
          labels: report.topBooks.map((b) => b.title.slice(0, 20)),
          datasets: [
            {
              label: 'Borrow Count',
              data: report.topBooks.map((b) => b.count),
              backgroundColor: 'rgba(212, 168, 83, 0.72)',
              borderColor: '#d4a853',
              borderRadius: 6
            }
          ]
        },
        options: {
          indexAxis: 'y'
        }
      },
      charts
    );

    createChart(
      document.getElementById('analytics-fine-chart'),
      {
        type: 'doughnut',
        data: {
          labels: ['Collected Fines', 'Outstanding Fines'],
          datasets: [
            {
              data: [report.totalPaidFines, report.totalOutstandingFines],
              backgroundColor: ['#52a388', '#d46a6a']
            }
          ]
        }
      },
      charts
    );
  }

  draw();
  return () => destroyCharts(charts);
}
