/** The day of a date in ISO 8601 as `18/2/2016`, in the time zone of the user. */
export function formatDate(date: string) {
  const local = new Date(date);
  return [local.getDate(), local.getMonth() + 1, local.getFullYear()].join('/');
}
