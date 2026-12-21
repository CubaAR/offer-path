import { useSearchParams } from 'react-router-dom';

export const JOBS_PER_PAGE = 15;

export const SORT_OPTIONS = [
  { value: 'relevant', label: 'Most Relevant' },
  { value: 'newest', label: 'Newest' },
  { value: 'salary', label: 'Highest Salary' },
];

function pageValue(value) {
  const parsed = Number(value ?? 1);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

function parseListParam(value) {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function useJobsSearchParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const apiPage = pageValue(searchParams.get('apiPage'));
  const page = pageValue(searchParams.get('page'));
  const query = searchParams.get('q') ?? '';
  const location = searchParams.get('location') ?? '';
  const jobType = searchParams.get('type') ?? '';
  const tag = searchParams.get('tag') ?? '';
  const workModes = parseListParam(searchParams.get('workMode'));
  const experienceLevels = parseListParam(searchParams.get('exp'));
  const minSalary = searchParams.get('salary') ?? '';
  const rawSort = searchParams.get('sort') ?? 'relevant';
  const sort = SORT_OPTIONS.some((option) => option.value === rawSort) ? rawSort : 'relevant';

  function submitSearch(nextQuery, nextLocation) {
    const nextParams = new URLSearchParams(searchParams);
    if (nextQuery) nextParams.set('q', nextQuery);
    else nextParams.delete('q');
    if (nextLocation !== undefined) {
      if (nextLocation) nextParams.set('location', nextLocation);
      else nextParams.delete('location');
    }
    nextParams.delete('page');
    setSearchParams(nextParams);
  }

  function updateFilter(key, value) {
    const nextParams = new URLSearchParams(searchParams);
    if (value) nextParams.set(key, value);
    else nextParams.delete(key);
    nextParams.delete('page');
    setSearchParams(nextParams);
  }

  function toggleListFilter(key, value) {
    const nextParams = new URLSearchParams(searchParams);
    const current = parseListParam(nextParams.get(key));
    const exists = current.some((item) => item.toLowerCase() === value.toLowerCase());
    const next = exists
      ? current.filter((item) => item.toLowerCase() !== value.toLowerCase())
      : [...current, value];
    if (next.length > 0) nextParams.set(key, next.join(','));
    else nextParams.delete(key);
    nextParams.delete('page');
    setSearchParams(nextParams);
  }

  function clearFilters() {
    const nextParams = new URLSearchParams(searchParams);
    for (const key of ['q', 'location', 'type', 'tag', 'workMode', 'exp', 'salary', 'sort', 'page']) {
      nextParams.delete(key);
    }
    setSearchParams(nextParams);
  }

  function goToPage(nextPage) {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) nextParams.delete('page');
    else nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  }

  function goToApiPage(nextApiPage, nextUiPage = 1) {
    const nextParams = new URLSearchParams(searchParams);
    if (nextApiPage === 1) nextParams.delete('apiPage');
    else nextParams.set('apiPage', String(nextApiPage));
    if (nextUiPage === 1) nextParams.delete('page');
    else nextParams.set('page', String(nextUiPage));
    setSearchParams(nextParams);
  }

  const activeFilters = [
    query && { key: 'q', label: `Keyword: ${query}` },
    location && { key: 'location', label: `Location: ${location}` },
    ...workModes.map((mode) => ({ key: 'workMode', value: mode, label: mode })),
    ...experienceLevels.map((exp) => ({ key: 'exp', value: exp, label: `${exp} Yrs` })),
    minSalary && { key: 'salary', label: `₹${minSalary}+ LPA` },
    jobType && { key: 'type', label: `Type: ${jobType}` },
    tag && { key: 'tag', label: `Tag: ${tag}` },
    sort !== 'relevant' && {
      key: 'sort',
      label: `Sort: ${SORT_OPTIONS.find((option) => option.value === sort)?.label}`,
    },
  ].filter(Boolean);

  return {
    searchParams,
    setSearchParams,
    apiPage,
    page,
    query,
    location,
    jobType,
    tag,
    workModes,
    experienceLevels,
    minSalary,
    sort,
    activeFilters,
    submitSearch,
    updateFilter,
    toggleListFilter,
    clearFilters,
    goToPage,
    goToApiPage,
  };
}
