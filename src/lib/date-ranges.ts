const TIME_ZONE = "Asia/Kolkata";

export type AnalyticsPeriod =
  | "daily"
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly";

export interface DateRange {
  start: Date;
  end: Date;
}

function getZonedDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, Number(part.value)]),
  );

  return {
    year: values.year,
    month: values.month,
    day: values.day,
  };
}

function localMidnightToUtc(year: number, month: number, day: number): Date {
  const utcGuess = Date.UTC(year, month - 1, day);

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date(utcGuess));

  const values = Object.fromEntries(
    parts.map((part) => [part.type, Number(part.value)]),
  );

  const representedUtc = Date.UTC(
    values.year,
    values.month - 1,
    values.day,
    values.hour,
    values.minute,
    values.second,
  );

  return new Date(utcGuess - (representedUtc - utcGuess));
}

function shiftCalendarDate(
  year: number,
  month: number,
  day: number,
  amount: number,
) {
  const shifted = new Date(Date.UTC(year, month - 1, day + amount));

  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function getRevenueDateRanges(now = new Date()) {
  const { year, month, day } = getZonedDateParts(now);

  const todayStart = localMidnightToUtc(year, month, day);

  const yesterday = shiftCalendarDate(year, month, day, -1);

  const yesterdayStart = localMidnightToUtc(
    yesterday.year,
    yesterday.month,
    yesterday.day,
  );

  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  const daysSinceMonday = (dayOfWeek + 6) % 7;

  const weekStartDate = shiftCalendarDate(year, month, day, -daysSinceMonday);

  const thisWeekStart = localMidnightToUtc(
    weekStartDate.year,
    weekStartDate.month,
    weekStartDate.day,
  );

  const lastWeekDate = shiftCalendarDate(
    weekStartDate.year,
    weekStartDate.month,
    weekStartDate.day,
    -7,
  );

  const lastWeekStart = localMidnightToUtc(
    lastWeekDate.year,
    lastWeekDate.month,
    lastWeekDate.day,
  );

  return {
    today: {
      start: todayStart,
      end: now,
    },
    yesterday: {
      start: yesterdayStart,
      end: todayStart,
    },
    thisWeek: {
      start: thisWeekStart,
      end: now,
    },
    lastWeek: {
      start: lastWeekStart,
      end: thisWeekStart,
    },
  };
}

export function getAnalyticsDateRange(
  period: AnalyticsPeriod,
  now = new Date(),
): DateRange {
  const { year, month, day } = getZonedDateParts(now);
  const revenueRanges = getRevenueDateRanges(now);

  if (period === "daily") {
    return revenueRanges.today;
  }

  if (period === "weekly") {
    return revenueRanges.thisWeek;
  }

  if (period === "monthly") {
    return {
      start: localMidnightToUtc(year, month, 1),
      end: now,
    };
  }

  if (period === "quarterly") {
    const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1;

    return {
      start: localMidnightToUtc(year, quarterStartMonth, 1),
      end: now,
    };
  }

  return {
    start: localMidnightToUtc(year, 1, 1),
    end: now,
  };
}
