// Apothecary: an old chemist's label. Caslon capitals, a notched double frame,
// one chemist's red for the rules and the maker's name. Text is centred.

import { notchedRect, frameInset, r2 } from '../lib/ornaments.mjs';

const INK = '#17150f';
const PAPER = '#fcfbf7';
const RED = '#a8241c';

export default {
  id: 'apothecary',
  label: 'Apothecary',
  mood: "An old chemist's label: Caslon capitals, a notched double frame, chemist's red.",
  fonts: ['Libre+Caslon+Display', 'Libre+Caslon+Text:ital,wght@0,400;0,700;1,400'],
  decor({ w, h, safe, round }) {
    if (round) {
      const c = w / 2;
      return `<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(c - 1.6)}" fill="none" style="stroke:${INK}" stroke-width=".45"/>
<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(c - 2.5)}" fill="none" style="stroke:var(--accent)" stroke-width=".2"/>
<circle cx="${r2(c)}" cy="${r2(c)}" r="${r2(c - 3.1)}" fill="none" style="stroke:var(--accent)" stroke-width=".2"/>`;
    }
    const f = frameInset(safe);
    const c = Math.min(w, h) * 0.07;
    return `<path d="${notchedRect(w, h, f, c)}" fill="none" style="stroke:${INK}" stroke-width="${r2(Math.max(0.35, f * 0.28))}"/>
<path d="${notchedRect(w, h, f + Math.max(0.55, f * 0.4), c * 0.8)}" fill="none" style="stroke:var(--accent)" stroke-width=".18"/>`;
  },
  css: `
.theme-apothecary{--accent:${RED};color:${INK};font-family:"Libre Caslon Text","Iowan Old Style",Georgia,"Noto Serif","Noto Naskh Arabic","Noto Serif JP",serif}
.theme-apothecary .lb-paper{background:${PAPER}}
.theme-apothecary:not(.is-round) .lb-safe{inset:calc(max(1.2mm, var(--safe) * .55) + max(1.5mm, var(--safe) * .45))}
.theme-apothecary .lb-safe{text-align:center;justify-items:center}
.theme-apothecary .lb-head{text-align:center}
.theme-apothecary .lb-brand{display:inline-flex;align-items:center;gap:.5em;color:var(--accent);font-size:.7em;letter-spacing:.2em;text-transform:uppercase;font-weight:700;margin-bottom:.25em}
.theme-apothecary .lb-brand::before,.theme-apothecary .lb-brand::after{content:"";width:1.6em;border-top:.1em solid currentColor}
.theme-apothecary .lb-name{font-family:"Libre Caslon Display","Libre Caslon Text",Georgia,serif;font-weight:400;text-transform:uppercase;letter-spacing:.05em;line-height:.98}
.theme-apothecary .lb-variant{font-style:italic;font-size:.98em}
.theme-apothecary .lb-alt-name{font-style:italic}
.theme-apothecary .lb-body{text-align:center;line-height:1.28;padding-top:.3em;border-top:.06em solid var(--accent);max-width:100%}
.theme-apothecary .lb-desc{font-style:italic}
.theme-apothecary .lb-k{font-variant:small-caps;letter-spacing:.06em;font-weight:700}
.theme-apothecary .lb-details{justify-content:center}
.theme-apothecary .lb-foot{text-align:center}
.theme-apothecary .lb-meta{justify-content:center}
.theme-apothecary .lb-meta dt{font-variant:small-caps;letter-spacing:.05em}
.theme-apothecary .lb-meta .lb-m-batch dt::before{content:"Nº ";font-variant:normal}
.theme-apothecary .lb-addr{font-style:italic}
.theme-apothecary .lb-claims{justify-content:center}
.theme-apothecary .lb-claims li{border-radius:0;border-width:.08em;color:var(--accent);font-variant:small-caps;letter-spacing:.08em}
.theme-apothecary .lb-net{font-style:italic}
.theme-apothecary .lb-net .lb-k{font-style:normal;color:var(--accent)}
.theme-apothecary.lay-card .lb-safe{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"head" "body" "net" "foot";row-gap:.25em}
.theme-apothecary.lay-card .lb-name{font-size:1.8em}
.theme-apothecary.lay-card .lb-net{justify-self:center;text-align:center;display:flex;gap:.4em;align-items:baseline}
.theme-apothecary.lay-card .lb-net .lb-k{display:inline;font-size:.7em}
.theme-apothecary.lay-card .lb-net b{font-size:.95em}
.theme-apothecary.lay-wide .lb-head{border-inline-end:.06em solid var(--accent);padding-inline-end:.6em;align-self:stretch;display:flex;flex-direction:column;justify-content:center}
.theme-apothecary.lay-wide .lb-brand::before,.theme-apothecary.lay-wide .lb-brand::after{content:none}
.theme-apothecary.lay-wide .lb-body{text-align:start;border-top:0;padding-top:0}
.theme-apothecary.lay-wide .lb-foot,.theme-apothecary.lay-wide .lb-foot .lb-meta{text-align:start;justify-content:flex-start}
.theme-apothecary.lay-wide .lb-net{justify-self:center;text-align:center}
.theme-apothecary.lay-tall .lb-name{font-size:4.6em}
.theme-apothecary.lay-tall .lb-brand{font-size:.9em}
.theme-apothecary.lay-tall .lb-body{border-top:0;padding-top:1.2em;background:linear-gradient(var(--accent),var(--accent)) top center/4em .08em no-repeat}
.theme-apothecary.lay-round .lb-name{font-size:1.75em}
.theme-apothecary.lay-round .lb-brand::before,.theme-apothecary.lay-round .lb-brand::after{width:.8em}
.theme-apothecary.lay-round .lb-brand{letter-spacing:.16em}
`,
};
