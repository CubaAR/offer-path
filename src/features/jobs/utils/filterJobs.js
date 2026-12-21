import { computeMatchScore } from '../../../utils/scoreMatch';

export function getJobWorkMode(job) {
  if (job?.workMode) return job.workMode;
  return job?.remote === true ? 'Remote' : 'On-site';
}

function normalizeCriteria(criteriaOrQuery, location, jobType, tag) {
  if (typeof criteriaOrQuery === 'object' && criteriaOrQuery !== null) {
    return {
      query: criteriaOrQuery.query ?? '',
      location: criteriaOrQuery.location ?? '',
      jobType: criteriaOrQuery.jobType ?? '',
      tag: criteriaOrQuery.tag ?? '',
      workModes: criteriaOrQuery.workModes ?? [],
      experienceLevels: criteriaOrQuery.experienceLevels ?? [],
      minSalary: Number(criteriaOrQuery.minSalary) || 0,
    };
  }
  return {
    query: criteriaOrQuery ?? '',
    location: location ?? '',
    jobType: jobType ?? '',
    tag: tag ?? '',
    workModes: [],
    experienceLevels: [],
    minSalary: 0,
  };
}

function matchesLocationList(job, rawLocation) {
  const tokens = rawLocation
    .split(',')
    .map((item) => item.trim().toLocaleLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;
  const jobLocation = job.location.toLocaleLowerCase();
  return tokens.some(
    (token) => jobLocation.includes(token) || (token === 'remote' && job.remote === true),
  );
}

export function filterJobs(jobs, criteriaOrQuery = '', location = '', jobType = '', tag = '') {
  const criteria = normalizeCriteria(criteriaOrQuery, location, jobType, tag);
  const normalizedQuery = criteria.query.trim().toLocaleLowerCase();
  const normalizedJobType = criteria.jobType.trim().toLocaleLowerCase();
  const normalizedTag = criteria.tag.trim().toLocaleLowerCase();

  return jobs.filter((job) => {
    const matchesQuery =
      !normalizedQuery ||
      [job.title, job.company, job.description, job.location, ...job.tags, ...job.jobTypes]
        .join(' ')
        .toLocaleLowerCase()
        .includes(normalizedQuery);
    const matchesLocation = matchesLocationList(job, criteria.location);
    const matchesType =
      !normalizedJobType ||
      job.jobTypes.some((type) => type.toLocaleLowerCase() === normalizedJobType);
    const matchesTag =
      !normalizedTag || job.tags.some((item) => item.toLocaleLowerCase() === normalizedTag);
    const matchesWorkMode =
      criteria.workModes.length === 0 || criteria.workModes.includes(getJobWorkMode(job));
    const matchesExperience =
      criteria.experienceLevels.length === 0 ||
      criteria.experienceLevels.includes(job.experienceLevel);
    const matchesSalary =
      !criteria.minSalary || (job.salaryMinLpa ?? 0) >= criteria.minSalary;

    return (
      matchesQuery &&
      matchesLocation &&
      matchesType &&
      matchesTag &&
      matchesWorkMode &&
      matchesExperience &&
      matchesSalary
    );
  });
}

export function computeFacetCounts(jobs, criteria) {
  const byMode = filterJobs(jobs, { ...criteria, workModes: [] });
  const byExp = filterJobs(jobs, { ...criteria, experienceLevels: [] });
  const bySalary = filterJobs(jobs, { ...criteria, minSalary: 0 });
  const byLocation = filterJobs(jobs, { ...criteria, location: '' });

  return {
    workMode: {
      Remote: byMode.filter((job) => getJobWorkMode(job) === 'Remote').length,
      Hybrid: byMode.filter((job) => getJobWorkMode(job) === 'Hybrid').length,
      'On-site': byMode.filter((job) => getJobWorkMode(job) === 'On-site').length,
    },
    experience: {
      '0-2': byExp.filter((job) => job.experienceLevel === '0-2').length,
      '2-5': byExp.filter((job) => job.experienceLevel === '2-5').length,
      '5+': byExp.filter((job) => job.experienceLevel === '5+').length,
    },
    salary: {
      6: bySalary.filter((job) => (job.salaryMinLpa ?? 0) >= 6).length,
      12: bySalary.filter((job) => (job.salaryMinLpa ?? 0) >= 12).length,
      20: bySalary.filter((job) => (job.salaryMinLpa ?? 0) >= 20).length,
    },
    location: {
      Chennai: byLocation.filter((job) => matchesLocationList(job, 'Chennai')).length,
      Bengaluru: byLocation.filter((job) => matchesLocationList(job, 'Bengaluru')).length,
      Hyderabad: byLocation.filter((job) => matchesLocationList(job, 'Hyderabad')).length,
      Pune: byLocation.filter((job) => matchesLocationList(job, 'Pune')).length,
      Remote: byLocation.filter((job) => matchesLocationList(job, 'Remote')).length,
    },
  };
}

function compareDatesDesc(first, second) {
  const firstDate = first.createdAt ? Date.parse(first.createdAt) : null;
  const secondDate = second.createdAt ? Date.parse(second.createdAt) : null;
  if (firstDate === null) return secondDate === null ? 0 : 1;
  if (secondDate === null) return -1;
  return secondDate - firstDate;
}

export function sortJobs(jobs, sort, targetSkills = [], query = '') {
  const normalizedQuery = query.trim().toLocaleLowerCase();

  return [...jobs].sort((first, second) => {
    if (sort === 'title') return first.title.localeCompare(second.title);
    if (sort === 'oldest') return -compareDatesDesc(first, second);
    if (sort === 'salary') {
      const firstSal = first.salaryMaxLpa ?? first.salaryMinLpa ?? 0;
      const secondSal = second.salaryMaxLpa ?? second.salaryMinLpa ?? 0;
      if (secondSal !== firstSal) return secondSal - firstSal;
      return compareDatesDesc(first, second);
    }
    if (sort === 'relevant') {
      const firstTitleBoost = normalizedQuery && first.title.toLocaleLowerCase().includes(normalizedQuery) ? 30 : 0;
      const secondTitleBoost = normalizedQuery && second.title.toLocaleLowerCase().includes(normalizedQuery) ? 30 : 0;
      const firstScore = computeMatchScore(first, targetSkills) + firstTitleBoost;
      const secondScore = computeMatchScore(second, targetSkills) + secondTitleBoost;
      if (secondScore !== firstScore) return secondScore - firstScore;
    }
    return compareDatesDesc(first, second);
  });
}

export function paginateJobs(items, page, pageSize) {
  const pageCount = Math.ceil(items.length / pageSize);
  const currentPage = Math.min(Math.max(1, page), Math.max(1, pageCount));
  const startIndex = (currentPage - 1) * pageSize;

  return {
    items: items.slice(startIndex, startIndex + pageSize),
    page: currentPage,
    pageCount,
    startIndex,
    endIndex: Math.min(startIndex + pageSize, items.length),
  };
}

export function getPaginationItems(currentPage, pageCount) {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  if (currentPage <= 2) {
    return [1, 2, 3, '...', pageCount];
  }
  if (currentPage === 3) {
    return [1, 2, 3, 4, '...', pageCount];
  }
  if (currentPage >= pageCount - 1) {
    return [1, '...', pageCount - 2, pageCount - 1, pageCount];
  }
  if (currentPage === pageCount - 2) {
    return [1, '...', pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  }
  return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', pageCount];
}
