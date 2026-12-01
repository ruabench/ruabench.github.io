/* Rondo preview — colour roles shared by CSS and canvas. Canvas code reads the CSS custom properties
   once, so a theme only has to be defined in css/site.css. */
(() => {
  'use strict';
  const cs = getComputedStyle(document.documentElement);
  const probe = document.createElement('canvas').getContext('2d');
  const rgb = {};
  const read = name => {
    probe.fillStyle = '#000'; probe.fillStyle = cs.getPropertyValue('--' + name).trim() || '#fff';
    const v = probe.fillStyle;                       // normalised to #rrggbb by the canvas
    return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
  };
  for (const n of ['ink', 'time', 'ok', 'miss', 'alt', 'info', 'night', 'tile']) rgb[n] = read(n);
  const c = (name, a = 1) => { const [r, g, b] = rgb[name]; return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`; };
  window.RondoTheme = { c, rgb };
})();
