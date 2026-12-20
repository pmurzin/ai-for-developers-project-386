// PROTOTYPE: заглушки данных кабинета организатора. Не для продакшена.
// Три варианта страницы /organizer, переключение через ?variant=A|B|C, пустые состояния — &empty=1.

export type MeetingType = {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  createdAt: string; // ISO UTC
};

export type Booking = {
  id: string;
  meetingTypeTitle: string;
  start: string;
  end: string;
  guestName: string;
  guestEmail: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function at(dayOffset: number, time: string): string {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(today + dayOffset * DAY_MS).toISOString().slice(0, 10) + `T${time}:00.000Z`;
}

export function initialTypes(empty: boolean): MeetingType[] {
  if (empty) return [];
  return [
    {
      id: "intro",
      title: "Знакомство",
      description: "Короткий созвон: расскажите о задаче, обсудим, чем помочь",
      durationMinutes: 15,
      createdAt: "2026-12-10T09:00:00.000Z",
    },
    {
      id: "consult",
      title: "Консультация",
      description: "Разбор задачи",
      durationMinutes: 30,
      createdAt: "2026-12-12T14:30:00.000Z",
    },
    {
      id: "deep",
      title: "Глубокий разбор",
      description: "Архитектура, код-ревью и план действий",
      durationMinutes: 60,
      createdAt: "2026-12-15T11:45:00.000Z",
    },
  ];
}

export function initialBookings(empty: boolean): Booking[] {
  if (empty) return [];
  return [
    {
      id: "b1",
      meetingTypeTitle: "Консультация",
      start: at(1, "09:00"),
      end: at(1, "09:30"),
      guestName: "Иван Петров",
      guestEmail: "ivan@example.com",
    },
    {
      id: "b2",
      meetingTypeTitle: "Знакомство",
      start: at(1, "10:00"),
      end: at(1, "10:15"),
      guestName: "Мария Соколова",
      guestEmail: "maria@example.com",
    },
    {
      id: "b3",
      meetingTypeTitle: "Глубокий разбор",
      start: at(2, "13:00"),
      end: at(2, "14:00"),
      guestName: "Алексей Ким",
      guestEmail: "alex@example.com",
    },
    {
      id: "b4",
      meetingTypeTitle: "Консультация",
      start: at(3, "16:00"),
      end: at(3, "16:30"),
      guestName: "Ольга Смирнова",
      guestEmail: "olga@example.com",
    },
    {
      id: "b5",
      meetingTypeTitle: "Знакомство",
      start: at(3, "16:30"),
      end: at(3, "16:45"),
      guestName: "Пётр Васильев",
      guestEmail: "petr@example.com",
    },
  ];
}

export function formatDateTime(iso: string): string {
  const date = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
  return `${date}, ${iso.slice(11, 16)}`;
}

export function formatTimeRange(start: string, end: string): string {
  return `${start.slice(11, 16)}–${end.slice(11, 16)}`;
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function formatCreated(iso: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

const palette = ["blue", "green", "grape", "orange", "teal", "pink"];

export function typeColor(title: string): string {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}
