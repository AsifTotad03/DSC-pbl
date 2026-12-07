/**
 * LIBRAX Chart.js Registry & Consistent Theme Config
 */
import Chart from 'chart.js/auto';

export const CHART_PALETTE = [
  '#d4a853',
  '#52a388',
  '#7a9ec2',
  '#b68937',
  '#9d7ea8',
  '#c98a63',
  '#6da6a0'
];

export function createChart(canvas, config, registryArray = null) {
  if (!canvas) return null;
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const tickColor = isLight ? '#57534e' : '#8a867e';
  const gridColor = isLight ? 'rgba(28, 25, 23, 0.08)' : 'rgba(243, 241, 236, 0.08)';
  const legendColor = isLight ? '#1c1917' : '#c4c0b7';

  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: legendColor, font: { family: 'Inter, sans-serif', size: 12 } }
      }
    }
  };

  if (config.type !== 'doughnut' && config.type !== 'pie') {
    baseOptions.scales = {
      x: {
        ticks: { color: tickColor },
        grid: { color: gridColor }
      },
      y: {
        ticks: { color: tickColor },
        grid: { color: gridColor },
        beginAtZero: true
      }
    };
  }

  const merged = {
    ...config,
    options: {
      ...baseOptions,
      ...(config.options || {}),
      plugins: {
        ...baseOptions.plugins,
        ...(config.options?.plugins || {})
      },
      scales: config.type === 'doughnut' || config.type === 'pie'
        ? undefined
        : {
            ...baseOptions.scales,
            ...(config.options?.scales || {})
          }
    }
  };

  const instance = new Chart(canvas, merged);
  if (Array.isArray(registryArray)) {
    registryArray.push(instance);
  }
  return instance;
}

export function destroyCharts(registryArray) {
  if (!Array.isArray(registryArray)) return;
  while (registryArray.length > 0) {
    const ch = registryArray.pop();
    try {
      ch?.destroy();
    } catch {
      // ignore
    }
  }
}
