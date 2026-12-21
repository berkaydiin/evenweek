import { addDays } from '../engine/dates';
import { assessmentsFor } from '../engine/load';
import type { Dataset, Group } from '../engine/types';
import { TYPE_LABEL } from './format';

function escape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/** An iCalendar file with one all-day event per assessment the group sits. */
export function groupCalendar(data: Dataset, group: Group): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EvenWeek//EN', 'CALSCALE:GREGORIAN'];
  for (const a of assessmentsFor(group, data.assessments)) {
    const course = data.courses.find((c) => c.id === a.courseId)?.name ?? a.courseId;
    const start = a.date.replace(/-/g, '');
    const end = addDays(a.date, 1).replace(/-/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${a.id}-${group.id}@evenweek`,
      `DTSTAMP:${start}T000000Z`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escape(`${course}: ${a.title ?? TYPE_LABEL[a.type]}`)}`,
      `DESCRIPTION:${escape(TYPE_LABEL[a.type])}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
