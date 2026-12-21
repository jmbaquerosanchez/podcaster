/**
 * A duration in milliseconds as minutes and seconds, `14:00`, or with hours from the first one on,
 * `1:02:03`. Without a duration, a hyphen.
 */
export function formatDuration(milliseconds: number | undefined) {
  if (milliseconds === undefined) return '-';
  const total = Math.floor(milliseconds / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = twoDigits(total % 60);
  return hours > 0
    ? `${String(hours)}:${twoDigits(minutes)}:${seconds}`
    : `${String(minutes)}:${seconds}`;
}

function twoDigits(value: number) {
  return String(value).padStart(2, '0');
}
