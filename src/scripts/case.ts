// The small bits of behaviour every case study shares.

// Tabs: a [data-tabs] group shows the [data-panel] whose index matches the chosen
// [data-tab]. Groups can nest, so each one only touches its own tabs and panels.
for (const group of document.querySelectorAll<HTMLElement>('[data-tabs]')) {
  const own = <T extends Element>(sel: string) =>
    [...group.querySelectorAll<T>(sel)].filter((el) => el.closest('[data-tabs]') === group);
  const tabs = own<HTMLButtonElement>('[data-tab]');
  const panels = own<HTMLElement>('[data-panel]');
  const show = (i: string) => {
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.tab === i));
    for (const p of panels) p.hidden = p.dataset.panel !== i;
  };
  for (const t of tabs) t.addEventListener('click', () => show(t.dataset.tab!));
  show('0');
}

// Before/after: the slider sets how much of the "before" picture covers the "after" one.
for (const input of document.querySelectorAll<HTMLInputElement>('.compare input')) {
  const frame = input.closest<HTMLElement>('.compare')!;
  input.addEventListener('input', () => frame.style.setProperty('--x', `${input.value}%`));
}

// Light and dark: a [data-theme-switch] flips every themed picture inside its [data-themed] block.
for (const block of document.querySelectorAll<HTMLElement>('[data-themed]')) {
  const buttons = [...block.querySelectorAll<HTMLButtonElement>('[data-theme-switch] button')];
  for (const b of buttons)
    b.addEventListener('click', () => {
      for (const o of buttons) o.setAttribute('aria-checked', String(o === b));
      block.dataset.themed = b.value;
    });
}
