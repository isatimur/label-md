// Farmers-market kraft: brown kraft paper with fibres, a chunky slab name,
// the flavour written by hand in marker, a stitched edge and a stamped net weight.

import { frameInset, r2 } from '../lib/ornaments.mjs';

const INK = '#2a1a0d';
const KRAFT = '#c8a06e';
// Paper fibres: fine noise, printed as part of the paper colour.
const FIBRE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9 .35' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .2 0 0 0 0 .08 0 0 0 .55 -.2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

export default {
  id: 'kraft',
  label: 'Farmers-market kraft',
  mood: 'Kraft paper, a chunky slab name, the flavour in marker, a stamped net weight.',
  fonts: ['Alfa+Slab+One', 'Caveat+Brush', 'Zilla+Slab:ital,wght@0,400;0,600;0,700;1,400'],
  decor({ w, h, safe, round }) {
    if (round) {
      const c = w / 2;
      return `<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(c - 1.8)}" fill="none" style="stroke:${INK}" stroke-width=".3" stroke-dasharray="1.1 .8" stroke-linecap="round"/>`;
    }
    const f = frameInset(safe) * 0.9;
    const rr = Math.min(w, h) * 0.05;
    return `<rect x="${r2(f)}" y="${r2(f)}" width="${r2(w - 2 * f)}" height="${r2(h - 2 * f)}" rx="${r2(rr)}" fill="none" style="stroke:${INK}" stroke-width="${r2(Math.max(0.28, f * 0.2))}" stroke-dasharray="${r2(Math.max(1, f * 0.9))} ${r2(Math.max(0.7, f * 0.6))}" stroke-linecap="round" opacity=".85"/>`;
  },
  css: `
.theme-kraft{--accent:#183a5a;color:${INK};font-family:"Zilla Slab","Rockwell","Roboto Slab",Georgia,"Noto Naskh Arabic","Noto Sans JP",serif}
.theme-kraft .lb-paper{background-color:${KRAFT};background-image:${FIBRE},radial-gradient(120% 90% at 30% 20%,rgba(255,240,210,.28),transparent 60%);background-size:40mm 40mm,100% 100%}
.theme-kraft:not(.is-round) .lb-safe{inset:calc(max(1.2mm, var(--safe) * .55) * .9 + max(1.4mm, var(--safe) * .4))}
.theme-kraft .lb-brand{font-weight:700;text-transform:uppercase;letter-spacing:.16em;font-size:.66em}
.theme-kraft .lb-name{font-family:"Alfa Slab One","Rockwell",Georgia,serif;font-weight:400;text-transform:uppercase;letter-spacing:.01em;line-height:.95;font-size:1.95em}
.theme-kraft .lb-variant{font-family:"Caveat Brush","Bradley Hand","Segoe Print",cursive;color:var(--accent);font-size:1.45em;line-height:.95;margin-top:.05em;transform:rotate(-2deg);transform-origin:0 50%}
.theme-kraft .lb-alt-name{font-style:italic}
.theme-kraft .lb-body{line-height:1.24}
.theme-kraft .lb-k{text-transform:uppercase;letter-spacing:.06em;font-size:.92em}
.theme-kraft .lb-desc{font-style:italic}
.theme-kraft .lb-meta{border-top:.08em dashed currentColor;padding-top:.2em}
.theme-kraft .lb-meta dt{text-transform:uppercase;font-size:.9em;letter-spacing:.05em}
.theme-kraft .lb-claims li{border-radius:.2em;text-transform:uppercase;letter-spacing:.06em;font-size:.82em}
.theme-kraft .lb-net{align-self:end;display:grid;place-content:center;text-align:center;width:3.5em;height:3.5em;border:.14em solid ${INK};border-radius:50%;box-shadow:inset 0 0 0 .14em ${KRAFT},inset 0 0 0 .22em ${INK};transform:rotate(-8deg);line-height:1}
.theme-kraft .lb-net .lb-k{font-size:.6em;letter-spacing:.1em;max-width:6.5em;white-space:normal;margin-bottom:.15em}
.theme-kraft .lb-net b{font-family:"Alfa Slab One",Georgia,serif;font-weight:400;font-size:.8em;white-space:nowrap}
.theme-kraft.lay-wide .lb-net{justify-self:start;width:3em;height:3em;font-size:.95em}
.theme-kraft.lay-wide .lb-name{font-size:1.6em}
.theme-kraft.lay-wide .lb-safe{grid-template-areas:"head body" "net foot"}
.theme-kraft.lay-tall .lb-name{font-size:4.4em}
.theme-kraft.lay-tall .lb-variant{font-size:2.6em;transform:rotate(-2deg);transform-origin:50% 50%}
.theme-kraft.lay-tall .lb-net{justify-self:center;width:6em;height:6em}
.theme-kraft.lay-round .lb-name{font-size:1.6em}
.theme-kraft.lay-round .lb-variant{font-size:1.3em;transform-origin:50% 50%}
.theme-kraft.lay-round .lb-net{border:0;box-shadow:none;width:auto;height:auto;transform:none}
.theme-kraft.lay-round .lb-meta{border-top:0;padding-top:0}
`,
};
