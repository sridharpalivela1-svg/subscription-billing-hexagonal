/**
 * Output port abstracting clock access and calendar arithmetic for deterministic testing.
 */
export interface ITimeProvider {
  now(): Date;
  addYears(date: Date, years: number): Date;
}
