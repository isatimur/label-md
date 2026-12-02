// Retro soda-pop: a fat script name with a two-colour drop shadow, a sunburst,
// the flavour on a ribbon, and the net amount in a yellow starburst.

import { frameInset, r2 } from '../lib/ornaments.mjs';

const NAVY = '#1c2a4f';
const SKY = '#d9f0ee';
const SUN = '#ffc83d';

// A 14-point starburst as a CSS polygon.
const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 41 : 50;
    pts.push(`${r2(50 + r * Math.cos(a))}% ${r2(50 + r * Math.sin(a))}%`);
  }
  return `polygon(${pts.join(',')})`;
})();

export default {
  id: 'soda',
  label: 'Retro soda-pop',
  mood: 'A fat script name with a drop shadow, a sunburst, a ribbon and a yellow starburst.',
  fonts: ['Shrikhand', 'Rubik:ital,wght@0,400..800;1,400..800'],
  decor({ w, h, safe, round }) {
    if (round) {
      const c = w / 2;
      return `<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(c - 1.5)}" fill="none" style="stroke:${NAVY}" stroke-width=".6"/>
<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(c - 2.4)}" fill="none" style="stroke:var(--accent)" stroke-width=".3"/>`;
    }
    const f = frameInset(safe) * 0.85;
    const rr = Math.min(w, h) * 0.09;
    const g = Math.max(0.6, f * 0.45);
    return `<rect x="${r2(f)}" y="${r2(f)}" width="${r2(w - 2 * f)}" height="${r2(h - 2 * f)}" rx="${r2(rr)}" fill="none" style="stroke:${NAVY}" stroke-width="${r2(Math.max(0.5, f * 0.32))}"/>
<rect x="${r2(f + g)}" y="${r2(f + g)}" width="${r2(w - 2 * (f + g))}" height="${r2(h - 2 * (f + g))}" rx="${r2(Math.max(0.5, rr - g))}" fill="none" style="stroke:var(--accent)" stroke-width=".25"/>`;
  },
  css: `
.theme-soda{--accent:#e0332b;color:${NAVY};font-family:"Rubik","Avenir Next","Trebuchet MS",Arial,"Noto Sans Arabic","Noto Sans JP",sans-serif}
.theme-soda .lb-paper{background-color:${SKY};background-image:repeating-conic-gradient(from 0deg at 50% 30%,rgba(255,255,255,.62) 0 7.5deg,rgba(255,255,255,0) 7.5deg 15deg)}
.theme-soda.lay-wide .lb-paper{background-image:repeating-conic-gradient(from 0deg at 22% 50%,rgba(255,255,255,.62) 0 7.5deg,rgba(255,255,255,0) 7.5deg 15deg)}
.theme-soda.is-round .lb-paper{background-image:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.62) 0 10deg,rgba(255,255,255,0) 10deg 20deg)}
.theme-soda:not(.is-round) .lb-safe{inset:calc(max(1.2mm, var(--safe) * .55) * .85 + max(1.6mm, var(--safe) * .5))}
.theme-soda .lb-head{text-align:center}
.theme-soda .lb-brand{font-weight:800;text-transform:uppercase;letter-spacing:.16em;font-size:.66em}
.theme-soda .lb-name{font-family:"Shrikhand","Cooper Black",Georgia,serif;font-weight:400;color:var(--accent);line-height:1;font-size:2.1em;text-shadow:.045em .045em 0 #fff,.1em .1em 0 ${NAVY};padding-bottom:.08em}
.theme-soda .lb-variant{display:inline-block;background:${NAVY};color:#fff;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:.74em;padding:.16em .9em;margin-top:.25em;clip-path:polygon(0 0,100% 0,calc(100% - .5em) 50%,100% 100%,0 100%,.5em 50%)}
.theme-soda .lb-alt-name{font-style:italic;font-weight:500}
.theme-soda .lb-body{line-height:1.25;font-weight:400;background:rgba(255,255,255,.78);border-radius:.6em;padding:.3em .5em}
.theme-soda .lb-k{font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:.9em}
.theme-soda .lb-desc{font-weight:500;font-style:italic}
.theme-soda .lb-foot{font-weight:500}
.theme-soda .lb-meta dt{font-weight:800;text-transform:uppercase;font-size:.94em;letter-spacing:.03em}
.theme-soda .lb-claims li{background:${NAVY};color:#fff;border-color:${NAVY};text-transform:uppercase;font-size:.8em;letter-spacing:.06em}
.theme-soda .lb-net{display:grid;place-content:center;text-align:center;width:3.6em;height:3.6em;background:${SUN};clip-path:${STAR};transform:rotate(-10deg);line-height:1}
.theme-soda .lb-net .lb-k{font-size:.62em;font-weight:800;max-width:6em;white-space:normal}
.theme-soda .lb-net b{font-weight:800;font-size:.9em}
.theme-soda.lay-card .lb-safe{row-gap:.3em}
.theme-soda.lay-wide .lb-head{text-align:center}
.theme-soda.lay-wide .lb-name{font-size:1.75em}
.theme-soda.lay-wide .lb-net{justify-self:center;width:3.1em;height:3.1em}
.theme-soda.lay-tall .lb-name{font-size:5em}
.theme-soda.lay-tall .lb-variant{font-size:1.2em}
.theme-soda.lay-tall .lb-net{width:7em;height:7em;font-size:1.3em}
.theme-soda.lay-tall .lb-paper{background-image:repeating-conic-gradient(from 0deg at 50% 22%,rgba(255,255,255,.62) 0 5deg,rgba(255,255,255,0) 5deg 10deg)}
.theme-soda.lay-round .lb-name{font-size:1.75em}
.theme-soda.lay-round .lb-net{clip-path:none;background:none;width:auto;height:auto;transform:none}
.theme-soda.lay-round .lb-variant{font-size:.7em}
.theme-soda.lay-round .lb-name{line-height:.95}
.theme-soda.lay-round .lb-safe{inset:19% 15% 17%}
`,
};
