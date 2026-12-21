export function displayDate(value) {
  if (!value) return 'Date not listed';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date not listed';
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date);
}

const REFERENCE_NOW = Date.parse('2026-12-09T10:00:00.000Z');

export function formatRelativePosted(value) {
  if (!value) return 'Date not listed';
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return 'Date not listed';
  const anchor = Math.max(Date.now(), REFERENCE_NOW);
  const diffDays = Math.floor((anchor - timestamp) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  if (diffDays < 30) return `${diffDays}d ago`;
  return displayDate(value);
}

export function getCompanyInitials(company = '') {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CO';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function uniqueLabels(labels) {
  return labels.filter(
    (label, index, all) =>
      all.findIndex((candidate) => candidate.toLowerCase() === label.toLowerCase()) === index,
  );
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isJob(value) {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'company' in value &&
    typeof value.company === 'string' &&
    'description' in value &&
    typeof value.description === 'string' &&
    'location' in value &&
    typeof value.location === 'string' &&
    'remote' in value &&
    (typeof value.remote === 'boolean' || value.remote === null) &&
    'tags' in value &&
    isStringArray(value.tags) &&
    'jobTypes' in value &&
    isStringArray(value.jobTypes) &&
    'createdAt' in value &&
    (typeof value.createdAt === 'string' || value.createdAt === null) &&
    'applyUrl' in value &&
    (value.applyUrl === null ||
      (typeof value.applyUrl === 'string' && /^https?:\/\//i.test(value.applyUrl)))
  );
}
