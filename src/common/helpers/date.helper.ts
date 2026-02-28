
import dayjs from 'dayjs';
// FIX: Import plugins correctly
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// FIX: Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);

export class DateHelper {
  static isInQuietHours(
    currentTime: Date,
    quietStart: string,
    quietEnd: string,
    userTimezone: string = 'UTC',
  ): boolean {
    const now = dayjs(currentTime).tz(userTimezone);
    const [startHour, startMin] = quietStart.split(':').map(Number);
    const [endHour, endMin] = quietEnd.split(':').map(Number);

    const start = now.hour(startHour).minute(startMin).second(0);
    const end = now.hour(endHour).minute(endMin).second(0);

    // Handle overnight quiet hours (e.g., 22:00 - 08:00)
    if (end.isBefore(start)) {
      return now.isAfter(start) || now.isBefore(end);
    }

    return now.isAfter(start) && now.isBefore(end);
  }

  static addDays(date: Date, days: number): Date {
    return dayjs(date).add(days, 'day').toDate();
  }

  static addMonths(date: Date, months: number): Date {
    return dayjs(date).add(months, 'month').toDate();
  }

  static addYears(date: Date, years: number): Date {
    return dayjs(date).add(years, 'year').toDate();
  }

  static startOfDay(date: Date): Date {
    return dayjs(date).startOf('day').toDate();
  }

  static endOfDay(date: Date): Date {
    return dayjs(date).endOf('day').toDate();
  }

  static startOfWeek(date: Date): Date {
    return dayjs(date).startOf('week').toDate();
  }

  static endOfWeek(date: Date): Date {
    return dayjs(date).endOf('week').toDate();
  }

  static formatDate(date: Date, format: string = 'YYYY-MM-DD'): string {
    return dayjs(date).format(format);
  }

  static isToday(date: Date): boolean {
    return dayjs(date).isSame(dayjs(), 'day');
  }

  static daysDifference(date1: Date, date2: Date): number {
    return dayjs(date1).diff(dayjs(date2), 'day');
  }

  // Additional helper methods
  static isBefore(date1: Date, date2: Date): boolean {
    return dayjs(date1).isBefore(dayjs(date2));
  }

  static isAfter(date1: Date, date2: Date): boolean {
    return dayjs(date1).isAfter(dayjs(date2));
  }

  static isSameDay(date1: Date, date2: Date): boolean {
    return dayjs(date1).isSame(dayjs(date2), 'day');
  }

  static now(): Date {
    return new Date();
  }

  static startOfMonth(date: Date): Date {
    return dayjs(date).startOf('month').toDate();
  }

  static endOfMonth(date: Date): Date {
    return dayjs(date).endOf('month').toDate();
  }
}