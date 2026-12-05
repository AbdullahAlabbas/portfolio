// The whole PostgreSQL schema as a canvas, the way schema tools draw it: an
// overview of every table by domain, with crow's-foot lines between them. Drag
// to pan, ⌘/Ctrl + scroll or the buttons to zoom, drag a table to move it, and
// click one to open it and follow its relations.

import { schemaTables, type SchemaTable } from '../data/svf-schema';

type Mode = 'names' | 'keys' | 'all';
type Pos = { x: number; y: number };

const HEAD = 34;
const ROW = 22;
const MAX_ROWS = 7; // "all" shows this many columns until a table is opened
const PER_COLUMN = 5; // tables stacked per column inside a domain
const WIDTH: Record<Mode, number> = { names: 212, keys: 232, all: 232 };
const OPEN_W = 232;
const GAP: Record<Mode, Pos> = { names: { x: 22, y: 12 }, keys: { x: 60, y: 26 }, all: { x: 60, y: 26 } };

const COLORS: Record<string, string> = {
  Competitions: '#1f7a4a',
  'Clubs & players': '#0e88c0',
  Places: '#7c55e0',
  Content: '#d0407f',
  Appointments: '#d38a0b',
  Referees: '#d9433a',
  'People & access': '#5b6b80',
};
const DOMAINS = Object.keys(COLORS);
// wide screens: two bands of domains, so the overview is wide and short;
// phones: one domain per band in two columns, so it fits the width and pans down
const BANDS = {
  wide: [
    ['Competitions', 'Clubs & players', 'Places', 'Content'],
    ['Appointments', 'Referees', 'People & access'],
  ],
  narrow: DOMAINS.map((d) => [d]),
};

const BY_NAME = Object.fromEntries(schemaTables.map((t) => [t.name, t]));
// one = the foreign key is unique (1:1); optional = it's nullable (the parent is 0..1)
const EDGES = schemaTables.flatMap((t) =>
  t.cols
    .filter((c) => c.fk)
    .map((c) => ({ from: t.name, col: c.n, to: c.fk!, one: !!c.u, optional: c.t.endsWith('?') })),
);
// link tables that turn two one-to-many relations into a many-to-many
const JOIN_TABLES = new Set(['UserRole', 'RolePermission', 'DutyRequestMatch', 'BeachStageResultPlayer', 'Participation', 'RefereeTeamConflict']);

const keyCols = (t: SchemaTable) => t.cols.filter((c) => c.pk || c.fk);
/** Columns a table shows in a mode; an opened table always shows everything, keys first. */
function visibleCols(t: SchemaTable, mode: Mode, open: boolean) {
  const sorted = [...keyCols(t), ...t.cols.filter((c) => !c.pk && !c.fk)];
  if (open) return sorted;
  if (mode === 'names') return [];
  if (mode === 'keys') return keyCols(t);
  return sorted.slice(0, MAX_ROWS);
}
const hasMore = (t: SchemaTable, mode: Mode, open: boolean) => !open && mode === 'all' && t.cols.length > MAX_ROWS;
function tableHeight(t: SchemaTable, mode: Mode, open: boolean) {
  const rows = visibleCols(t, mode, open).length + (hasMore(t, mode, open) ? 1 : 0);
  return HEAD + (rows ? rows * ROW + 6 : 0);
}

/** Domains in bands; inside a domain, tables stack in columns. */
function layout(mode: Mode, narrow: boolean) {
  const w = WIDTH[mode], g = GAP[mode];
  const pos: Record<string, Pos> = {};
  const labels: { domain: string; x: number; y: number }[] = [];
  let bandY = 0;
  for (const band of narrow ? BANDS.narrow : BANDS.wide) {
    let x = 0, bandH = 0;
    for (const domain of band) {
      const tables = schemaTables.filter((t) => t.domain === domain);
      labels.push({ domain, x, y: bandY });
      const per = narrow ? Math.ceil(tables.length / 2) : PER_COLUMN;
      for (let c = 0; c < Math.ceil(tables.length / per); c++) {
        let y = bandY + 30;
        for (const t of tables.slice(c * per, (c + 1) * per)) {
          pos[t.name] = { x, y };
          y += tableHeight(t, mode, false) + g.y;
        }
        bandH = Math.max(bandH, y - bandY);
        x += w + g.x;
      }
      x += g.x * 1.5;
    }
    bandY += bandH + 40;
  }
  return { pos, labels };
}

/** Crow's-foot end cap. `dir` points away from the table; many = three prongs, one = two bars, zeroOne = a circle and a bar. */
function foot(x: number, y: number, dir: number, kind: 'one' | 'many' | 'zeroOne') {
  if (kind === 'many') return `<path d="M${x + dir * 12},${y} L${x},${y - 6} M${x + dir * 12},${y} L${x},${y} M${x + dir * 12},${y} L${x},${y + 6}"/>`;
  const bar = `<line x1="${x + dir * 6}" y1="${y - 5}" x2="${x + dir * 6}" y2="${y + 5}"/>`;
  return kind === 'one'
    ? bar + `<line x1="${x + dir * 10}" y1="${y - 5}" x2="${x + dir * 10}" y2="${y + 5}"/>`
    : bar + `<circle cx="${x + dir * 14}" cy="${y}" r="3.5" class="hole"/>`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function mountSchemaMap(root: HTMLElement) {
  root.innerHTML = `
    <div class="erd-tools">
      <div class="erd-find">
        <input type="search" placeholder="Find a table" aria-label="Find a table" />
        <ul hidden></ul>
      </div>
      <div class="erd-modes" role="radiogroup" aria-label="Columns shown">
        <button role="radio" data-mode="names">Names</button>
        <button role="radio" data-mode="keys">Keys</button>
        <button role="radio" data-mode="all">All columns</button>
      </div>
      <div class="erd-nf">
        <button aria-expanded="false">3NF, with deliberate exceptions</button>
        <div hidden>
          <p><strong>Normalised.</strong> Every entity is its own table; many-to-many links go through join tables (UserRole, DutyRequestMatch, Participation…), tagged M:N. Set scores are rows, not columns, and places chain Region → RefereeZone → City → Hall instead of repeating names.</p>
          <p><strong>Match also stores the sets won (3–1).</strong> Standings, fixtures and the fan app need it for every match; one row beats counting set rows each time. Both are written in one transaction, so they can’t disagree.</p>
          <p><strong>published* columns and the fee snapshot keep copies.</strong> They record a different fact: what the public saw, and the fee agreed at appointment. Normalising them would let a later edit rewrite history.</p>
          <p><strong>A few JSON fields.</strong> Audit trails and per-competition settings are always read whole, never queried field by field.</p>
        </div>
      </div>
      <div class="erd-zoom">
        <button data-zoom="out" aria-label="Zoom out">−</button>
        <span></span>
        <button data-zoom="in" aria-label="Zoom in">+</button>
        <button data-zoom="fit">Fit</button>
      </div>
      <div class="erd-domains">
        ${DOMAINS.map((d) => `<button data-domain="${d}"><i style="background:${COLORS[d]}"></i>${d}</button>`).join('')}
      </div>
    </div>
    <div class="erd-canvas">
      <div class="erd-world">
        <div class="erd-labels"></div>
        <svg class="erd-edges" width="1" height="1"></svg>
        <div class="erd-tables"></div>
      </div>
      <p class="erd-hint">Drag to pan · ⌘/Ctrl + scroll to zoom · click a table to open it</p>
    </div>`;

  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const box = $<HTMLElement>('.erd-canvas');
  const world = $<HTMLElement>('.erd-world');
  const svg = $<SVGSVGElement>('.erd-edges');
  const tablesEl = $<HTMLElement>('.erd-tables');
  const labelsEl = $<HTMLElement>('.erd-labels');
  const zoomLabel = $<HTMLElement>('.erd-zoom span');

  let mode: Mode = 'names';
  let narrow = box.clientWidth < 640;
  let pos = layout(mode, narrow).pos;
  let view = { x: 20, y: 40, k: 0.6 };
  let selected: string | null = null;
  let hovered: string | null = null;
  let domain: string | null = null;

  const els: Record<string, HTMLElement> = {};
  for (const t of schemaTables) {
    const el = document.createElement('div');
    el.className = 'erd-table';
    el.dataset.name = t.name;
    tablesEl.append(el);
    els[t.name] = el;
  }

  const width = (name: string) => (name === selected ? Math.max(WIDTH[mode], OPEN_W) : WIDTH[mode]);
  const related = () => {
    const focus = selected ?? hovered;
    if (!focus) return null;
    const set = new Set([focus]);
    for (const e of EDGES) {
      if (e.from === focus) set.add(e.to);
      if (e.to === focus) set.add(e.from);
    }
    return set;
  };

  /** Rebuilds what each table shows: run when the mode or the open table changes. */
  function fill() {
    for (const t of schemaTables) {
      const open = t.name === selected;
      const rows = visibleCols(t, mode, open)
        .map((c) => {
          const mark = c.pk ? '<b class="pk" title="Primary key">key</b>' : c.fk ? `<b class="fk" style="color:${COLORS[BY_NAME[c.fk].domain]}" title="Foreign key">→</b>` : '<b></b>';
          const type = c.fk && !open && mode === 'keys' ? `→ ${c.fk}` : c.t;
          return `<li>${mark}<span class="${c.pk || c.fk ? 'k' : ''}">${esc(c.n)}</span><em class="${c.e ? 'enum' : ''}">${esc(type)}</em></li>`;
        })
        .join('');
      const more = hasMore(t, mode, open) ? `<li class="more">+ ${t.cols.length - MAX_ROWS} more</li>` : '';
      els[t.name].innerHTML = `
        <div class="head" style="background:${COLORS[t.domain]}">
          <span>${t.name}</span>${JOIN_TABLES.has(t.name) ? '<small title="Join table: many-to-many">M:N</small>' : ''}<em>${t.cols.length}</em>
        </div>${rows || more ? `<ul>${rows}${more}</ul>` : ''}`;
      els[t.name].classList.toggle('open', open);
    }
    root.querySelectorAll<HTMLButtonElement>('.erd-modes button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === mode)));
    root.querySelectorAll<HTMLButtonElement>('.erd-domains button').forEach((b) => b.classList.toggle('on', b.dataset.domain === domain));
    labelsEl.innerHTML = layout(mode, narrow)
      .labels.map((l) => `<p style="left:${l.x}px;top:${l.y}px;color:${COLORS[l.domain]};opacity:${domain && domain !== l.domain ? 0.3 : 1}">${l.domain}</p>`)
      .join('');
    place();
  }

  /** From the foreign-key row (or the header, when columns are hidden) to the target's header. */
  function edge(e: (typeof EDGES)[number]) {
    const a = pos[e.from], b = pos[e.to];
    const rows = visibleCols(BY_NAME[e.from], mode, e.from === selected);
    const i = rows.findIndex((c) => c.n === e.col);
    const y1 = i >= 0 ? a.y + HEAD + 3 + i * ROW + ROW / 2 : rows.length ? a.y + HEAD + 3 + rows.length * ROW + ROW / 2 : a.y + HEAD / 2;
    const wa = width(e.from), wb = width(e.to);
    const right = b.x + wb / 2 > a.x + wa / 2;
    const x1 = right ? a.x + wa : a.x;
    const x2 = right ? b.x : b.x + wb;
    const y2 = b.y + HEAD / 2;
    const c = Math.max(30, Math.abs(x2 - x1) / 2);
    const dir = right ? 1 : -1;
    return { d: `M${x1},${y1} C${x1 + dir * c},${y1} ${x2 - dir * c},${y2} ${x2},${y2}`, x1, y1, x2, y2, dir };
  }

  /** Moves the tables and redraws the lines: run on every drag, hover and filter. */
  function place() {
    const near = related();
    const focus = selected ?? hovered;
    for (const t of schemaTables) {
      const el = els[t.name], p = pos[t.name];
      const lit = near ? near.has(t.name) : domain ? t.domain === domain : true;
      el.style.cssText = `left:${p.x}px;top:${p.y}px;width:${width(t.name)}px;opacity:${lit ? 1 : 0.25};--d:${COLORS[t.domain]}`;
    }
    svg.innerHTML = EDGES.map((e) => {
      const lit = focus ? e.from === focus || e.to === focus : domain ? BY_NAME[e.from].domain === domain : false;
      const g = edge(e);
      const fade = !lit && (focus || domain) ? 0.3 : mode === 'names' && !lit ? 0.55 : 1;
      const stroke = lit ? COLORS[BY_NAME[e.from].domain] : 'var(--erd-line)';
      return `<g stroke="${stroke}" stroke-width="${lit ? 2 : 1.1}" fill="none" opacity="${fade}">
        <path d="${g.d}" ${lit && focus ? 'class="flow" stroke-dasharray="6 4"' : ''}/>
        ${foot(g.x1, g.y1, g.dir, e.one ? 'one' : 'many')}${foot(g.x2, g.y2, -g.dir, e.optional ? 'zeroOne' : 'one')}</g>`;
    }).join('');
    move();
  }

  function move() {
    world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
    box.style.backgroundSize = `${20 * view.k}px ${20 * view.k}px`;
    box.style.backgroundPosition = `${view.x}px ${view.y}px`;
    zoomLabel.textContent = `${Math.round(view.k * 100)}%`;
  }

  /** Fit everything; on phones fit the width only and let the reader pan down. */
  function fit() {
    const w = WIDTH[mode];
    const maxX = Math.max(...Object.values(pos).map((q) => q.x)) + w;
    const maxY = Math.max(...schemaTables.map((t) => pos[t.name].y + tableHeight(t, mode, false)));
    const byWidth = (box.clientWidth - 24) / maxX;
    const k = Math.min(1, narrow ? byWidth : Math.min(byWidth, (box.clientHeight - 48) / (maxY + 10)));
    view = { k, x: (box.clientWidth - maxX * k) / 2, y: 16 + 4 * k };
    move();
  }

  function zoomAt(f: number, mx = box.clientWidth / 2, my = box.clientHeight / 2) {
    const k = Math.min(2, Math.max(0.2, view.k * f));
    view = { k, x: mx - ((mx - view.x) / view.k) * k, y: my - ((my - view.y) / view.k) * k };
    move();
  }

  /** Bring a table to the top of the view at a readable zoom. */
  function centreOn(name: string, k = 0.9) {
    const p = pos[name];
    view = { k, x: box.clientWidth / 2 - (p.x + width(name) / 2) * k, y: 56 - p.y * k };
    move();
  }

  function setMode(m: Mode) {
    mode = m;
    pos = layout(m, narrow).pos;
    selected = null;
    fill();
    // names fit on one screen; with columns showing, start readable at the top left instead
    if (m === 'names') fit();
    else {
      view = { k: 0.75, x: 20, y: 24 };
      move();
    }
  }

  // ----- toolbar -----
  root.querySelectorAll<HTMLButtonElement>('.erd-modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode as Mode)));
  root.querySelectorAll<HTMLButtonElement>('.erd-domains button').forEach((b) =>
    b.addEventListener('click', () => {
      selected = null;
      domain = domain === b.dataset.domain ? null : b.dataset.domain!;
      fill();
    }),
  );
  root.querySelector('[data-zoom="in"]')!.addEventListener('click', () => zoomAt(1.25));
  root.querySelector('[data-zoom="out"]')!.addEventListener('click', () => zoomAt(1 / 1.25));
  root.querySelector('[data-zoom="fit"]')!.addEventListener('click', fit);

  const nfButton = $<HTMLButtonElement>('.erd-nf button');
  const nfBox = $<HTMLElement>('.erd-nf div');
  nfButton.addEventListener('click', () => {
    nfBox.hidden = !nfBox.hidden;
    nfButton.setAttribute('aria-expanded', String(!nfBox.hidden));
  });

  const input = $<HTMLInputElement>('.erd-find input');
  const results = $<HTMLUListElement>('.erd-find ul');
  let matches: string[] = [];
  function pick(name: string) {
    selected = name;
    input.value = '';
    results.hidden = true;
    fill();
    centreOn(name);
  }
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    // exact name first, then names that start with the query, then the rest
    const rank = (n: string) => (n.toLowerCase() === q ? 0 : n.toLowerCase().startsWith(q) ? 1 : 2);
    matches = q
      ? schemaTables
          .map((t) => t.name)
          .filter((n) => n.toLowerCase().includes(q))
          .sort((a, b) => rank(a) - rank(b) || a.length - b.length)
          .slice(0, 6)
      : [];
    results.innerHTML = matches.map((n) => `<li><button data-pick="${n}"><i style="background:${COLORS[BY_NAME[n].domain]}"></i>${n}</button></li>`).join('');
    results.hidden = !matches.length;
  });
  input.addEventListener('keydown', (e) => e.key === 'Enter' && matches[0] && pick(matches[0]));
  results.addEventListener('click', (e) => {
    const n = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]')?.dataset.pick;
    if (n) pick(n);
  });

  // ----- canvas -----
  let drag:
    | { kind: 'pan'; sx: number; sy: number; vx: number; vy: number; moved: boolean }
    | { kind: 'table'; name: string; sx: number; sy: number; px: number; py: number; moved: boolean }
    | null = null;

  box.addEventListener('pointerdown', (e) => {
    const name = (e.target as HTMLElement).closest<HTMLElement>('.erd-table')?.dataset.name;
    box.setPointerCapture(e.pointerId);
    drag = name
      ? { kind: 'table', name, sx: e.clientX, sy: e.clientY, px: pos[name].x, py: pos[name].y, moved: false }
      : { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag) {
      // hovering a table lights up what it connects to
      const name = (e.target as HTMLElement).closest<HTMLElement>('.erd-table')?.dataset.name ?? null;
      if (name !== hovered && e.pointerType === 'mouse') {
        hovered = name;
        place();
      }
      return;
    }
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (drag.kind === 'pan') {
      view = { ...view, x: drag.vx + dx, y: drag.vy + dy };
      move();
    } else {
      pos = { ...pos, [drag.name]: { x: drag.px + dx / view.k, y: drag.py + dy / view.k } };
      place();
    }
  });
  const up = () => {
    const d = drag;
    drag = null;
    if (!d || d.moved) return;
    selected = d.kind === 'table' && selected !== d.name ? d.name : null;
    fill();
  };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', () => (drag = null));
  box.addEventListener('pointerleave', () => {
    if (hovered && !drag) {
      hovered = null;
      place();
    }
  });
  // pinch on a trackpad (ctrlKey) or ⌘/Ctrl + wheel zooms around the cursor; a plain wheel scrolls the page
  box.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );

  // open on the overview of every table, laid out for the space there is
  fill();
  fit();
  let lastNarrow = narrow;
  new ResizeObserver(() => {
    narrow = box.clientWidth < 640;
    if (narrow !== lastNarrow) {
      lastNarrow = narrow;
      setMode(mode);
    }
  }).observe(box);
}
