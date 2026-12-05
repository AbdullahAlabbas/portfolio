// Opening the site, the page waits behind a light curtain while the heavy parts
// get ready (the badge's physics, the shelf's cloth), so the page arrives
// whole instead of piece by piece. A bar under the name fills as each is
// ready; then the curtain lifts off the hero. It's short either way: never
// less than MIN, never more than MOST, ready or not.

const MIN = 1200;
const MOST = 2200;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
// resolves once `el` has `name` in its classes
const classed = (el: Element | null, name: string) =>
  new Promise<void>((resolve) => {
    if (!el || el.classList.contains(name)) return resolve();
    const watch = new MutationObserver(() => el.classList.contains(name) && (watch.disconnect(), resolve()));
    watch.observe(el, { attributes: true, attributeFilter: ['class'] });
  });

export async function liftIntro() {
  const intro = document.getElementById('intro');
  if (!intro) return; // coming back from inside the site (the page's inline script took it out)
  const bar = intro.querySelector<HTMLElement>('i')!;
  const start = performance.now();
  const ready = [document.fonts.ready, classed(document.getElementById('badge'), 'ready'), classed(document.querySelector('.shelf'), 'cloth-ready')];
  // the bar fills over the wait: never ahead of what's ready, never quicker than MIN
  let done = 0, shown = 0, raf = 0;
  ready.forEach((p) => p.then(() => done++));
  const fill = (now: number) => {
    const goal = Math.min(done / ready.length, (now - start) / MIN, 1);
    shown += (goal - shown) * 0.2;
    bar.style.transform = `scaleX(${shown})`;
    raf = requestAnimationFrame(fill);
  };
  raf = requestAnimationFrame(fill);

  await Promise.race([Promise.all(ready), wait(MOST)]);
  await wait(Math.max(0, MIN - (performance.now() - start)));
  done = ready.length;
  await wait(150); // let the bar finish
  cancelAnimationFrame(raf);
  bar.style.transform = 'scaleX(1)';
  intro.classList.add('lifting');
  document.documentElement.classList.remove('is-intro');
  intro.addEventListener('transitionend', () => intro.remove(), { once: true });
  setTimeout(() => intro.remove(), 1500); // in case the transition never runs
}
