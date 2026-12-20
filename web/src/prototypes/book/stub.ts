// PROTOTYPE: заглушки данных и «сервер» в памяти для страницы записи. Не для продакшена.
// Три варианта страницы /book, переключение через ?variant=A|B|C.

export type MeetingType = {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
};

export type Slot = {
  start: string; // ISO UTC
  end: string;
};

export type Booking = {
  meetingTypeTitle: string;
  start: string;
  end: string;
  guestName: string;
  guestEmail: string;
};

export const meetingTypes: MeetingType[] = [
  {
    id: "intro",
    title: "Знакомство",
    description: "Короткий созвон: расскажите о задаче, обсудим, чем помочь",
    durationMinutes: 15,
  },
  {
    id: "consult",
    title: "Консультация",
    description: "Разбор задачи",
    durationMinutes: 30,
  },
  {
    id: "deep",
    title: "Глубокий разбор",
    description: "Архитектура, код-ревью и план действий",
    durationMinutes: 60,
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function bookingDays(): string[] {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: 14 }, (_, i) =>
    new Date(today + i * DAY_MS).toISOString().slice(0, 10),
  );
}

export function isWeekend(day: string): boolean {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return weekday === 0 || weekday === 6;
}

export function dayLabel(day: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export function longDayLabel(day: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export function timeLabel(iso: string): string {
  return iso.slice(11, 16);
}

// Демо конфликта: этот слот выглядит свободным, но первая попытка брони возвращает 409.
export function conflictDemoStart(): string {
  const day = bookingDays().find((d) => !isWeekend(d)) ?? bookingDays()[0];
  return `${day}T10:00:00.000Z`;
}

const taken = new Set<string>(); // start ISO слотов, занятых в ходе прототипа

function hash(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

function slotsForDay(day: string, durationMinutes: number): Slot[] {
  if (isWeekend(day)) return [];
  const dayStart = Date.parse(`${day}T00:00:00Z`);
  const slots: Slot[] = [];
  for (let minutes = 9 * 60; minutes + durationMinutes <= 17 * 60; minutes += 30) {
    slots.push({
      start: new Date(dayStart + minutes * 60_000).toISOString(),
      end: new Date(dayStart + (minutes + durationMinutes) * 60_000).toISOString(),
    });
  }
  return slots;
}

function isFree(slot: Slot, typeId: string): boolean {
  if (taken.has(slot.start)) return false;
  if (slot.start === conflictDemoStart()) return true; // «протухший» слот всегда виден до попытки
  return hash(`${typeId}|${slot.start}`) % 10 >= 3; // детерминированная занятость ~30%
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchSlots(typeId: string, day: string): Promise<Slot[]> {
  await delay(250);
  const type = meetingTypes.find((t) => t.id === typeId);
  if (!type) return [];
  return slotsForDay(day, type.durationMinutes).filter((s) => isFree(s, typeId));
}

export async function fetchAllSlots(typeId: string): Promise<Record<string, Slot[]>> {
  await delay(250);
  const type = meetingTypes.find((t) => t.id === typeId);
  const result: Record<string, Slot[]> = {};
  for (const day of bookingDays()) {
    result[day] = type
      ? slotsForDay(day, type.durationMinutes).filter((s) => isFree(s, typeId))
      : [];
  }
  return result;
}

export type BookingResult = { ok: true; booking: Booking } | { ok: false; code: "SLOT_TAKEN" };

export async function createBooking(
  typeId: string,
  slotStart: string,
  guestName: string,
  guestEmail: string,
): Promise<BookingResult> {
  await delay(400);
  const type = meetingTypes.find((t) => t.id === typeId);
  if (!type) throw new Error(`unknown type ${typeId}`);
  if (slotStart === conflictDemoStart() && !taken.has(slotStart)) {
    taken.add(slotStart); // кто-то успел раньше: слот занят, при обновлении исчезнет
    return { ok: false, code: "SLOT_TAKEN" };
  }
  if (taken.has(slotStart)) return { ok: false, code: "SLOT_TAKEN" };
  taken.add(slotStart);
  const slot = slotsForDay(slotStart.slice(0, 10), type.durationMinutes).find(
    (s) => s.start === slotStart,
  );
  return {
    ok: true,
    booking: {
      meetingTypeTitle: type.title,
      start: slotStart,
      end: slot?.end ?? slotStart,
      guestName,
      guestEmail,
    },
  };
}
