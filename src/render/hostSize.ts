/** A zero-width host (page hidden, laid out later, background tab) must never be drawn into: a canvas of width 0 makes every
 *  2D drawImage of it throw InvalidStateError. Pure, so it is tested without a browser (test/hostSize.test.ts). */
export const hostHasWidth = (clientWidth: number): boolean => clientWidth > 0;
/** A canvas that drawImage can read (both sides at least 1 px). */
export const canCopy = (c: { width: number; height: number }): boolean => c.width > 0 && c.height > 0;
/** How many failed frames in a row are retried at once; after that the loop rests until something changes. */
export const MAX_FRAME_FAILS = 3;
export const retryFrame = (failsInARow: number): boolean => failsInARow < MAX_FRAME_FAILS;
