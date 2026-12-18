import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CircleCheck,
  Clock,
  Download,
  Globe,
  Mail,
  Video,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { Booking, EventType, Owner, Slot } from '@/api/generated'
import {
  getEventTypeOptions,
  getOwnerOptions,
  listEventTypeSlotsOptions,
} from '@/api/generated/@tanstack/react-query.gen'
import { BookingForm } from '@/components/booking-form'
import { SlotPicker } from '@/components/slot-picker'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  type CalendarEvent,
  calendarEventOf,
  calendarFile,
  calendarLink,
} from '@/lib/calendar-event'
import { formatDuration } from '@/lib/duration'
import { dayKey, formatDay, formatTimeRange, timeZoneNote } from '@/lib/owner-time'
import { isEventTypeNotFound } from '@/lib/problem'

/**
 * The guest picks a free slot of one event type, reached by its booking link,
 * and books it.
 */
export function EventTypeBookingPage() {
  const { eventTypeId = '' } = useParams()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  // Once open, the form stays even when its slot is lost, so typed values survive.
  const [formOpen, setFormOpen] = useState(false)
  const eventType = useQuery({
    ...getEventTypeOptions({ path: { id: eventTypeId } }),
    // An unknown id stays unknown: show the message at once instead of retrying.
    retry: (failures, error) => !isEventTypeNotFound(error) && failures < 3,
  })
  const owner = useQuery(getOwnerOptions())

  function selectSlot(slot: Slot) {
    setSelectedSlot(slot)
    setFormOpen(true)
  }

  // Choosing another time after a booking starts from a clean calendar.
  function confirmBooking(booked: Booking) {
    setBooking(booked)
    setSelectedSlot(null)
    setFormOpen(false)
  }

  if (eventType.isError) {
    return isEventTypeNotFound(eventType.error) ? <UnknownEventType /> : <LoadFailed />
  }
  if (eventType.isPending) {
    return <p className="text-muted-foreground">Загружаем тип встречи…</p>
  }
  if (booking && owner.data) {
    return (
      <BookingConfirmation
        booking={booking}
        owner={owner.data}
        onBookAnother={() => setBooking(null)}
      />
    )
  }

  // On wide screens the form sits under the event type, next to the calendar,
  // so the guest picks a time and types their details without scrolling.
  // On narrow screens it follows the calendar, where the guest picked the time.
  return (
    <section className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="self-start text-muted-foreground">
        <Link to="/book">
          <ArrowLeft aria-hidden />
          Все типы встреч
        </Link>
      </Button>
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <EventTypeSummary eventType={eventType.data} owner={owner.data} />
        <Card className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <CardHeader>
            <CardTitle>
              <h2>Выберите день и время</h2>
            </CardTitle>
            {owner.data && (
              <CardDescription className="flex items-center gap-1.5">
                <Globe className="size-3.5" aria-hidden />
                {timeZoneNote(owner.data.timeZone)}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {owner.isError ? (
              <LoadFailed />
            ) : (
              <SlotsSection
                eventTypeId={eventTypeId}
                owner={owner.data}
                selectedSlot={selectedSlot}
                onSelectSlot={selectSlot}
              />
            )}
          </CardContent>
        </Card>
        {formOpen && owner.data && (
          <Card className="lg:sticky lg:top-6 lg:col-start-1 lg:row-start-2">
            <CardContent>
              <BookingForm
                eventTypeId={eventTypeId}
                slot={selectedSlot}
                timeZone={owner.data.timeZone}
                onBooked={confirmBooking}
                onSlotGone={() => setSelectedSlot(null)}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  )
}

function EventTypeSummary({ eventType, owner }: { eventType: EventType; owner?: Owner }) {
  return (
    <Card className="lg:col-start-1 lg:row-start-1">
      <CardHeader className="gap-2">
        {owner && <p className="text-sm text-muted-foreground">{owner.name}</p>}
        <h1 className="text-2xl font-semibold tracking-tight">{eventType.title}</h1>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Badge variant="secondary" className="gap-1">
          <Clock aria-hidden />
          {formatDuration(eventType.durationMinutes)}
        </Badge>
        <p className="text-sm whitespace-pre-line text-muted-foreground">{eventType.description}</p>
      </CardContent>
    </Card>
  )
}

type SlotsSectionProps = {
  eventTypeId: string
  owner?: Owner
  selectedSlot: Slot | null
  onSelectSlot: (slot: Slot) => void
}

function SlotsSection({ eventTypeId, owner, selectedSlot, onSelectSlot }: SlotsSectionProps) {
  const slots = useQuery(listEventTypeSlotsOptions({ path: { id: eventTypeId } }))

  if (slots.isError) {
    return <LoadFailed />
  }
  if (slots.isPending || !owner) {
    return <p className="text-muted-foreground">Загружаем свободное время…</p>
  }
  return (
    <SlotPicker
      slots={slots.data}
      timeZone={owner.timeZone}
      workingDays={owner.workingDays}
      selectedSlot={selectedSlot}
      onSelectSlot={onSelectSlot}
    />
  )
}

type BookingConfirmationProps = {
  booking: Booking
  /** The owner: the date and time render in their time zone, their name titles the calendar event. */
  owner: Owner
  onBookAnother: () => void
}

function BookingConfirmation({ booking, owner, onBookAnother }: BookingConfirmationProps) {
  const { timeZone } = owner
  const day = dayKey(booking.startAt, timeZone)
  const event = calendarEventOf(booking, owner.name)
  return (
    <section className="flex justify-center">
      <Card className="w-full max-w-lg">
        <CardHeader className="items-center gap-3 text-center">
          <CircleCheck className="mx-auto size-12 text-primary" aria-hidden />
          <h1 className="text-2xl font-semibold tracking-tight">Вы записаны</h1>
          <CardDescription>Время забронировано, владелец календаря ждёт звонка.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul aria-label="Бронирование" className="flex flex-col divide-y rounded-lg border">
            <ConfirmationRow icon={<Video aria-hidden />} label="Тип встречи">
              <span>{booking.eventTypeTitle}</span>
            </ConfirmationRow>
            <ConfirmationRow icon={<CalendarDays aria-hidden />} label="Дата">
              <span className="first-letter:uppercase">{formatDay(day, 'long')}</span>
            </ConfirmationRow>
            <ConfirmationRow icon={<Clock aria-hidden />} label="Время">
              <span className="tabular-nums">
                {formatTimeRange(booking.startAt, booking.endAt, timeZone)}
              </span>
              <span className="text-xs text-muted-foreground">
                {timeZoneNote(timeZone, new Date(booking.startAt))}
              </span>
            </ConfirmationRow>
            <ConfirmationRow icon={<Mail aria-hidden />} label="Email">
              <span className="break-all">{booking.guestEmail}</span>
            </ConfirmationRow>
          </ul>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
          <Button asChild>
            <a href={calendarLink(event)} target="_blank" rel="noopener noreferrer">
              <CalendarPlus aria-hidden />
              Добавить в Google Календарь
            </a>
          </Button>
          <Button type="button" variant="outline" onClick={() => downloadCalendarFile(event)}>
            <Download aria-hidden />
            Скачать .ics
          </Button>
          <Button type="button" variant="outline" onClick={onBookAnother}>
            Выбрать другое время
          </Button>
          <Button asChild variant="ghost">
            <Link to="/book">Все типы встреч</Link>
          </Button>
        </CardFooter>
      </Card>
    </section>
  )
}

/** Hands the event to the browser as a downloaded file. */
function downloadCalendarFile(event: CalendarEvent) {
  const url = URL.createObjectURL(
    new Blob([calendarFile(event)], { type: 'text/calendar;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'booking.ics'
  link.click()
  // WebKit can abort the download when the URL is revoked right after click().
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

type ConfirmationRowProps = {
  icon: ReactNode
  label: string
  children: ReactNode
}

function ConfirmationRow({ icon, label, children }: ConfirmationRowProps) {
  return (
    <li className="flex items-start gap-3 px-4 py-3 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
      {icon}
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="flex flex-col font-medium">{children}</span>
      </div>
    </li>
  )
}

function UnknownEventType() {
  return (
    <section className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">Такого типа встречи нет</h1>
      <p className="text-muted-foreground">
        Возможно, ссылка устарела или в ней опечатка. Выберите тип встречи из списка.
      </p>
      <Button asChild variant="outline">
        <Link to="/book">К списку типов встреч</Link>
      </Button>
    </section>
  )
}

function LoadFailed() {
  return (
    <p role="alert" className="text-destructive">
      Не удалось загрузить данные. Обновите страницу или попробуйте позже.
    </p>
  )
}
