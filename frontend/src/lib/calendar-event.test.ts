import { expect, test } from 'vitest'
import { type CalendarEvent, calendarFile } from './calendar-event'

const event: CalendarEvent = {
  id: 'b1',
  title: 'Знакомство – Иван Калашников',
  description: 'Тип встречи: Знакомство\nВладелец: Иван Калашников',
  startAt: '2026-12-15T06:30:00Z',
  endAt: '2026-12-15T07:00:00Z',
  createdAt: '2026-12-14T09:05:00Z',
}

function unfold(file: string) {
  return file.replace(/\r\n[ \t]/g, '')
}

test('the file is a calendar with one event in UTC, with CRLF line endings', () => {
  const file = calendarFile(event)

  expect(file.endsWith('\r\n')).toBe(true)
  expect(file.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  const lines = unfold(file).split('\r\n')
  expect(lines).toContain('BEGIN:VCALENDAR')
  expect(lines).toContain('VERSION:2.0')
  expect(lines).toContain('BEGIN:VEVENT')
  expect(lines).toContain('UID:b1@calls')
  expect(lines).toContain('DTSTAMP:20261214T090500Z')
  expect(lines).toContain('DTSTART:20261215T063000Z')
  expect(lines).toContain('DTEND:20261215T070000Z')
  expect(lines).toContain('SUMMARY:Знакомство – Иван Калашников')
  expect(lines).toContain('DESCRIPTION:Тип встречи: Знакомство\\nВладелец: Иван Калашников')
  expect(lines).toContain('END:VEVENT')
  expect(lines).toContain('END:VCALENDAR')
})

test('the event has no reminder', () => {
  expect(calendarFile(event)).not.toContain('VALARM')
})

test('commas, semicolons, backslashes and line breaks are escaped', () => {
  const file = calendarFile({ ...event, title: 'A, B; C\\D', description: 'one\r\ntwo\nthree' })

  const lines = unfold(file).split('\r\n')
  expect(lines).toContain('SUMMARY:A\\, B\\; C\\\\D')
  expect(lines).toContain('DESCRIPTION:one\\ntwo\\nthree')
})

test('long lines are folded and stay equal once unfolded', () => {
  const title = `${'Длинное название '.repeat(12)}конец`
  const file = calendarFile({ ...event, title })

  const raw = file.split('\r\n')
  expect(raw.every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true)
  expect(unfold(file).split('\r\n')).toContain(`SUMMARY:${title}`)
})
