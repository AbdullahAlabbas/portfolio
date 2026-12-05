// The printed faces of the card inside the badge's sleeve. Each face is
// painted twice from the same layout: once in colour, once as a material mask
// that tells three.js which parts are gold foil (shiny metal) and which are
// matte card.

export const FONT = '"Readex Pro Variable", system-ui, sans-serif';
export const GOLD = '#caa45e';
export const CARD = '#121212';

export const W = 1024;
export const H = 1502; // the card's 2.39 × 3.505 face

export type Mode = 'color' | 'mask';
export type Faces = Record<Mode, HTMLCanvasElement>;
// mask channels as three.js reads them: G = roughness, B = metalness
const MATTE = 'rgb(0, 190, 0)';
const FOIL = 'rgb(0, 60, 255)';

type Ink = (colour: string, foil?: boolean) => string;

function face(paint: (ctx: CanvasRenderingContext2D, ink: Ink, mode: Mode) => void): Faces {
  const out = {} as Faces;
  for (const mode of ['color', 'mask'] as Mode[]) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = mode === 'color' ? CARD : MATTE;
    ctx.fillRect(0, 0, W, H);
    paint(ctx, (colour, foil = false) => (mode === 'color' ? colour : foil ? FOIL : MATTE), mode);
    out[mode] = c;
  }
  return out;
}

export function front(photo: HTMLImageElement) {
  return face((ctx, ink, mode) => {
    const pad = 72;
    // photo (plain matte card in the mask)
    const px = pad, py = pad, pw = W - pad * 2, ph = 820;
    if (mode === 'color') {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 20);
      ctx.clip();
      ctx.filter = 'contrast(1.05)';
      const s = Math.max(pw / photo.width, ph / photo.height);
      ctx.drawImage(photo, px + (pw - photo.width * s) / 2, py, photo.width * s, photo.height * s);
      ctx.filter = 'none';
      // fade the bottom of the photo into the card so the name can sit over it
      const fade = ctx.createLinearGradient(0, py + ph - 260, 0, py + ph);
      fade.addColorStop(0, 'rgba(18,18,18,0)');
      fade.addColorStop(1, 'rgba(18,18,18,1)');
      ctx.fillStyle = fade;
      ctx.fillRect(px, py + ph - 260, pw, 260);
      ctx.restore();
    }

    ctx.fillStyle = ink(GOLD, true);
    ctx.font = `700 150px ${FONT}`;
    ctx.letterSpacing = '-4px';
    ctx.fillText('ABDULLAH', pad - 8, 900);
    ctx.fillText('AL ABBAS', pad - 8, 1040);
    ctx.letterSpacing = '0px';

    ctx.fillStyle = ink('#8d8a84');
    ctx.font = `400 34px ${FONT}`;
    ctx.letterSpacing = '6px';
    ctx.fillText('SAUDI ARABIA', pad, 1120);
    ctx.letterSpacing = '0px';

    // a real, scannable Code 128 barcode pointing at GitHub
    ctx.fillStyle = ink('#e9e6df');
    barcode(ctx, 'github.com/AbdullahAlabbas', pad, 1230, 560, 110);
    ctx.fillStyle = ink('#8d8a84');
    ctx.font = `400 26px ${FONT}`;
    ctx.fillText('github.com/AbdullahAlabbas', pad, 1380);

    ctx.fillStyle = ink(GOLD, true);
    ctx.textAlign = 'right';
    ctx.font = `600 34px ${FONT}`;
    ctx.fillText('KFUPM', W - pad, 1270);
    ctx.fillStyle = ink('#8d8a84');
    ctx.font = `400 30px ${FONT}`;
    ctx.fillText('Class of 2026', W - pad, 1314);
  });
}

export function back() {
  return face((ctx, ink) => {
    const pad = 80;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = ink(GOLD, true);
    ctx.font = `700 190px ${FONT}`;
    ctx.fillText('عبدالله', W - pad, 400);
    ctx.fillText('ال عباس', W - pad, 620);
    ctx.fillStyle = ink('#8d8a84');
    ctx.font = `400 50px ${FONT}`;
    ctx.fillText('السعودية', W - pad, 760);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = ink('#8d8a84');
    ctx.font = `400 34px ${FONT}`;
    ctx.fillText('If found, please return to', pad, 1300);
    ctx.fillStyle = ink('#e9e6df');
    ctx.font = `500 40px ${FONT}`;
    ctx.fillText('SEabdullahT@gmail.com', pad, 1360);
  });
}

// ---------- Code 128 (set B) ----------
const CODE128 = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

function barcode(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, height: number) {
  const codes = [104];
  for (const ch of text) codes.push(ch.charCodeAt(0) - 32);
  let sum = 104;
  for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
  codes.push(sum % 103, 106);
  const widths = codes.flatMap((c) => [...CODE128[c]].map(Number));
  const modules = widths.reduce((a, b) => a + b, 0);
  const unit = width / modules;
  let cx = x;
  widths.forEach((w, i) => {
    if (i % 2 === 0) ctx.fillRect(cx, y, w * unit, height);
    cx += w * unit;
  });
}
