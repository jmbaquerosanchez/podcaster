/** The numbers of a date, in the order of Spain. */
const format = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

/**
 * The day of a date in ISO 8601 as `18/2/2016`. Always the one in Madrid, and not in the time zone
 * of the user: the server does not know it, and the page that it writes is the same for everyone.
 */
export function formatDate(date: string) {
  return format.format(new Date(date));
}
