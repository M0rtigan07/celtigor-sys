/** Librojuego «tú decides»: la IA escribe cada página según tu elección. Lo usa el servicio de historias. */
(function (global) {
  'use strict';
  const rnd = n => Math.random() * n | 0;

  // ctx: { h, view, ai, face, store, save, parse, sharp, places, back, open }
  function create(ctx) {
    const { h, view, ai, face, store, save, parse, sharp, places, back } = ctx;
    const books = () => store.libros ||= [];
    const button = (t, f) => h('button', { textContent: t, onclick: f });
    let busy = false, turn = 0;

    // Pide a la IA la página que sigue al recorrido actual
    async function write(book, trail, status) {
      const hero = book.cast[0].name, depth = trail.length, final = depth >= book.length;
      const history = trail.map((n, i) => {
        const p = book.pages[n], next = trail[i + 1];
        const chosen = p.options.find(o => o.to === next)?.label || (i === trail.length - 1 && book.pending);
        return `- ${p.text.slice(0, 260)}${chosen ? ` → Decidiste: ${chosen}` : ''}`;
      }).join('\n').slice(-2600);
      const system = `Escribes en castellano un librojuego de «elige tu propia aventura», apto para todos los públicos. Narras en segunda persona y presente: el lector es ${hero}. Usa EXACTAMENTE este formato, sin JSON:
${depth === 0 ? 'TITULO: título del libro\n' : ''}LUGAR: uno de: ${places.join(', ')}
MOMENTO: dia, atardecer o noche
PERSONAJES: nombres presentes
TEXTO: de 4 a 6 frases
${final ? 'FIN: bueno o malo\nEsta es la ÚLTIMA página: resuelve la aventura y no des opciones.' : 'OPCION1: una acción concreta\nOPCION2: otra acción distinta y arriesgada\nEl texto termina justo antes de decidir.'}`;
      const user = `Género: ${book.genre}.\nPersonajes:\n${book.cast.map(c => `- ${c.name}: ${c.text}`).join('\n')}\nTrama: ${book.plot || 'libre'}\n${history ? `Lo ocurrido:\n${history}\nEscribe la página siguiente, con las consecuencias de la última decisión.` : 'Escribe la primera página.'}`;
      for (let attempt = 1; attempt <= 2; attempt++) {
        const raw = (await ai([{ role: 'system', content: system }, { role: 'user', content: user.slice(0, 3800) }],
          x => { status.textContent = `Escribiendo la página… ${x.length} caracteres`; }, { temperature: .85, max_tokens: 600, frequency_penalty: .4 })).replace(/[*#`]/g, '');
        const labels = [...raw.matchAll(/^\s*(?:OPCI[OÓ]N\s*\w?\s*[:.)-]|[A-C1-3]\s*[).:-])\s*(.+)$/gim)].map(m => m[1].trim()).slice(0, 3);
        const fin = raw.match(/^\s*FIN\b\s*:?\s*(\w*)/im);
        const body = raw.replace(/^\s*(?:OPCI[OÓ]N|FIN\b|[A-C1-3]\s*[).:-]).*$/gim, '');
        const story = parse('ESCENA\n' + body.replace(/^\s*T[IÍ]TULO\s*:.*$/im, ''), book.cast, 1), scene = story.escenas[0];
        if (!scene) { console.warn('Página no válida:', raw); continue; }
        const end = final || (fin && depth >= 2 && labels.length < 2) ? (/mal/i.test(fin?.[1] || '') ? 'malo' : 'bueno') : null;
        if (!end && labels.length < 2 && attempt === 1) continue;
        while (!end && labels.length < 2) labels.push(['Avanzar con cautela', 'Detenerte a investigar'][labels.length]);
        return { title: raw.match(/^\s*T[IÍ]TULO\s*:\s*(.+)$/im)?.[1].trim(), text: scene.texto, lugar: scene.lugar, momento: scene.momento, who: scene.personajes, end, options: end ? [] : labels };
      }
      throw Error('La IA no ha devuelto una página válida. Prueba otra vez.');
    }

    // Numeración salteada, como en los librojuegos en papel
    function freeNumber(book) {
      const used = new Set(Object.values(book.pages).flatMap(p => [p.n, ...p.options.map(o => o.to)]));
      let n; do n = 2 + rnd(180); while (used.has(n));
      return n;
    }
    function addPage(book, n, page) {
      book.pages[n] = { ...page, n, options: [] };
      for (const label of page.options) book.pages[n].options.push({ label, to: freeNumber(book) });
    }

    async function choose(book, option, status) {
      if (busy) return;
      busy = true; face.stop();
      const id = ++turn;
      try {
        if (!book.pages[option.to]) {
          face.mood('pensando');
          status.textContent = 'Pasando la página…';
          book.pending = option.label;
          const page = await write(book, book.trail, status);
          delete book.pending;
          addPage(book, option.to, page);
        }
        book.trail.push(option.to);
        const page = book.pages[option.to];
        if (page.end && !book.ends.includes(page.n)) book.ends.push(page.n);
        save();
        if (id !== turn || !status.isConnected) return;
        await show(book);
        if (page.end) { face.stop(); face.say(page.end === 'bueno' ? '[sorpresa] Has sobrevivido. No me lo esperaba.' : '[risa] Ja ja. Final trágico. Muy de libro.', true); }
      } catch (e) { status.textContent = 'No he podido pasar la página: ' + e.message; }
      finally { busy = false; face.mood('neutral'); }
    }

    async function show(book) {
      const page = book.pages[book.trail.at(-1)], status = h('p');
      const painter = await global.CeltigorPixel.renderer();
      const present = book.cast.filter(c => page.who.includes(c.name) || c === book.cast[0]);
      const image = await painter.paint({ lugar: page.lugar, momento: page.momento, texto: page.text }, present, page.n);
      painter.dispose();
      const back1 = button(`🔖 Volver atrás (${book.marks})`, () => { if (busy || !book.marks || book.trail.length < 2) return; book.trail.pop(); book.marks--; save(); face.stop(); show(book); });
      back1.disabled = !book.marks || book.trail.length < 2;
      view.replaceChildren(
        h('div', { className: 'bar' }, button('📕 Cerrar libro', () => { turn++; back(); }), back1, button('⏹ Callar', () => face.stop())),
        h('h3', { textContent: book.title }),
        h('div', { className: 'pagina-num', textContent: `— ${page.n} —` }),
        h('figure', {}, sharp(image, `Página ${page.n}`), h('figcaption', { textContent: page.text }), button('🔊 Narrar', () => { face.stop(); face.say([page.text, ...page.options.map((o, i) => `Opción ${i + 1}: ${o.label}.`)].join(' '), true); })),
        ...(page.end
          ? [h('p', { className: 'fin', textContent: page.end === 'bueno' ? '🏆 FIN' : '💀 FIN' }), h('p', { textContent: `Finales descubiertos: ${book.ends.length}. Las decisiones que no tomaste esconden otros.` }),
            button('🔁 Empezar de nuevo', () => { book.trail = [1]; book.marks = 2; save(); show(book); })]
          : page.options.map(o => h('button', { className: 'opcion', onclick: () => choose(book, o, status) }, h('span', { textContent: o.label }), h('small', { textContent: `pasa a la página ${o.to}${book.pages[o.to] ? ' ✓' : ''}` })))),
        status);
      view.scrollTop = 0;
    }

    async function start({ cast, genre, plot, length }, status) {
      if (busy) return;
      busy = true; face.mood('pensando'); face.stop();
      const id = ++turn;
      try {
        status.textContent = 'Abriendo el libro… (la primera vez se carga el modelo)';
        const book = { cast, genre, plot, length, pages: {}, trail: [], marks: 2, ends: [] };
        const page = await write(book, [], status);
        book.title = page.title || `La aventura de ${cast[0].name}`;
        addPage(book, 1, page); book.trail = [1];
        books().unshift(book); books().splice(5); save();
        if (id === turn && status.isConnected) await show(book);
      } catch (e) { status.textContent = 'No he podido empezar el libro: ' + e.message; }
      finally { busy = false; face.mood('neutral'); }
    }

    const shelf = () => books().map((b, i) => h('div', { className: 'bar' },
      button(`📕 ${b.title} (pág. ${b.trail.at(-1)}, finales: ${b.ends.length})`, () => show(b)), button('✕', () => { books().splice(i, 1); save(); back(); })));

    return { start, shelf };
  }

  global.CeltigorLibrojuego = { create };
})(window);
