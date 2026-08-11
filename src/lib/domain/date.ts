import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";

const SEOUL_TIME_ZONE = "Asia/Seoul";

export function todaySeoul(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function nowSeoulIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}+09:00`;
}

export function addCalendarDays(date: string, days: number): string {
  return format(addDays(parseISO(date), days), "yyyy-MM-dd");
}

export function daysFromToday(date: string, today = todaySeoul()): number {
  return differenceInCalendarDays(parseISO(date), parseISO(today));
}

export function waitingDays(statusChangedAt: string, today = todaySeoul()): number {
  return Math.max(0, differenceInCalendarDays(parseISO(today), parseISO(statusChangedAt.slice(0, 10))));
}

export function formatKoreanDate(date?: string): string {
  if (!date) return "기한 없음";
  const [, month, day] = date.split("-").map(Number);
  const weekday = ["일", "월", "화", "수", "목", "금", "토"][
    new Date(`${date}T12:00:00+09:00`).getUTCDay()
  ];
  return `${month}월 ${day}일 (${weekday})`;
}

export function formatKoreanDateTime(value: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL_TIME_ZONE,
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  const hour = Number(get("hour"));
  const period = hour < 12 ? "오전" : "오후";
  const displayHour = hour % 12 || 12;
  return `${Number(get("month"))}월 ${Number(get("day"))}일 ${period} ${displayHour}:${get("minute")}`;
}

export function formatKoreanFullDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"][
    new Date(`${date}T12:00:00+09:00`).getUTCDay()
  ];
  return `${year}년 ${month}월 ${day}일 ${weekday}`;
}

export function resolveKoreanDueDate(text: string, today = todaySeoul()): string | undefined {
  if (/오늘/.test(text)) return today;
  if (/내일/.test(text)) return addCalendarDays(today, 1);
  if (/모레/.test(text)) return addCalendarDays(today, 2);
  if (/다음\s*주\s*월/.test(text)) {
    const current = parseISO(today).getDay();
    const untilNextMonday = ((8 - current) % 7) || 7;
    return addCalendarDays(today, untilNextMonday);
  }
  if (/금요일/.test(text)) {
    const current = parseISO(today).getDay();
    const untilFriday = (5 - current + 7) % 7;
    return addCalendarDays(today, untilFriday);
  }
  return undefined;
}
