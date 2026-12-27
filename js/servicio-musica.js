/** Reproductor de música con Jamendo: espectro, géneros y listas. Servicio 'musica'. */
(function (global) {
  'use strict';
  const main = global.CeltigorMain;
  main.createHttpService('jamendo', new URL('api/', location.href).href, { timeoutMs: 15000 });
  const GENRES = ['rock', 'pop', 'electronic', 'jazz', 'classical', 'hiphop', 'metal', 'ambient', 'lofi', 'reggae', 'blues', 'folk', 'latin', 'soundtrack'];
  const mmss = s => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
  let app;

  function open({ h, win, store, save }) {
    if (app?.el.isConnected) return app.focus();
    const W = app = win('CeltAmp', 460, 600);
    const data = () => store.musica ||= { queue: [], saved: {}, volume: .8 };
    const button = (t, f, label) => h('button', { textContent: t, onclick: f, title: label || t, ariaLabel: label || t });
    const queue = () => data().queue;

    // ---- Audio ----
    let audio, ctx, analyser, current = -1, shuffle = false, repeat = false, simulated = false, mode = 0;
    function makeAudio(cors) {
      const a = new Audio();
      a.volume = data().volume;
      if (cors) {
        a.crossOrigin = 'anonymous';
        ctx ||= new AudioContext();
        analyser ||= ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaElementSource(a).connect(analyser).connect(ctx.destination);
      }
      a.onended = () => step(1, true);
      a.ontimeupdate = () => {
        time.textContent = `${mmss(a.currentTime)} / ${mmss(a.duration || queue()[current]?.duration)}`;
        if (a.duration) seek.value = a.currentTime / a.duration * 1000;
      };
      // Si el servidor de audio no permite analizar el sonido, se reproduce sin análisis
      a.onerror = () => {
        if (a !== audio || !a.src) return;
        if (!simulated) { simulated = true; a.pause(); audio = makeAudio(false); play(current); }
        else info.textContent = 'No se puede reproducir esta pista.';
      };
      return a;
    }
    function play(i) {
      const t = queue()[i];
      if (!t) return;
      current = i;
      audio ||= makeAudio(true);
      ctx?.resume();
      audio.src = t.audio;
      audio.play().catch(() => { });
      marquee.textContent = `${i + 1}. ${t.artist_name} — ${t.name}`;
      cover.src = t.image; cover.hidden = !t.image;
      link.href = t.shareurl || 'https://www.jamendo.com'; link.hidden = false;
      info.textContent = simulated ? 'Espectro simulado: esta fuente no permite analizar el audio.' : '';
      draw();
    }
    function step(dir, auto) {
      const n = queue().length;
      if (!n) return;
      if (auto && !repeat && !shuffle && current === n - 1) return;
      play(shuffle ? Math.random() * n | 0 : (current + dir + n) % n);
    }
    const resume = () => { if (current < 0) return play(0); ctx?.resume(); audio.play().catch(() => { }); };
    const stop = () => { if (audio) { audio.pause(); audio.currentTime = 0; } };

    // ---- Interfaz ----
    const marquee = h('span', { textContent: 'CeltAmp listo. Elige un género y pulsa Cargar.' }), time = h('b', { textContent: '0:00 / 0:00' }), info = h('small');
    const cover = h('img', { alt: 'Carátula', hidden: true }), canvas = h('canvas', { width: 420, height: 110, ariaLabel: 'Espectro. Pulsa para cambiar el modo', onclick: () => mode = (mode + 1) % 3 });
    const link = h('a', { textContent: 'Ver en Jamendo', target: '_blank', rel: 'noopener', hidden: true });
    const seek = h('input', { type: 'range', min: 0, max: 1000, value: 0, ariaLabel: 'Posición', oninput: () => { if (audio?.duration) audio.currentTime = seek.value / 1000 * audio.duration; } });
    const volume = h('input', { type: 'range', min: 0, max: 1, step: .05, value: data().volume, ariaLabel: 'Volumen', oninput: () => { data().volume = Number(volume.value); if (audio) audio.volume = data().volume; save(); } });
    const toggle = (icon, label, get, set) => { const b = button(icon, () => { set(!get()); b.classList.toggle('on', get()); }, label); return b; };

    const genre = h('select', { ariaLabel: 'Género' }, ...GENRES.map(g => new Option(g)));
    const text = h('input', { placeholder: 'o artista, título…', ariaLabel: 'Buscar' });
    const amount = h('select', { ariaLabel: 'Número de pistas' }, ...[10, 20, 50, 100, 200].map(n => new Option(n + ' pistas', n)));
    amount.value = 20;
    async function load(append) {
      const q = text.value.trim();
      info.textContent = 'Buscando…';
      try {
        const res = await main.call('jamendo', 'jamendo', { query: q ? { search: q, limit: amount.value } : { fuzzytags: genre.value, order: 'popularity_total', limit: amount.value } });
        if (!W.el.isConnected) return;
        const found = res.results.map(({ id, name, artist_name, duration, audio, image, shareurl }) => ({ id, name, artist_name, duration, audio, image, shareurl }));
        if (!found.length) { info.textContent = 'No hay resultados.'; return; }
        if (append) data().queue = [...queue(), ...found.filter(f => !queue().some(t => t.id === f.id))];
        else { stop(); data().queue = found; current = -1; }
        save(); draw();
        info.textContent = `${found.length} pistas encontradas.`;
      } catch (e) { info.textContent = 'No he podido buscar: ' + e.message; }
    }
    text.onkeydown = e => { if (e.key === 'Enter') load(); };

    const list = h('div', { className: 'lista' });
    function move(i, d) {
      const q = queue(), j = i + d;
      if (j < 0 || j >= q.length) return;
      [q[i], q[j]] = [q[j], q[i]];
      if (current === i) current = j; else if (current === j) current = i;
      save(); draw();
    }
    function remove(i) {
      queue().splice(i, 1);
      if (i === current) { stop(); current = -1; } else if (i < current) current--;
      save(); draw();
    }
    function draw() {
      list.replaceChildren(...queue().map((t, i) => h('div', { className: 'pista' + (i === current ? ' activa' : '') },
        button(`${i + 1}. ${t.artist_name} — ${t.name}`, () => play(i)), h('small', { textContent: mmss(t.duration) }),
        button('▲', () => move(i, -1), 'Subir'), button('▼', () => move(i, 1), 'Bajar'), button('✕', () => remove(i), 'Quitar'))));
    }

    const listName = h('input', { placeholder: 'Nombre de la lista', ariaLabel: 'Nombre de la lista' });
    const saved = h('select', { ariaLabel: 'Listas guardadas' });
    const fill = () => saved.replaceChildren(...Object.keys(data().saved).map(n => new Option(n)));
    const keep = () => { const n = listName.value.trim(); if (!n || !queue().length) { info.textContent = 'Pon un nombre y carga alguna pista.'; return; } data().saved[n] = [...queue()]; save(); fill(); saved.value = n; info.textContent = 'Lista guardada.'; };
    const load1 = () => { const l = data().saved[saved.value]; if (!l) return; stop(); data().queue = [...l]; current = -1; save(); draw(); };

    W.body.append(h('div', { className: 'amp' },
      h('div', { className: 'lcd' }, h('div', { className: 'marquesina' }, marquee), time),
      h('div', { className: 'visor' }, cover, canvas), seek,
      h('div', { className: 'bar' }, button('⏮', () => step(-1), 'Anterior'), button('▶', resume, 'Reproducir'), button('⏸', () => audio?.pause(), 'Pausa'), button('⏹', stop, 'Parar'), button('⏭', () => step(1), 'Siguiente'),
        toggle('🔀', 'Aleatorio', () => shuffle, v => shuffle = v), toggle('🔁', 'Repetir lista', () => repeat, v => repeat = v), h('label', {}, '🔊', volume)),
      h('div', { className: 'bar' }, genre, text, amount, button('Cargar', () => load()), button('Añadir', () => load(true))),
      info, list,
      h('div', { className: 'bar' }, listName, button('Guardar', keep), saved, button('Abrir', load1), button('Borrar lista', () => { delete data().saved[saved.value]; save(); fill(); }), button('Vaciar', () => { stop(); data().queue = []; current = -1; save(); draw(); })),
      h('small', {}, 'Música de Jamendo, con la licencia de cada artista. ', link)));
    fill(); draw();

    // ---- Animación ----
    const g = canvas.getContext('2d'), freq = new Uint8Array(128), wave = new Uint8Array(128), peaks = Array(40).fill(0);
    function frame(now) {
      if (!W.el.isConnected) { audio?.pause(); if (audio) audio.removeAttribute('src'); ctx?.close(); return; }
      requestAnimationFrame(frame);
      const playing = audio && !audio.paused;
      if (simulated || !analyser) {
        for (let i = 0; i < 128; i++) {
          freq[i] = playing ? Math.max(0, (Math.sin(now / 90 + i * .7) + Math.sin(now / 237 + i * .23) + 2) * 55 * (1 - i / 160)) : 0;
          wave[i] = 128 + (playing ? Math.sin(now / 60 + i / 5) * 40 : 0);
        }
      } else { analyser.getByteFrequencyData(freq); analyser.getByteTimeDomainData(wave); }
      const bass = (freq[1] + freq[2] + freq[3] + freq[4]) / 1020;
      g.clearRect(0, 0, 420, 110);
      if (mode === 0) for (let i = 0; i < 40; i++) {
        const v = freq[i * 2] / 255 * 100;
        peaks[i] = Math.max(v, peaks[i] - 1.2);
        g.fillStyle = `hsl(${190 + i * 3.5},100%,60%)`; g.fillRect(i * 10.5, 110 - v, 8, v);
        g.fillStyle = '#fff'; g.fillRect(i * 10.5, 108 - peaks[i], 8, 2);
      } else if (mode === 1) {
        g.strokeStyle = '#00e5ff'; g.lineWidth = 2; g.beginPath();
        wave.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](i * 420 / 127, v / 255 * 110));
        g.stroke();
      } else for (let i = 0; i < 6; i++) {
        g.strokeStyle = `hsla(${190 + i * 25},100%,60%,${.25 + freq[i * 8] / 340})`; g.lineWidth = 3; g.beginPath();
        g.arc(210, 55, 8 + i * 9 + freq[i * 8] / 16, 0, 7); g.stroke();
      }
      cover.style.transform = `scale(${1 + (playing ? bass * .12 : 0)})`;
      W.el.style.boxShadow = `0 0 ${18 + (playing ? bass * 40 : 0)}px #00e5ff88`;
    }
    requestAnimationFrame(frame);
  }

  main.registerService('musica', {
    meta: { kind: 'app', title: 'Música', icon: '🎵' },
    async call(action, { host }) { if (action === 'abrir') open(host); },
  });
})(window);
