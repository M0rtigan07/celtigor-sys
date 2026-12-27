/** Cine con TMDB: búsquedas, fichas, personas y listas. Servicio 'cine' de CeltigorMain. */
(function (global) {
  'use strict';
  const main = global.CeltigorMain;
  main.createHttpService('tmdb', new URL('api/', location.href).href, { timeoutMs: 12000 });
  const IMG = 'https://image.tmdb.org/t/p/';
  let app;

  function open({ h, win, face, store, save }) {
    if (app?.el.isConnected) return app.focus();
    const W = app = win('Cine', 600, 580), view = h('div', { className: 'cine' });
    const data = () => store.cine ||= { pend: {}, seen: {} };
    const button = (t, f) => h('button', { textContent: t, onclick: f });
    const say = t => { face.stop(); face.say(t, !face.muted()); };
    delete data().key; save(); // borra la clave guardada por versiones anteriores
    let turn = 0, back = () => discover();

    // La clave vive en el servidor: se consulta a través de /api/tmdb
    const tmdb = (path, query = {}) => main.call('tmdb', 'tmdb', { query: { path, language: 'es-ES', region: 'ES', ...query } });
    // Pinta una pantalla asíncrona y descarta respuestas que lleguen tarde
    async function show(load, render) {
      const id = ++turn;
      view.replaceChildren(h('p', { textContent: 'Cargando…' }));
      try {
        const result = await load();
        if (id !== turn) return;
        view.replaceChildren(...[render(result)].flat());
        view.scrollTop = 0;
      } catch (e) {
        if (id !== turn) return;
        view.replaceChildren(h('p', { textContent: 'No he podido consultar TMDB: ' + e.message }));
      }
    }
    const image = (path, size, alt) => path
      ? h('img', { src: IMG + size + path, alt, loading: 'lazy' })
      : h('div', { className: 'sin', textContent: '🎞️' });
    const year = m => (m.release_date || '').slice(0, 4);
    const card = (path, title, sub, onclick) => h('button', { className: 'card', onclick }, image(path, 'w185', title), h('b', { textContent: title }), h('small', { textContent: sub }));
    const movieCard = m => card(m.poster_path, m.title, year(m) + (m.vote_average ? ` · ★ ${m.vote_average.toFixed(1)}` : ''), () => movie(m.id));
    const personCard = (p, sub) => card(p.profile_path, p.name, sub, () => person(p.id));
    const grid = cards => cards.length ? h('div', { className: 'rejilla' }, ...cards) : h('p', { textContent: 'No hay resultados.' });
    const title = t => h('h3', { textContent: t });

    function discover() {
      back = discover;
      show(() => Promise.all([tmdb('movie/now_playing'), tmdb('movie/popular')]),
        ([now, popular]) => [title('En cines'), grid(now.results.slice(0, 8).map(movieCard)), title('Populares'), grid(popular.results.slice(0, 12).map(movieCard))]);
    }
    function search(text) {
      back = () => search(text);
      show(() => tmdb('search/multi', { query: text, include_adult: false }), r => [
        title(`Resultados de “${text}”`),
        grid(r.results.filter(x => x.media_type !== 'tv').map(x => x.media_type === 'person' ? personCard(x, x.known_for_department === 'Directing' ? 'Dirección' : 'Persona') : movieCard(x)))]);
    }

    function toggle(list, m) {
      const d = data(), other = list === 'pend' ? 'seen' : 'pend';
      if (d[list][m.id]) delete d[list][m.id];
      else {
        d[list][m.id] = { id: m.id, title: m.title, poster_path: m.poster_path, release_date: m.release_date, vote_average: m.vote_average, stars: 0 };
        delete d[other][m.id];
        say(list === 'seen' ? '[sarcasmo] Vista. Espero que no te durmieras.' : '[feliz] Apuntada. Algún día la verás.');
      }
      save();
    }

    function movie(id) {
      show(() => tmdb('movie/' + id, { append_to_response: 'credits' }), m => {
        const actions = h('div', { className: 'bar' });
        const draw = () => {
          const d = data(), seen = d.seen[m.id];
          actions.replaceChildren(
            button(d.pend[m.id] ? '✓ En pendientes' : '➕ Pendiente', () => { toggle('pend', m); draw(); }),
            button(seen ? '✓ Vista' : '👁 Marcar vista', () => { toggle('seen', m); draw(); }),
            ...(seen ? [1, 2, 3, 4, 5].map(n => button(n <= seen.stars ? '★' : '☆', () => { seen.stars = n; save(); draw(); })) : []));
        };
        draw();
        const directors = m.credits.crew.filter(p => p.job === 'Director');
        return [button('← Volver', back),
          h('div', { className: 'ficha' }, image(m.poster_path, 'w342', m.title), h('div', {},
            h('h3', { textContent: m.title }),
            h('p', { textContent: [year(m), m.runtime && m.runtime + ' min', m.genres.map(g => g.name).join(', '), m.vote_average && '★ ' + m.vote_average.toFixed(1)].filter(Boolean).join(' · ') }),
            actions, h('p', { textContent: m.overview || 'Sin sinopsis en castellano.' }))),
          title('Dirección'), grid(directors.map(p => personCard(p, 'Dirección'))),
          title('Reparto'), grid(m.credits.cast.slice(0, 12).map(p => personCard(p, p.character || '')))];
      });
    }

    function person(id) {
      show(() => tmdb('person/' + id, { append_to_response: 'movie_credits' }), p => {
        const films = list => [...new Map(list.map(m => [m.id, m])).values()].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).slice(0, 20);
        const directed = films(p.movie_credits.crew.filter(m => m.job === 'Director')), acted = films(p.movie_credits.cast);
        return [button('← Volver', back),
          h('div', { className: 'ficha' }, image(p.profile_path, 'w342', p.name), h('div', {},
            h('h3', { textContent: p.name }),
            h('p', { textContent: [p.birthday, p.place_of_birth].filter(Boolean).join(' · ') }),
            h('p', { textContent: p.biography || 'Sin biografía en castellano.' }))),
          ...(directed.length ? [title('Como director'), grid(directed.map(movieCard))] : []),
          ...(acted.length ? [title('Como intérprete'), grid(acted.map(movieCard))] : [])];
      });
    }

    function myList(key, label) {
      turn++;
      back = () => myList(key, label);
      const items = Object.values(data()[key]);
      view.replaceChildren(title(`${label} (${items.length})`), grid(items.map(m => card(m.poster_path, m.title, year(m) + (m.stars ? ' · ' + '★'.repeat(m.stars) : ''), () => movie(m.id)))));
    }

    const query = h('input', { placeholder: 'Película, actor o director', ariaLabel: 'Buscar' });
    const go = () => { const t = query.value.trim(); if (t) search(t); };
    query.onkeydown = e => { if (e.key === 'Enter') go(); };
    W.body.append(
      h('div', { className: 'bar' }, query, button('🔍', go)),
      h('div', { className: 'bar' }, button('Descubrir', discover), button('Pendientes', () => myList('pend', 'Pendientes')), button('Vistas', () => myList('seen', 'Vistas'))),
      view,
      h('small', { textContent: 'This product uses the TMDB API but is not endorsed or certified by TMDB. Datos e imágenes de TMDB.' }));
    discover();
  }

  main.registerService('cine', {
    meta: { kind: 'app', title: 'Cine', icon: '🎬' },
    async call(action, { host }) { if (action === 'abrir') open(host); },
  });
})(window);
