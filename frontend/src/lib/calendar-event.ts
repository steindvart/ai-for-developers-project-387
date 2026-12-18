/** A calendar event: what a guest adds to their own calendar after booking. */
export type CalendarEvent = {
  /** Identifies the event inside the calendar file, so a re-import updates it. */
  id: string
  title: string
  description: string
  /** Start instant, an RFC 3339 string in UTC. */
  startAt: string
  /** End instant, an RFC 3339 string in UTC. */
  endAt: string
  /** When the booking was made, an RFC 3339 string in UTC. */
  createdAt: string
}

type BookedCall = {
  id: string
  eventTypeTitle: string
  startAt: string
  endAt: string
  createdAt: string
}

/** The calendar event of a booking: "<event type> – <owner name>". */
export function calendarEventOf(booking: BookedCall, ownerName: string): CalendarEvent {
  return {
    id: booking.id,
    title: `${booking.eventTypeTitle} – ${ownerName}`,
    description: `Тип встречи: ${booking.eventTypeTitle}\nВладелец: ${ownerName}`,
    startAt: booking.startAt,
    endAt: booking.endAt,
    createdAt: booking.createdAt,
  }
}

/** The text of an iCalendar (.ics) file with the event, without a reminder. */
export function calendarFile(event: CalendarEvent): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Запись на звонок//RU',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@calls`,
    `DTSTAMP:${basicUtc(event.createdAt)}`,
    `DTSTART:${basicUtc(event.startAt)}`,
    `DTEND:${basicUtc(event.endAt)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** Escapes a TEXT value: backslash, semicolon, comma and line breaks. */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

const maxLineOctets = 75
const encoder = new TextEncoder()

/** Folds a line to 75 octets, never inside a character; continuations start with a space. */
function fold(line: string): string {
  const parts: string[] = []
  let current = ''
  let octets = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (octets + size > maxLineOctets) {
      parts.push(current)
      current = ' '
      octets = 1
    }
    current += char
    octets += size
  }
  parts.push(current)
  return parts.join('\r\n')
}

/** A link that opens the event in Google Calendar, ready to be saved. */
export function calendarLink(event: CalendarEvent): string {
  const query = [
    ['action', 'TEMPLATE'],
    ['text', event.title],
    ['details', event.description],
    ['dates', `${basicUtc(event.startAt)}/${basicUtc(event.endAt)}`],
  ]
    .map(([name, value]) => `${name}=${encodeURIComponent(value ?? '')}`)
    .join('&')
  return `https://calendar.google.com/calendar/render?${query}`
}

/** An instant in the iCalendar basic form in UTC: 20261215T063000Z. */
function basicUtc(instant: string): string {
  return new Date(instant)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}
