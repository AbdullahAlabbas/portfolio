// The home page is a stack of one-screen chapters, and on a wide screen the
// wheel turns them like pages: one swipe, or one notch, is one chapter. (Left
// to itself, mandatory snapping pulls a short scroll back to where it started,
// and lets a long one's momentum fight the glide.) A chapter can claim the
// wheel first, as the shelf does to slide its strip, and hand it back at an end.
//
// A trackpad keeps sending a swipe's momentum for a second or more after the
// finger lifts, so the wheel is read in gestures: a new one starts after a
// pause, or when the events pick up again instead of dying away (a new swipe
// through the old one's momentum: a fading tail never grows). A gesture only
// acts on the chapter it started on, and only once: so the swipe that brought
// you somewhere never throws you on.

export type Gesture = { at: number; spent: boolean; push: number };
/** Returns true if the chapter used the scroll; false to move on to the next chapter. */
export type Claim = (d: number, gesture: Gesture, now: number) => boolean;

const PAUSE = 90; // ms of quiet that ends a gesture (momentum arrives every frame)
const LEAVE = 50; // px into a gesture that turns the page

const claims = new Map<Element, Claim>();
export const claimWheel = (chapter: Element, claim: Claim) => claims.set(chapter, claim);

export function mountChapters() {
  const paging = matchMedia('(min-width: 701px)'); // where the chapters snap
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [...document.querySelectorAll<HTMLElement>('.ch, .found')];
  // the footer is shorter than a screen, so it's reached when the page's end is
  const isEnd = (c: HTMLElement) => !c.classList.contains('ch');
  const resting = (c: HTMLElement) => {
    const r = c.getBoundingClientRect();
    return Math.abs(isEnd(c) ? r.bottom - innerHeight : r.top) < 4;
  };
  const current = () => chapters.find(resting) ?? null;

  let gesture: Gesture & { last: number; peak: number; low: number; rising: number; from: HTMLElement | null } = {
    at: 0, last: 0, peak: 0, low: 0, rising: 0, from: null, spent: false, push: 0,
  };
  let going: { to: HTMLElement; way: number; gesture: number; until: number } | null = null;
  const go = (to: HTMLElement | undefined, way: number, now: number) => {
    if (!to) return;
    going = { to, way, gesture: gesture.at, until: now + 1500 };
    to.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: isEnd(to) ? 'end' : 'start' });
  };

  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return; // a pinch: let the page zoom
      if (document.documentElement.classList.contains('is-intro')) return e.preventDefault(); // behind the curtain: stay on the hero
      const now = e.timeStamp;
      const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * px;
      const size = Math.abs(d), gap = now - gesture.last;
      // picking up again: once it has died down from its peak, well above the quietest it's been since, twice running
      const fading = gesture.low < gesture.peak * 0.6;
      gesture.rising = fading && size > gesture.low * 1.6 + 2 ? gesture.rising + 1 : 0;
      if (gap > PAUSE || gesture.rising >= 2) {
        gesture = { at: now, last: now, peak: size, low: size, rising: 0, from: current(), spent: false, push: 0 };
      }
      gesture.last = now;
      if (size > gesture.peak) gesture.peak = gesture.low = size; // still building: the quietest counts from here
      else gesture.low = Math.min(gesture.low, size);

      // on the way to a chapter: hold the page still until it's there, and the
      // swipe that sent it there for as long as it lasts. A new swipe back the
      // other way turns it round.
      if (going) {
        const fresh = gesture.at !== going.gesture;
        if (fresh && d && Math.sign(d) !== going.way && !resting(going.to)) {
          e.preventDefault();
          return go(chapters[chapters.indexOf(going.to) - going.way], -going.way, now);
        }
        if (!fresh || (!resting(going.to) && now < going.until)) return e.preventDefault();
        going = null;
      }
      const here = current();
      if (!here) return; // somewhere in between (a scrollbar drag, say): let the browser
      const claim = claims.get(here);
      if (!paging.matches && !claim) return;
      if (gesture.from !== here || gesture.spent || !d) return paging.matches ? e.preventDefault() : undefined;
      if (claim && claim(d, gesture, now)) return e.preventDefault();
      if (!paging.matches) return;
      e.preventDefault();

      gesture.push += size;
      if (gesture.push < LEAVE) return;
      gesture.spent = true;
      go(chapters[chapters.indexOf(here) + Math.sign(d)], Math.sign(d), now);
    },
    { passive: false },
  );
}
