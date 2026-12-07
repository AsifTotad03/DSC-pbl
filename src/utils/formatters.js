/**
 * LIBRAX Formatters & Safe HTML Escaping
 */

export function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatCurrency(amount, currencySymbol = '₹') {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return `${currencySymbol}0`;
  return `${currencySymbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return String(isoDate);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateTime(isoDateTime) {
  if (!isoDateTime) return '—';
  const dt = new Date(isoDateTime);
  if (Number.isNaN(dt.getTime())) return String(isoDateTime);
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Generates an inline SVG data-URI book cover when no external image is supplied
 * or when an external cover fails to load.
 */
export function generateCoverDataURI(title = 'LIBRAX', category = 'General', accent = '#d4a853') {
  const palette = {
    'Computer Science': ['#273447', '#7a9ec2'],
    'Mathematics': ['#3c2f1d', '#d4a853'],
    'Artificial Intelligence': ['#1e3832', '#52a388'],
    'Data Structures': ['#262c3a', '#a3b8d1'],
    'Physics': ['#3b2b38', '#b88ba8'],
    'Electronics': ['#1f3338', '#6da6a0'],
    'Literature': ['#422a23', '#c98a63'],
    'Management': ['#2a2c38', '#c4a46c']
  };
  const [c1, c2] = palette[category] || [accent, '#52a388'];
  const safeTitle = String(title).slice(0, 34).replace(/[<>&"']/g, '');
  const safeCat = String(category).slice(0, 24).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="400" height="240" fill="#111318" />
    <rect width="400" height="240" fill="url(#g)" opacity="0.52" />
    <circle cx="340" cy="48" r="70" fill="${c2}" opacity="0.16" />
    <circle cx="48" cy="195" r="56" fill="${c1}" opacity="0.22" />
    <rect x="24" y="24" width="352" height="192" rx="10" fill="none" stroke="rgba(243,241,236,0.22)" />
    <text x="36" y="64" font-family="Plus Jakarta Sans,Inter,sans-serif" font-size="12" font-weight="700" fill="#e7cb8f" letter-spacing="1.8">${safeCat.toUpperCase()}</text>
    <text x="36" y="114" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#f3f1ec">${safeTitle}</text>
    <text x="36" y="192" font-family="monospace" font-size="11" fill="rgba(243,241,236,0.68)">LIBRAX ACADEMIC PRESS</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
