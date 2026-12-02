// Scandinavian minimal: white space, one grotesk in lower case, hairline rules,
// data set in mono, and one solid colour dot for the flavour.

const INK = '#161616';
const GREY = '#6b6b6b';

export default {
  id: 'nordic',
  label: 'Scandinavian minimal',
  mood: 'White space, a lower-case grotesk, hairlines, mono data and one colour dot.',
  fonts: ['Schibsted+Grotesk:ital,wght@0,400..900;1,400..900', 'DM+Mono:wght@400;500'],
  css: `
.theme-nordic{--accent:#5b7f99;color:${INK};font-family:"Schibsted Grotesk","Helvetica Neue",Arial,"Noto Sans","Noto Sans Arabic","Noto Sans JP",sans-serif}
.theme-nordic .lb-paper{background:#fff}
.theme-nordic:not(.is-round) .lb-safe{inset:calc(var(--safe) * 1.25)}
.theme-nordic .lb-head{position:relative;padding-inline-end:1.5em}
.theme-nordic .lb-head::before{content:"";position:absolute;inset-inline-end:0;top:.15em;width:1.05em;height:1.05em;border-radius:50%;background:var(--accent)}
.theme-nordic .lb-brand{font-family:"DM Mono",ui-monospace,Menlo,monospace;font-size:.68em;letter-spacing:.12em;text-transform:uppercase;color:${GREY};margin-bottom:.45em}
.theme-nordic .lb-name{font-weight:600;letter-spacing:-.03em;text-transform:lowercase;line-height:.95;font-size:2.1em}
.theme-nordic .lb-variant{font-weight:400;letter-spacing:-.01em;color:var(--accent);filter:brightness(.8);font-size:1em;text-transform:lowercase}
.theme-nordic .lb-alt-name{color:${GREY};text-transform:lowercase}
.theme-nordic .lb-body{line-height:1.3;color:#2a2a2a}
.theme-nordic .lb-body>*+*{margin-top:.35em}
.theme-nordic .lb-k{font-weight:600}
.theme-nordic .lb-ingr strong,.theme-nordic .lb-contains strong{font-weight:800;text-decoration:underline;text-decoration-thickness:.08em;text-underline-offset:.12em}
.theme-nordic .lb-foot{font-family:"DM Mono",ui-monospace,Menlo,monospace;font-size:.76em;border-top:.06em solid ${INK};padding-top:.35em;letter-spacing:.01em}
.theme-nordic .lb-meta dt{font-weight:400;color:${GREY};text-transform:lowercase}
.theme-nordic .lb-meta dd{font-weight:500}
.theme-nordic .lb-addr{color:${GREY}}
.theme-nordic .lb-addr .lb-k{font-weight:400;text-transform:lowercase}
.theme-nordic .lb-claims li{border-width:.08em;font-weight:500}
.theme-nordic .lb-net{font-weight:600;letter-spacing:-.02em}
.theme-nordic .lb-net .lb-k{font-family:"DM Mono",ui-monospace,monospace;font-weight:400;color:${GREY};text-transform:lowercase;letter-spacing:.02em;font-size:.6em}
.theme-nordic .lb-net b{font-size:1.25em}
.theme-nordic.lay-card .lb-safe{row-gap:.45em}
.theme-nordic.lay-wide .lb-head{align-self:start}
.theme-nordic.lay-wide .lb-name{font-size:1.75em}
.theme-nordic.lay-tall .lb-safe{text-align:start;justify-items:stretch;grid-template-rows:auto minmax(0,1fr) auto auto;row-gap:1.4em}
.theme-nordic.lay-tall .lb-head{padding-top:0}
.theme-nordic.lay-tall .lb-head::before{width:3.2em;height:3.2em}
.theme-nordic.lay-tall .lb-head{padding-inline-end:4em}
.theme-nordic.lay-tall .lb-name{font-size:5em}
.theme-nordic.lay-tall .lb-body{align-self:end;max-width:30em}
.theme-nordic.lay-tall .lb-net{justify-self:start;text-align:start}
.theme-nordic.lay-tall .lb-meta,.theme-nordic.lay-tall .lb-claims,.theme-nordic.lay-tall .lb-details{justify-content:flex-start}
.theme-nordic.lay-round .lb-head{padding:0;padding-top:1.3em}
.theme-nordic.lay-round .lb-head::before{inset-inline-end:auto;left:50%;top:0;width:.9em;height:.9em;margin-left:-.45em}
.theme-nordic.lay-round .lb-foot{border-top:0;padding-top:0}
.theme-nordic.lay-round .lb-name{font-size:1.8em}
`,
};
