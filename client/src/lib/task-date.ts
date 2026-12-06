import type { CalendarView } from "@/types/calendar";

/**
 * Converts a Date into YYYY-MM-DD using local time.
 */
export function toDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/**
 * Gets the Saturday that starts the week containing the given date.
 */
export function getStartOfWeek(date: Date): Date {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);

    const daysSinceSaturday = (result.getDay() + 1) % 7;
    result.setDate(result.getDate() - daysSinceSaturday);

    return result;
}


/**
 * Returns the first day of the month.
 */
export function getStartOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

/**
 * Returns the first day of the year.
 */
export function getStartOfYear(date: Date): Date {
    return new Date(date.getFullYear(), 0, 1);
}

/**
 * Adds or subtracts days without mutating the original date.
 */
export function addDays(date: Date, amount: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}

/**
 * Adds or subtracts months without mutating the original date.
 */
export function addMonths(date: Date, amount: number): Date {
    return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

/**
 * Adds or subtracts years without mutating the original date.
 */
export function addYears(date: Date, amount: number): Date {
    return new Date(date.getFullYear() + amount, 0, 1);
}


export function getPeriodRange(
    date: Date,
    view: CalendarView
): { start: string; end: string } {
    let start: Date;
    let end: Date;

    switch (view) {
        case "daily":
            start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
            end = start;
            break;

        case "weekly":
            start = getStartOfWeek(date);
            end = addDays(start, 6);
            break;

        case "monthly":
            start = getStartOfMonth(date);
            end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
            break;

        case "yearly":
            start = getStartOfYear(date);
            end = new Date(date.getFullYear(), 11, 31);
            break;
    }

    return {
        start: toDateKey(start),
        end: toDateKey(end),
    };
}

/**
 * Returns all dates needed to display a monthly calendar.
 * The calendar starts on Saturday and ends on Friday.
 */
export function getMonthCalendarDays(date: Date): Date[] {
    const firstDay = getStartOfMonth(date);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const calendarStart = getStartOfWeek(firstDay);
    const calendarEnd = addDays(
        getStartOfWeek(lastDay),
        6
    );

    const days: Date[] = [];

    for (
        let current = new Date(calendarStart);
        current <= calendarEnd;
        current = addDays(current, 1)
    ) {
        days.push(current);
    }

    return days;
}

/**
 * Checks whether a date belongs to the selected month.
 */
export function isSameMonth(
    date: Date,
    referenceDate: Date
): boolean {
    return (
        date.getMonth() === referenceDate.getMonth() &&
        date.getFullYear() === referenceDate.getFullYear()
    );
}