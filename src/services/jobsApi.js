const DEFAULT_JOBS_API_BASE_URL = 'https://www.arbeitnow.com/api/job-board-api';
const REQUEST_TIMEOUT_MS = 15_000;

export class JobsApiError extends Error {
  constructor(message, kind, status) {
    super(message);
    this.name = 'JobsApiError';
    this.kind = kind;
    this.status = status;
  }
}

function getJobsApiUrl(page) {
  const rawBase = import.meta.env.VITE_JOBS_API_BASE_URL ?? DEFAULT_JOBS_API_BASE_URL;
  const trimmed = rawBase.replace(/\/+$/, '');
  const separator = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${separator}page=${encodeURIComponent(String(page))}`;
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function stringList(value) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === 'string' && Boolean(item.trim()))
    : [];
}

function safeHttpUrl(value) {
  const candidate = nonEmptyString(value);
  if (!candidate) return null;

  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function normalizeDate(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (typeof value === 'string' && !value.trim()) return null;

  const numericValue =
    typeof value === 'number' || /^\d+$/.test(value) ? Number(value) : null;
  const timestamp =
    numericValue === null
      ? Date.parse(typeof value === 'string' ? value : '')
      : Math.abs(numericValue) < 1_000_000_000_000
        ? numericValue * 1000
        : numericValue;
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function plainText(value) {
  if (typeof value !== 'string') return '';

  return decodeHtmlEntities(value)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<li\b[^>]*>/gi, '- ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|ul|ol|section|blockquote)>/gi, '\n\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeJob(record) {
  const id = nonEmptyString(record.slug);
  const title = nonEmptyString(record.title);
  if (!id || !title) return null;

  return {
    id,
    title,
    company: nonEmptyString(record.company_name) ?? 'Company not listed',
    description: plainText(record.description),
    location: nonEmptyString(record.location) ?? 'Location not specified',
    remote: typeof record.remote === 'boolean' ? record.remote : null,
    tags: stringList(record.tags),
    jobTypes: stringList(record.job_types),
    createdAt: normalizeDate(record.created_at),
    applyUrl: safeHttpUrl(record.url),
  };
}

function normalizeResponse(payload) {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new JobsApiError('We could not display the job listings. Please try again.', 'invalid-response');
  }

  const metadata = payload.meta;
  const links = payload.links;
  if (
    !isRecord(metadata) ||
    !Number.isSafeInteger(metadata.current_page) ||
    metadata.current_page < 1 ||
    !isRecord(links) ||
    !(links.next === null || typeof links.next === 'string')
  ) {
    throw new JobsApiError('We could not display the job listings. Please try again.', 'invalid-response');
  }

  const records = payload.data;
  const jobs = records.flatMap((record) => {
    if (!isRecord(record)) return [];
    const job = normalizeJob(record);
    return job ? [{ ...job, apiPage: metadata.current_page }] : [];
  });

  return {
    jobs,
    currentPage: metadata.current_page,
    hasNextPage: typeof links.next === 'string' && links.next.length > 0,
    skippedRecords: records.length - jobs.length,
  };
}

export async function fetchJobs(page, signal) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new JobsApiError('The requested jobs page is invalid.', 'invalid-response');
  }

  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort(signal?.reason);

  if (signal) {
    if (signal.aborted) {
      controller.abort(signal.reason);
    } else {
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(getJobsApiUrl(page), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new JobsApiError(
          'Job listings are temporarily busy. Please wait a moment and try again.',
          'http',
          response.status,
        );
      }
      throw new JobsApiError(
        'Job listings could not be loaded. Please try again.',
        'http',
        response.status,
      );
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new JobsApiError('We could not display the job listings. Please try again.', 'invalid-response');
    }

    return normalizeResponse(payload);
  } catch (error) {
    if (error instanceof JobsApiError) throw error;
    if (timedOut || error?.name === 'TimeoutError') {
      throw new JobsApiError('Loading jobs took too long. Please try again.', 'network');
    }
    if (signal?.aborted) throw error;
    throw new JobsApiError(
      'Could not connect to load jobs. Check your connection and try again.',
      'network',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
