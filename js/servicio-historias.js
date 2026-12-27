/** Creador de historias ilustradas. Servicio 'historias' (usa la IA y CeltigorPixel). */
(function (global) {
  'use strict';
  const GENRES = ['Aventura', 'Fantasía', 'Ciencia ficción', 'Misterio', 'Terror suave', 'Comedia', 'Ciberpunk'];
  let app;

  function open({ h, win, face, ai, store, save }) {
    if (app?.el.isConnected) return app.focus();
    const W = app = win('Historias', 520, 600), view = h('div', { className: 'cuento' });
    const button = (t, f) => h('button', { textContent: t, onclick: f });
    const saved = () => store.historias ||= [];
    const { look, places } = global.CeltigorPixel;

    const people = h('textarea', { placeholder: 'Un personaje por línea. Ejemplo:\nLía: maga de pelo rojo y capa azul\nBit: robot curioso de color verde', ariaLabel: 'Personajes', rows: 4 });
    const plot = h('textarea', { placeholder: 'Trama: buscan un cristal perdido en una ciudad de noche…', ariaLabel: 'Trama', rows: 3 });
    const genre = h('select', { ariaLabel: 'Género' }, ...GENRES.map(g => new Option(g)));
    const count = h('select', { ariaLabel: 'Número de escenas' }, ...[3, 4, 5].map(n => new Option(n + ' escenas', n)));
    const status = h('p');
    let busy = false;

    // Lugares que se reconocen por las palabras del texto
    const HINTS = { casa: /casa|habitaci|biblioteca|despacho|mansi[oó]n|comisar|oficina|hotel|taberna/, ciudad: /ciudad|calle|callej|barrio|puerto|plaza/, cueva: /cueva|s[oó]tano|t[uú]nel|cripta|caverna|alcantarilla/, playa: /playa|costa|acantilado|\bmar\b/, bosque: /bosque|[aá]rbol|pantano/, castillo: /castillo|torre|abad[ií]a|fortaleza/, laboratorio: /laboratorio|hospital/, desierto: /desierto/, montaña: /monta[ñn]a|cumbre/, espacio: /espacio|nave|planeta/ };
    const placeOf = text => places.find(p => text.includes(p)) || Object.keys(HINTS).find(p => HINTS[p].test(text));

    // Lee la historia aunque el modelo no respete del todo el formato o se corte a medias
    function parse(raw, cast, total) {
      const clean = raw.replace(/[*#`]/g, '');
      const field = (block, name) => block.match(new RegExp(`^\\s*${name}\\s*:[ \\t]*(.+)$`, 'im'))?.[1].trim();
      let blocks = clean.split(/^\s*-*\s*ESCENA\b.*$/im).slice(1);
      if (!blocks.length) blocks = clean.split(/\n\s*\n/).filter(b => b.trim().length > 60);
      let last = 'ciudad';
      const escenas = blocks.map(b => {
        const texto = (b.match(/TEXTO\s*:\s*([\s\S]+)/i)?.[1] ?? b.replace(/^\s*(T[IÍ]TULO|LUGAR|MOMENTO|PERSONAJES)\s*:.*$/gim, '')).replace(/\s+/g, ' ').trim();
        const lower = texto.toLowerCase();
        const lugar = last = placeOf((field(b, 'LUGAR') || '').toLowerCase()) || placeOf(lower) || last;
        const when = (field(b, 'MOMENTO') || lower).toLowerCase().replace('día', 'dia');
        const who = (field(b, 'PERSONAJES') || lower).toLowerCase();
        return { texto, lugar, momento: ['noche', 'atardecer', 'dia'].find(m => when.includes(m)) || 'noche', personajes: cast.filter(c => who.includes(c.name.toLowerCase())).map(c => c.name) };
      }).filter(e => e.texto.length > 20).slice(0, total);
      return { titulo: field(clean, 'T[IÍ]TULO'), escenas };
    }

    async function write(cast, total) {
      const system = `Eres un narrador. Escribes en castellano historias aptas para todos los públicos. Usa EXACTAMENTE este formato, sin JSON:
TITULO: el título
ESCENA
LUGAR: uno de: ${places.join(', ')}
MOMENTO: dia, atardecer o noche
PERSONAJES: nombres presentes
TEXTO: 3 o 4 frases
Repite el bloque ESCENA hasta tener exactamente ${total} escenas, con principio, nudo y final. No añadas nada más.`;
      const user = `Género: ${genre.value}.\nPersonajes:\n${cast.map(c => `- ${c.name}: ${c.text}`).join('\n')}\nTrama: ${plot.value.trim() || 'libre'}`;
      for (let attempt = 1; attempt <= 2; attempt++) {
        const raw = await ai([{ role: 'system', content: system }, { role: 'user', content: user.slice(0, 3000) }],
          x => { status.textContent = `Escribiendo… ${x.length} caracteres`; }, { temperature: .8, max_tokens: 1400, frequency_penalty: .4 });
        const story = parse(raw, cast, total);
        if (story.escenas.length) return story;
        console.warn('Historia no válida:', raw);
      }
      throw Error('La IA no ha devuelto escenas. Prueba otra vez o elige otro modelo.');
    }

    const readCast = () => people.value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 6).map((line, i) => {
        const [name, ...rest] = line.split(':'), text = rest.join(':').trim() || line;
        return { name: name.trim(), text, ...look(`${name} ${text}`, i) };
      });

    const decisions = h('select', { ariaLabel: 'Longitud del librojuego' }, ...[[3, 'corto'], [5, 'medio'], [7, 'largo']].map(([n, t]) => new Option(`Libro ${t} (${n} decisiones)`, n)));
    const gamebook = global.CeltigorLibrojuego.create({ h, view, ai, face, store, save, parse, sharp, places, back: () => form() });
    function startBook() {
      if (busy) return;
      const cast = readCast();
      if (!cast.length) { status.textContent = 'Describe al menos un personaje: el primero serás tú.'; return; }
      gamebook.start({ cast, genre: genre.value, plot: plot.value.trim(), length: Number(decisions.value) }, status);
    }

    async function create() {
      if (busy) return;
      const cast = readCast();
      if (!cast.length) { status.textContent = 'Describe al menos un personaje.'; return; }
      busy = true; face.mood('pensando');
      let painter;
      try {
        status.textContent = 'Preparando los pinceles…';
        painter = await global.CeltigorPixel.renderer();
        status.textContent = 'Escribiendo… (la primera vez se carga el modelo)';
        const story = await write(cast, Number(count.value)), scenes = [];
        for (const [i, s] of story.escenas.slice(0, 5).entries()) {
          status.textContent = `Dibujando escena ${i + 1}…`;
          const named = (Array.isArray(s.personajes) ? s.personajes : []).map(n => String(n).toLowerCase());
          const present = cast.filter(c => named.includes(c.name.toLowerCase()));
          scenes.push({ text: String(s.texto || ''), image: await painter.paint(s, present.length ? present : cast, i) });
        }
        const done = { title: String(story.titulo || 'Sin título'), scenes };
        saved().unshift(done); saved().splice(10); save();
        status.textContent = '';
        if (W.el.isConnected) show(done);
      } catch (e) { status.textContent = 'No he podido crearla: ' + e.message; }
      finally { painter?.dispose(); busy = false; face.mood('neutral'); }
    }

    // Amplía sin suavizado para que cada píxel quede nítido (se guarda la imagen pequeña)
    function sharp(src, label) {
      const canvas = h('canvas', { width: 960, height: 540, ariaLabel: label }), img = new Image();
      img.onload = () => { const x = canvas.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, 960, 540); };
      img.src = src;
      return canvas;
    }

    function show(story) {
      view.replaceChildren(h('div', { className: 'bar' }, button('← Nueva historia', form), button('⏹ Callar', () => face.stop())), h('h3', { textContent: story.title }),
        ...story.scenes.map((s, i) => h('figure', {}, sharp(s.image, `Escena ${i + 1}`), h('figcaption', { textContent: s.text }),
          button('🔊 Narrar', () => { face.stop(); face.say(s.text, true); }))));
      view.scrollTop = 0;
    }

    function form() {
      face.stop();
      view.replaceChildren(people, plot, h('div', { className: 'bar' }, genre, count, button('✨ Crear historia', create)),
        h('div', { className: 'bar' }, decisions, button('📕 Librojuego: tú decides', startBook)), status,
        ...(gamebook.shelf().length ? [h('b', { textContent: 'Tus librojuegos' }), ...gamebook.shelf()] : []),
        ...(saved().length ? [h('b', { textContent: 'Tus historias' })] : []),
        ...saved().map((s, i) => h('div', { className: 'bar' }, button('📖 ' + s.title, () => show(s)), button('✕', () => { saved().splice(i, 1); save(); form(); }))));
    }

    W.body.append(view);
    form();
  }

  global.CeltigorMain.registerService('historias', {
    meta: { kind: 'app', title: 'Historias', icon: '📖' },
    async call(action, { host }) { if (action === 'abrir') open(host); },
  });
})(window);
