export const NAGARABHAVI_PIN = '560072';

export const NAGARABHAVI_CENTER = {
  lat: 12.9581,
  lng: 77.5188,
};

// Bounding box covering Nagarabhavi 1st & 2nd Stage, Annapoorneshwari Nagar,
// Papareddipalya, Malagala, Moodala Palya, MPM/Vinayaka Layouts, and Dr. AIT / ORR (PIN 560072)
export const NAGARABHAVI_BOUNDS = {
  minLat: 12.942,
  maxLat: 12.982,
  minLng: 77.495,
  maxLng: 77.535,
};

export function isWithinNagarabhavi(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return false;
  return (
    nLat >= NAGARABHAVI_BOUNDS.minLat &&
    nLat <= NAGARABHAVI_BOUNDS.maxLat &&
    nLng >= NAGARABHAVI_BOUNDS.minLng &&
    nLng <= NAGARABHAVI_BOUNDS.maxLng
  );
}

export const NAGARABHAVI_LOCALITIES = [
  'Nagarabhavi 2nd Stage (BDA Complex)',
  'Nagarabhavi Circle (ORR)',
  'Malagala Main Road',
  'Annapoorneshwari Nagar',
  'Papareddipalya',
  'Moodala Palya',
  'Canara Bank Colony',
  'Vinayaka Layout',
  'MPM Layout',
  'Dr. AIT / Jnana Bharathi Road',
  'Bhairaveshwara Nagar / Zen Park',
  'Nagarabhavi 1st Stage',
];

export const STATUSES = [
  'Awaiting Review',
  'Assigned',
  'In Progress',
  'Ready for Verification',
  'Resolved',
  'Reopened',
];

export const STATUS_META = {
  'Awaiting Review': {
    key: 'awaiting',
    color: '#F59E0B',
    bg: 'var(--status-awaiting-bg)',
    text: 'var(--status-awaiting-text)',
    border: 'var(--status-awaiting-border)',
  },
  Assigned: {
    key: 'assigned',
    color: '#4F46E5',
    bg: 'var(--status-assigned-bg)',
    text: 'var(--status-assigned-text)',
    border: 'var(--status-assigned-border)',
  },
  'In Progress': {
    key: 'progress',
    color: '#0284C7',
    bg: 'var(--status-progress-bg)',
    text: 'var(--status-progress-text)',
    border: 'var(--status-progress-border)',
  },
  'Ready for Verification': {
    key: 'verify',
    color: '#9333EA',
    bg: 'var(--status-verify-bg)',
    text: 'var(--status-verify-text)',
    border: 'var(--status-verify-border)',
  },
  Resolved: {
    key: 'resolved',
    color: '#16A34A',
    bg: 'var(--status-resolved-bg)',
    text: 'var(--status-resolved-text)',
    border: 'var(--status-resolved-border)',
  },
  Reopened: {
    key: 'reopened',
    color: '#DC2626',
    bg: 'var(--status-reopened-bg)',
    text: 'var(--status-reopened-text)',
    border: 'var(--status-reopened-border)',
  },
};

export const CATEGORIES = [
  { id: 'pothole', label: 'Pothole', shortLabel: 'Pothole' },
  { id: 'streetlight', label: 'Streetlight', shortLabel: 'Streetlight' },
  { id: 'footpath', label: 'Footpath', shortLabel: 'Footpath' },
  { id: 'water_leak', label: 'Water Leak', shortLabel: 'Water Leak' },
];

export const CATEGORY_LABELS = {
  pothole: 'Pothole',
  streetlight: 'Streetlight',
  footpath: 'Footpath',
  water_leak: 'Water Leak',
};

export const ROLES = [
  { id: 'citizen', label: 'Citizen', defaultPath: '/my-reports' },
  { id: 'admin', label: 'Admin', defaultPath: '/admin/queue' },
  { id: 'worker', label: 'Worker', defaultPath: '/worker/tasks' },
  { id: 'reviewer', label: 'Reviewer', defaultPath: '/verify' },
];

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}
