// R208 BH-S2 (lane B): the two slice-2 startle clips of the surface crawlers, played by the shared clip player (clip.ts). The crawler sim feeds a proxy body (x along its heading, so a
// negative `fwd` is backwards) and reads the channels back: pitch = nose-up tilt about the body's side axis, dip = lift off the surface (body lengths), curl = Amano abdomen curl /
// nerite retraction (0 out .. 1 fully in). Both run only when the mind startles the animal (crawlSim react()).
import type { Clip } from './clip';

/** Amano: the escape. The abdomen curls hard and the tail fan snaps, which throws the shrimp backward and up off its footing (about 4 body lengths), nose rising; then it settles and grabs a surface.
 *  Never used for normal moves. The abdomen curl rides on `curl` (the 3D body has no jointed abdomen yet, so the whole body pitches instead). */
export const TAIL_FLIP: Clip = {
  dur: 0.6, fwd: -4, fwdU: [0.12, 0.5],
  pitch: [[0, 0], [0.1, -18], [0.2, 28], [0.5, 38], [0.8, 10], [1, 0]],
  curl: [[0, 0], [0.08, 1], [0.45, 1], [0.75, 0.2], [1, 0]],
  dip: [[0, 0], [0.15, 0.18], [0.45, 0.3], [0.8, 0.05], [1, 0]],
};
/** Nerite: pulling in. Foot, head and tentacles draw into the shell and the shell is pressed down on the surface; the sim then holds the closed pose for the freeze time (an animal that is closed stays closed). */
export const SHELL_PULL: Clip = {
  dur: 0.9, fwd: 0, fwdU: [0, 0],
  curl: [[0, 0], [0.15, 0.1], [0.6, 1], [1, 1]],
};
export const CRAWL_CLIPS = { flip: TAIL_FLIP, pull: SHELL_PULL } as const;
