// Iconos de los botones: color crema con borde oscuro.
const C = '#fff0cf', K = '#3a1f08';
const svg = body => `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const solid = d => svg(`<path d="${d}" fill="${C}" stroke="${K}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>`);
const line = (d, w, extra = '') => svg(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${K}" stroke-width="${w + 4.5}"/><path d="${d}" stroke="${C}" stroke-width="${w}"/></g>${extra}`);
export const ICON = {
  coger: svg(`<g stroke-linecap="round" fill="none">${[[K, 4.5], [C, 0]].map(([c, o]) => `<g stroke="${c}"><path d="M17 27V14M24 25V10M31 26V13M37 29V20" stroke-width="${6 + o}"/><path d="M16 34L9 26" stroke-width="${6.5 + o}"/><path d="M19 31h15v2q-2 9-10 8t-8-8z" stroke-width="${5 + o}" stroke-linejoin="round" fill="${c}"/></g>`).join('')}</g>`),
  usar: solid('M15 9l26 15-26 15z'),
  cambiar: line('M37 17a15 15 0 1 0 2 10', 6, `<path d="M41 8v14H27z" fill="${C}" stroke="${K}" stroke-width="4.5" stroke-linejoin="round" paint-order="stroke"/>`),
  mejoras: solid('M24 5l5.6 11.6 12.7 1.8-9.200 8.9 2.2 12.7L24 34l-11.300 6 2.200-12.700-9.200-8.900 12.700-1.800z'),
  agacharse: solid('M18 8h12v17h9L24 41 9 25h9z'),
  musica: solid('M19 9l21-4v27a7 6 0 1 1-6-6V14l-9 2v21a7 6 0 1 1-6-6z'),
  fumar: line('M9 34h30', 8, `<path d="M9 30v8h9v-8z" fill="#e8913a"/><path d="M33 24q-6-5 0-9t0-9" fill="none" stroke="${C}" stroke-width="3.500" stroke-linecap="round"/>`),
  secreto: solid('M19 6h10l-2 24h-6z M24 35a5 5 0 1 1 0 10a5 5 0 1 1 0-10z'),
  llave: solid('M17 14a10 10 0 1 1-.1 0z M16 20a4 4 0 1 0 .1 0z M25 21h18v13h-6v-7h-3v5h-5v-5h-4z'),
  saltar: solid('M18 40V23H9L24 7l15 16h-9v17z'),
  menu: solid('M9 9h30v7H9z M9 21h30v7H9z M9 33h30v7H9z'),
  atras: solid('M22 9L7 24l15 15v-9h19V18H22z'),
};
