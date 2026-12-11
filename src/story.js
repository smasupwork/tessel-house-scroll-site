// The storyboard. One GSAP timeline is tied to the page's scroll position (scrub), and each chapter
// tweens a few numbers in S. The scene and camera files redraw from S; they never read the scroll themselves.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { S } from './state.js';

gsap.registerPlugin(ScrollTrigger);

// Each entry is one chapter of the page: the values S should have by the end of that chapter.
// Anything not listed keeps its previous value, so each chapter only says what changes.
export const CHAPTERS = [
  { id: 'plan',    cam: { az: 0.0, pol: 0.05, rad: 250, ty: 0,  shift: 0 } },
  { id: 'rise',    cam: { az: 0.6, pol: 0.95, rad: 520, ty: 60, shift: 0.55 },  set: { wire: 1 } },
  { id: 'city',    cam: { az: 1.7, pol: 1.05, rad: 640, ty: 50, shift: -0.55 }, set: { city: 1 } },
  { id: 'frame',   cam: { az: 2.5, pol: 1.25, rad: 300, ty: 70, shift: 0.55 },  set: { frame: 1 } },
  { id: 'skin',    cam: { az: 3.4, pol: 1.38, rad: 250, ty: 95, shift: -0.5 },  set: { skin: 1 } },
  { id: 'parts',   cam: { az: 4.1, pol: 1.1,  rad: 560, ty: 100, shift: 0.55 }, set: { explode: 1 } },
  { id: 'day',     cam: { az: 5.0, pol: 1.2,  rad: 470, ty: 70, shift: -0.55 }, set: { explode: 0, day: 1 } },
  { id: 'dusk',    cam: { az: 5.9, pol: 1.32, rad: 400, ty: 60, shift: 0.55 },     set: { dusk: 1 } },
];

export function buildStory({ onChange, reducedMotion }) {
  Object.assign(S, CHAPTERS[0].cam);

  // the opening: the plan draws itself before anyone scrolls
  if (reducedMotion) {
    S.draw = 1;
    onChange();
  } else {
    gsap.to(S, { draw: 1, duration: 2.6, ease: 'none', delay: 0.4, onUpdate: onChange });
  }

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '#story',
      start: 'top top',
      end: 'bottom bottom',
      scrub: reducedMotion ? true : 0.9,  // 0.9 s of catch-up smooths the mouse wheel's steps
    },
    onUpdate: onChange,
  });

  // chapter i runs while section i-1 scrolls out and section i scrolls in, so the model
  // settles just as its text arrives. Each chapter gets equal scroll distance.
  CHAPTERS.forEach((ch, i) => {
    if (i === 0) return;
    const at = i - 1;
    tl.to(S, { ...ch.cam, duration: 1 }, at);
    if (ch.set) tl.to(S, { ...ch.set, duration: 0.85 }, at + 0.1);
  });

  // text cards fade in as their section arrives
  document.querySelectorAll('.chapter').forEach((el) => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 65%',
      end: 'bottom 35%',
      toggleClass: { targets: el, className: 'is-on' },
    });
  });

  return tl;
}
