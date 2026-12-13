import type { EventItem } from '../types';

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsDateTime(dateStr: string, timeStr: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  const [hh = '00', mm = '00', ss = '00'] = timeStr.split(':');
  return `${cleanDate}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}${ss.slice(0, 2).padStart(2, '0')}`;
}

export function buildEventIcs(event: EventItem): string {
  const dtStart = formatIcsDateTime(event.date, event.start_time);
  const dtEnd = formatIcsDateTime(event.date, event.end_time);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventHub//Event Management//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:eventhub-event-${event.id}@eventhub.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadEventIcs(event: EventItem): void {
  const content = buildEventIcs(event);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug || `event-${event.id}`}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}
