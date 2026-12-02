// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import apothecary from './apothecary.mjs';
import kraft from './kraft.mjs';
import nordic from './nordic.mjs';
import botanical from './botanical.mjs';
import soda from './soda.mjs';

export const THEMES = Object.fromEntries([apothecary, kraft, nordic, botanical, soda].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'apothecary';
