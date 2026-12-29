/** Modo ligero para móviles. En escritorio no cambia nada. Se carga antes que el resto.
 *  Para forzarlo: localStorage['celtigor-perf'] = 'ligero' | 'alto' */
(function (global) {
  'use strict';
  let saved = null;
  try { saved = localStorage.getItem('celtigor-perf'); } catch (e) { }
  const phone = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
  const lite = saved ? saved === 'ligero' : phone;

  global.CeltigorPerf = {
    lite,
    faceSize: lite ? 360 : 750,
    frameMs: lite ? 38 : 0, // unos 25 fotogramas por segundo en móvil
    model: lite ? 'Llama-3.2-1B-Instruct-q4f16_1-MLC' : null,
    // ¿Se ve el rostro? Si está minimizado (o tapado, en móvil) no se dibuja
    covered(el) {
      if (!el.offsetParent) return true;
      if (!lite) return false;
      const own = el.closest('.win');
      return [...document.querySelectorAll('.win')].some(w => w !== own && w.offsetParent && +w.style.zIndex > +own.style.zIndex);
    },
  };
  if (!lite) return;
  document.documentElement.classList.add('lite');
  // En táctil, un toque abre los iconos (sin abrirlos dos veces con el doble toque)
  addEventListener('dblclick', e => { if (e.isTrusted && e.target.closest('.ic')) e.stopPropagation(); }, true);
  addEventListener('click', e => {
    const icon = e.target.closest('.ic');
    if (icon && e.detail < 2) icon.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  });
})(window);
