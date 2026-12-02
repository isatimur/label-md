// SVG ornaments drawn from numbers, never from user text. Units are mm.
// sprig() draws a leafy stem along a curve; arcSprig() bends one round a circle;
// notchedRect() draws the concave-cornered frame of an old chemist's label.

const r2 = (n) => Math.round(n * 100) / 100;
const deg = (a) => (a * 180) / Math.PI;

/** An almond leaf with a midrib, from (0,0) pointing along +x. */
function leaf(x, y, angle, len, fill, ink, rib = true) {
  const w = len * 0.36;
  const d = `M0 0C${r2(len * 0.28)} ${r2(-w)} ${r2(len * 0.72)} ${r2(-w * 0.92)} ${r2(len)} 0C${r2(len * 0.72)} ${r2(w * 0.92)} ${r2(len * 0.28)} ${r2(w)} 0 0Z`;
  const vein = rib ? `<path d="M${r2(len * 0.06)} 0L${r2(len * 0.86)} 0" style="stroke:${ink}" stroke-width="${r2(Math.max(0.08, len * 0.025))}" stroke-linecap="round" opacity=".55"/>` : '';
  return `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(angle)})"><path d="${d}" style="fill:${fill}"/>${vein}</g>`;
}

/**
 * A sprig: a stem from (x, y) at `angle` degrees, `len` long, bent sideways by
 * `bend` (a fraction of len), with `leaves` leaves that shrink toward the tip.
 */
export function sprig({ x, y, angle, len, bend = 0.12, leaves = 8, size, fill, ink, berry }) {
  const a = (angle * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const p2 = [x + dx * len, y + dy * len];
  const p1 = [x + (dx * len) / 2 - dy * bend * len, y + (dy * len) / 2 + dx * bend * len];
  const at = (t) => [
    (1 - t) ** 2 * x + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
    (1 - t) ** 2 * y + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
  ];
  const tan = (t) => deg(Math.atan2(2 * (1 - t) * (p1[1] - y) + 2 * t * (p2[1] - p1[1]), 2 * (1 - t) * (p1[0] - x) + 2 * t * (p2[0] - p1[0])));
  const parts = [`<path d="M${r2(x)} ${r2(y)}Q${r2(p1[0])} ${r2(p1[1])} ${r2(p2[0])} ${r2(p2[1])}" fill="none" style="stroke:${ink}" stroke-width="${r2(size * 0.07)}" stroke-linecap="round"/>`];
  for (let i = 0; i < leaves; i++) {
    const t = 0.12 + (0.8 * i) / Math.max(1, leaves - 1);
    const [px, py] = at(t);
    const side = i % 2 ? 1 : -1;
    parts.push(leaf(px, py, tan(t) + side * (52 - 22 * t), size * (1 - 0.45 * t), fill, ink));
  }
  parts.push(leaf(p2[0], p2[1], tan(1), size * 0.6, fill, ink));
  if (berry) {
    for (const [t, s] of [[0.35, 1], [0.62, -1]]) {
      const [px, py] = at(t);
      const n = tan(t) + 90 * s;
      const bx = px + Math.cos((n * Math.PI) / 180) * size * 0.42;
      const by = py + Math.sin((n * Math.PI) / 180) * size * 0.42;
      parts.push(`<circle cx="${r2(bx)}" cy="${r2(by)}" r="${r2(size * 0.16)}" style="fill:${berry}"/>`);
    }
  }
  return parts.join('');
}

/** A sprig bent round a circle: centre (cx, cy), radius r, from angle a0 to a1 in degrees. */
export function arcSprig({ cx, cy, r, a0, a1, leaves = 10, size, fill, ink, berry }) {
  const rad = (a) => (a * Math.PI) / 180;
  const pt = (a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
  const [sx, sy] = pt(a0);
  const [ex, ey] = pt(a1);
  const sweep = a1 > a0 ? 1 : 0;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const dir = a1 > a0 ? 1 : -1;
  const parts = [`<path d="M${r2(sx)} ${r2(sy)}A${r2(r)} ${r2(r)} 0 ${large} ${sweep} ${r2(ex)} ${r2(ey)}" fill="none" style="stroke:${ink}" stroke-width="${r2(size * 0.07)}" stroke-linecap="round"/>`];
  for (let i = 0; i < leaves; i++) {
    const t = 0.06 + (0.86 * i) / Math.max(1, leaves - 1);
    const a = a0 + (a1 - a0) * t;
    const [px, py] = pt(a);
    const tangent = a + 90 * dir;
    const side = i % 2 ? 1 : -1;
    parts.push(leaf(px, py, tangent + side * (46 - 16 * t), size * (1 - 0.35 * t), fill, ink));
    if (berry && i % 3 === 1) {
      const out = side > 0 ? 1 : -1;
      const br = r + out * size * 0.55;
      parts.push(`<circle cx="${r2(cx + br * Math.cos(rad(a)))}" cy="${r2(cy + br * Math.sin(rad(a)))}" r="${r2(size * 0.15)}" style="fill:${berry}"/>`);
    }
  }
  parts.push(leaf(ex, ey, a1 + 90 * dir, size * 0.55, fill, ink));
  return parts.join('');
}

/** A rectangle inset by f with concave quarter-circle corners of radius c. */
export function notchedRect(w, h, f, c) {
  const L = f;
  const T = f;
  const R = w - f;
  const B = h - f;
  return `M${r2(L + c)} ${r2(T)}H${r2(R - c)}A${r2(c)} ${r2(c)} 0 0 0 ${r2(R)} ${r2(T + c)}V${r2(B - c)}A${r2(c)} ${r2(c)} 0 0 0 ${r2(R - c)} ${r2(B)}H${r2(L + c)}A${r2(c)} ${r2(c)} 0 0 0 ${r2(L)} ${r2(B - c)}V${r2(T + c)}A${r2(c)} ${r2(c)} 0 0 0 ${r2(L + c)} ${r2(T)}Z`;
}

/** The frame inset for a label: clear of the die-cut, outside the text. */
export const frameInset = (safe) => Math.max(1.2, safe * 0.55);
export { r2 };
