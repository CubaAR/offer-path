export const WORK_MODE_OPTIONS = [
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'On-site', label: 'On-site' },
];

export const EXP_OPTIONS = [
  { value: '0-2', label: '0–2 Yrs' },
  { value: '2-5', label: '2–5 Yrs' },
  { value: '5+', label: '5+ Yrs' },
];

export const LOCATION_OPTIONS = ['Chennai', 'Bengaluru', 'Hyderabad', 'Pune', 'Remote'].map(
  (loc) => ({ value: loc, label: loc }),
);

export const SALARY_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '6', label: '₹6+ LPA' },
  { value: '12', label: '₹12+ LPA' },
  { value: '20', label: '₹20+ LPA' },
];
