// Botanical illustration: leafy sprigs drawn in SVG, a soft old-style serif in
// italic, the pale paper of a herbarium sheet. The sprig takes its own column,
// so it never sits under the text.

import { sprig, arcSprig, r2 } from '../lib/ornaments.mjs';

const INK = '#1e3326';
const PAPER = '#f8faf4';
const STEM = '#2f4a37';
const BERRY = '#9c2f4f';

export default {
  id: 'botanical',
  label: 'Botanical illustration',
  mood: 'Leafy sprigs drawn in SVG, a soft italic serif, a herbarium page.',
  fonts: ['Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700'],
  decor({ w, h, lay }) {
    const leafy = { fill: 'var(--accent)', ink: STEM, berry: BERRY };
    const m = Math.min(w, h);
    if (lay === 'round') {
      const c = w / 2;
      const r = c - Math.max(2.4, w * 0.07);
      const size = w * 0.09;
      return arcSprig({ cx: c, cy: c, r, a0: 112, a1: 242, leaves: 9, size, ...leafy }) + arcSprig({ cx: c, cy: c, r, a0: 68, a1: -62, leaves: 9, size, ...leafy });
    }
    if (lay === 'wide') {
      // One sprig rising along the left end.
      return sprig({ x: m * 0.15, y: h - m * 0.06, angle: -86, len: h * 0.86, bend: 0.08, leaves: 7, size: m * 0.15, ...leafy });
    }
    if (lay === 'tall') {
      const c = w / 2;
      const r = w * 0.13;
      const cy = h * 0.14;
      return arcSprig({ cx: c, cy, r, a0: 100, a1: 250, leaves: 9, size: w * 0.05, ...leafy }) + arcSprig({ cx: c, cy, r, a0: 80, a1: -70, leaves: 9, size: w * 0.05, ...leafy }) +
        `<circle cx="${r2(c)}" cy="${r2(cy)}" r="${r2(w * 0.012)}" style="fill:${BERRY}"/>` +
        sprig({ x: w * 0.06, y: h * 0.97, angle: -38, len: w * 0.3, bend: -0.1, leaves: 7, size: w * 0.05, ...leafy }) +
        sprig({ x: w * 0.94, y: h * 0.97, angle: -142, len: w * 0.3, bend: 0.1, leaves: 7, size: w * 0.05, ...leafy });
    }
    // Card: a sprig sweeping up the right-hand column.
    return sprig({ x: w - m * 0.13, y: h - m * 0.04, angle: -98, len: h * 0.9, bend: -0.14, leaves: 8, size: m * 0.2, ...leafy });
  },
  css: `
.theme-botanical{--accent:#6e9468;color:${INK};font-family:"Fraunces","Iowan Old Style",Georgia,"Noto Serif","Noto Naskh Arabic","Noto Serif JP",serif;font-optical-sizing:auto}
.theme-botanical .lb-paper{background:${PAPER}}
.theme-botanical .lb-brand{font-size:.7em;letter-spacing:.16em;text-transform:uppercase;font-weight:500;color:${STEM}}
.theme-botanical .lb-name{font-weight:500;font-style:italic;letter-spacing:-.01em;line-height:.98;font-size:2.15em}
.theme-botanical .lb-variant{font-weight:400;font-size:.98em;color:${STEM}}
.theme-botanical .lb-variant::before{content:"— "}
.theme-botanical .lb-alt-name{font-style:italic}
.theme-botanical .lb-body{line-height:1.26;font-weight:380}
.theme-botanical .lb-desc{font-style:italic}
.theme-botanical .lb-k{font-weight:600;font-variant:small-caps;letter-spacing:.04em;font-size:1.05em}
.theme-botanical .lb-ingr strong,.theme-botanical .lb-contains strong{font-weight:700}
.theme-botanical .lb-foot{border-top:.06em solid var(--accent);padding-top:.25em}
.theme-botanical .lb-meta dt{font-weight:600;font-variant:small-caps;letter-spacing:.03em}
.theme-botanical .lb-addr{font-style:italic}
.theme-botanical .lb-claims li{border-color:var(--accent);color:${STEM};font-weight:500;font-style:italic}
.theme-botanical .lb-net{font-weight:500}
.theme-botanical .lb-net .lb-k{color:${STEM};font-weight:600}
.theme-botanical .lb-net b{font-style:italic}
.theme-botanical.lay-card .lb-safe{right:calc(var(--safe) + 17%)}
.theme-botanical.lay-wide .lb-safe{left:calc(var(--safe) + 15%)}
.theme-botanical.lay-wide .lb-name{font-size:1.75em}
.theme-botanical.lay-tall .lb-safe{top:calc(var(--safe) + 25%);bottom:calc(var(--safe) + 9%)}
.theme-botanical.lay-tall .lb-head{padding-top:0}
.theme-botanical.lay-tall .lb-name{font-size:4.6em}
.theme-botanical.lay-tall .lb-variant::before{content:none}
.theme-botanical.lay-round .lb-safe{inset:22% 18% 18%}
.theme-botanical.lay-round .lb-brand{display:none}
.theme-botanical.lay-round .lb-name{font-size:1.7em}
.theme-botanical.lay-round .lb-variant::before{content:none}
.theme-botanical.lay-round .lb-foot{border-top:0}
`,
};
