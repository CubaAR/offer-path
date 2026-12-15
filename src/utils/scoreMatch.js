const DEFAULT_SKILL_ALIASES = {
  'node.js': ['node.js', 'nodejs', 'node js'],
  'tailwind css': ['tailwind css', 'tailwindcss'],
  javascript: ['javascript', 'js'],
  typescript: ['typescript', 'ts'],
  postgresql: ['postgresql', 'postgres'],
  react: ['react', 'reactjs', 'react.js'],
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeSkills(skills) {
  if (!Array.isArray(skills)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of skills) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function buildAliasMap(customAliases = {}) {
  const map = new Map();
  for (const [key, variants] of Object.entries(DEFAULT_SKILL_ALIASES)) {
    map.set(key.toLowerCase(), [...variants]);
  }
  if (customAliases && typeof customAliases === 'object') {
    for (const [rawKey, rawVal] of Object.entries(customAliases)) {
      const key = rawKey.trim().toLowerCase();
      if (!key) continue;
      const list = Array.isArray(rawVal) ? rawVal : [rawVal];
      const normalizedList = list
        .filter((item) => typeof item === 'string' && item.trim())
        .map((item) => item.trim().toLowerCase());
      const existing = map.get(key) ?? [key];
      map.set(key, [...new Set([...existing, key, ...normalizedList])]);
    }
  }
  return map;
}

function skillMatchesJob(skill, lowerTags, searchableText, aliasMap) {
  const lower = skill.toLowerCase();
  const variants = aliasMap.get(lower) ?? [lower];
  return variants.some((variant) => {
    if (lowerTags.includes(variant)) return true;
    const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(variant)}(?=$|[^a-z0-9])`, 'i');
    return pattern.test(searchableText);
  });
}

function getProfileSkills(profile) {
  if (Array.isArray(profile)) return normalizeSkills(profile);
  if (!profile || typeof profile !== 'object') return [];
  return normalizeSkills(profile.target_skills ?? profile.skills ?? []);
}

function jobHasScorableContent(job) {
  if (!job || typeof job !== 'object') return false;
  const hasTags = Array.isArray(job.tags) && job.tags.some((tag) => typeof tag === 'string' && tag.trim());
  const hasTitle = typeof job.title === 'string' && job.title.trim().length > 0;
  const hasDesc = typeof job.description === 'string' && job.description.trim().length > 0;
  return hasTags || hasTitle || hasDesc;
}

export function analyzeSkillMatch(job, userSkills = [], aliases = {}) {
  const skills = normalizeSkills(userSkills);
  if (!jobHasScorableContent(job) || skills.length === 0) {
    return { score: null, matchedSkills: [], missingSkills: skills };
  }

  const aliasMap = buildAliasMap(aliases);
  const lowerTags = Array.isArray(job.tags)
    ? job.tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim().toLowerCase())
    : [];
  const searchableText = `${job.title ?? ''} ${job.description ?? ''}`;

  const matchedSkills = [];
  const missingSkills = [];
  for (const skill of skills) {
    if (skillMatchesJob(skill, lowerTags, searchableText, aliasMap)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const score = Math.round((matchedSkills.length / skills.length) * 100);
  return { score, matchedSkills, missingSkills };
}

export function scoreMatch(profile, job, aliases = {}) {
  if (!job || typeof job !== 'object') return null;

  const skills = getProfileSkills(profile);
  let weightedSum = 0;
  let totalWeight = 0;

  if (skills.length > 0 && jobHasScorableContent(job)) {
    const { matchedSkills } = analyzeSkillMatch(job, skills, aliases);
    const skillRatio = matchedSkills.length / skills.length;
    weightedSum += skillRatio * 0.7;
    totalWeight += 0.7;
  }

  const prefWorkMode =
    typeof profile?.workMode === 'string'
      ? profile.workMode.trim().toLowerCase()
      : typeof profile?.preferredWorkMode === 'string'
        ? profile.preferredWorkMode.trim().toLowerCase()
        : '';
  const jobWorkMode =
    typeof job.workMode === 'string'
      ? job.workMode.trim().toLowerCase()
      : typeof job.remote === 'boolean'
        ? job.remote
          ? 'remote'
          : 'on-site'
        : '';
  if (prefWorkMode && jobWorkMode) {
    weightedSum += (prefWorkMode === jobWorkMode ? 1 : 0) * 0.15;
    totalWeight += 0.15;
  }

  const prefExp = typeof profile?.experienceLevel === 'string' ? profile.experienceLevel.trim() : '';
  const jobExp = typeof job.experienceLevel === 'string' ? job.experienceLevel.trim() : '';
  if (prefExp && jobExp) {
    weightedSum += (prefExp === jobExp ? 1 : 0) * 0.15;
    totalWeight += 0.15;
  }

  if (totalWeight === 0) return null;
  return Math.round((weightedSum / totalWeight) * 100);
}

export function computeMatchScore(job, userSkills = [], aliases = {}) {
  return scoreMatch({ target_skills: userSkills }, job, aliases) ?? 0;
}

export function getMatchBadgeMeta(score) {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return null;
  }
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  if (safeScore >= 80) {
    return {
      tier: 'high',
      score: safeScore,
      label: `${safeScore}% match`,
      className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    };
  }
  if (safeScore >= 50) {
    return {
      tier: 'medium',
      score: safeScore,
      label: `${safeScore}% match`,
      className: 'border-amber-200 bg-amber-50 text-amber-700',
    };
  }
  return {
    tier: 'low',
    score: safeScore,
    label: `${safeScore}% match`,
    className: 'border-slate-200 bg-slate-100 text-slate-600',
  };
}
