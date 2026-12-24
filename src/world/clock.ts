// The time of day the sun shows. No React, no DOM.

/** 24-hour time for a sun position: 06:00 on the left, 12:00 at the top, 18:00 on the right.
 *  In steps of 5 minutes, so the numbers can be read while the sun moves. */
export function timeOfDay(sun: number): string {
  const minutes = Math.round(((12 + sun * 6) * 60) / 5) * 5;
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}
