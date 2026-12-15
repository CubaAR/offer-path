import { todayIso } from './applicationHelpers';

function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDateCompact(isoDate) {
  return String(isoDate || todayIso()).slice(0, 10).replace(/-/g, '');
}

function formatUtcStamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildInterviewIcs(application) {
  const dateCompact = formatIcsDateCompact(application.follow_up_date || todayIso());
  const summary = escapeIcsText(`Interview / Follow-up: ${application.title} (${application.company})`);
  const description = escapeIcsText(
    [
      `Role: ${application.title}`,
      `Company: ${application.company}`,
      application.notes ? `Notes: ${application.notes}` : '',
      application.applyUrl ? `Listing: ${application.applyUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  );
  const uid = `${application.id || 'offerpath'}@offerpath.app`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OfferPath//Application Pipeline//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatUtcStamp()}`,
    `DTSTART:${dateCompact}T090000Z`,
    `DTEND:${dateCompact}T093000Z`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    ...(application.location ? [`LOCATION:${escapeIcsText(application.location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function buildApplicationsJson(applications = []) {
  return JSON.stringify(applications, null, 2);
}

function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadInterviewIcs(application) {
  const slug = String(application.company || 'interview')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  triggerFileDownload(
    buildInterviewIcs(application),
    `${slug || 'interview'}-interview.ics`,
    'text/calendar;charset=utf-8',
  );
}

export function downloadApplicationsJson(applications) {
  triggerFileDownload(
    buildApplicationsJson(applications),
    `offerpath-applications-${todayIso()}.json`,
    'application/json;charset=utf-8',
  );
}
