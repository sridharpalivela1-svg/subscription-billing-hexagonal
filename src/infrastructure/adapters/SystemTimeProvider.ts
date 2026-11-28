import { ITimeProvider } from '../../domain/ports/ITimeProvider';

/**
 * Concrete time provider backed by the native JavaScript system clock.
 */
export class SystemTimeProvider implements ITimeProvider {
  public now(): Date {
    return new Date();
  }

  public addYears(date: Date, years: number): Date {
    const nextDate = new Date(date.getTime());
    nextDate.setUTCFullYear(nextDate.getUTCFullYear() + years);
    return nextDate;
  }
}
