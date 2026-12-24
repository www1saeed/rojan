/** The date does not exist in its calendar, e.g. 30 Esfand of a common year. */
export class InvalidDateError extends Error {
  override name = 'InvalidDateError';
}

/** The date lies outside the span for which the calculations are verified. */
export class UnsupportedDateError extends Error {
  override name = 'UnsupportedDateError';
}

/** Calendar data passed to the engine is contradictory. */
export class CalendarDataError extends Error {
  override name = 'CalendarDataError';
}
