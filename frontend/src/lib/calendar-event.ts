/** A calendar event: what a guest adds to their own calendar after booking. */
export type CalendarEvent = {
  title: string
  description: string
  /** Start instant, an RFC 3339 string in UTC. */
  startAt: string
  /** End instant, an RFC 3339 string in UTC. */
  endAt: string
}

type BookedCall = {
  eventTypeTitle: string
  startAt: string
  endAt: string
}

/** The calendar event of a booking: "<event type> – <owner name>". */
export function calendarEventOf(booking: BookedCall, ownerName: string): CalendarEvent {
  return {
    title: `${booking.eventTypeTitle} – ${ownerName}`,
    description: `Тип встречи: ${booking.eventTypeTitle}\nВладелец: ${ownerName}`,
    startAt: booking.startAt,
    endAt: booking.endAt,
  }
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
  return new Date(instant).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}
