// What's printed on each app's poster: just its logo, smallish and centred, on
// one even colour of cloth taken from the icon's own background. The icon's
// background is lifted out from around the logo, so no square shows.

export const BW = 768;
export const BH = 1024; // 3:4
const LOGO = 0.42; // the logo's longer side, as a share of the poster's width

export function poster(icon: HTMLImageElement) {
  // crop a little off every side, so rounded corners and edge lines go
  const n = 600, s = icon.width * 0.07, side = icon.width - 2 * s;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(icon, s, s, side, side, 0, 0, n, n);
  const img = ctx.getImageData(0, 0, n, n);
  const d = img.data;

  // the background is the usual colour around the icon's edge
  const edge: number[][] = [];
  for (let i = 0; i < n; i += 2) for (const [x, y] of [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) edge.push([...d.subarray((y * n + x) * 4, (y * n + x) * 4 + 3)]);
  const bg = [0, 1, 2].map((k) => edge.map((p) => p[k]).sort((a, b) => a - b)[edge.length >> 1]);

  // lift that colour out. Whatever is left near the square's edge but close to the
  // background (a faint pattern, a gradient) fades away; the logo itself is kept whole.
  const feather = n * 0.14;
  let left = n, top = n, right = 0, bottom = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const far = Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]);
      const keep = Math.min(Math.max((far - 18) / 40, 0), 1);
      const solid = Math.min(Math.max((far - 70) / 60, 0), 1);
      const fade = Math.min(Math.min(x, y, n - 1 - x, n - 1 - y) / feather, 1);
      const a = keep * Math.max(fade * fade * (3 - 2 * fade), solid);
      d[i + 3] = Math.round(d[i + 3] * a);
      if (a > 0.5) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  ctx.putImageData(img, 0, 0);

  const out = document.createElement('canvas');
  out.width = BW;
  out.height = BH;
  const o = out.getContext('2d')!;
  o.fillStyle = `rgb(${bg.join(',')})`;
  o.fillRect(0, 0, BW, BH);
  // every logo comes out about the same size, however much room its icon left around it
  if (right > left && bottom > top) {
    const w = right - left + 1, h = bottom - top + 1;
    const k = (BW * LOGO) / Math.max(w, h);
    o.drawImage(c, left, top, w, h, (BW - w * k) / 2, (BH - h * k) / 2, w * k, h * k);
  }
  return out;
}

// Pulse's icon is a soft 3D render, too small and too shaded to print well on
// cloth, so its poster has the same cactus drawn flat instead.
export function pulse() {
  const c = document.createElement('canvas');
  c.width = BW;
  c.height = BH;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c45f4a';
  ctx.fillRect(0, 0, BW, BH);
  ctx.translate(BW / 2, BH / 2);
  const cream = '#f4e7cd', shade = '#e7d4b2', ink = '#3b2a24';
  const body = () => {
    ctx.beginPath();
    ctx.roundRect(-58, -190, 116, 380, 58);
  };
  const arms = () => {
    ctx.beginPath();
    ctx.moveTo(-30, 70);
    ctx.lineTo(-120, 70);
    ctx.lineTo(-120, -10);
    ctx.moveTo(30, -10);
    ctx.lineTo(120, -10);
    ctx.lineTo(120, -110);
  };
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = 64;
  ctx.strokeStyle = cream;
  arms();
  ctx.stroke();
  ctx.fillStyle = cream;
  body();
  ctx.fill();
  // a little shade down the body's right side, so it still reads as round
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.fillRect(28, -200, 40, 400);
  ctx.restore();
  ctx.fillStyle = ink;
  for (const x of [-22, 22]) {
    ctx.beginPath();
    ctx.arc(x, -96, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.roundRect(-9, -72, 18, 6, 3);
  ctx.fill();
  return c;
}

// A fine woven texture for the fabric's surface, as a normal map.
export function weave() {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // over-under threads: slopes alternate every 4 pixels in each direction
      const warp = Math.sin((x / 4) * Math.PI), weft = Math.sin((y / 4) * Math.PI);
      const over = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 1 : -1;
      const i = (y * n + x) * 4;
      img.data[i] = 128 + 60 * warp * over;
      img.data[i + 1] = 128 + 60 * weft * -over;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}
