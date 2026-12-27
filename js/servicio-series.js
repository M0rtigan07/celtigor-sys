/** Series con TMDB: fichas, temporadas, episodios vistos y listas. Servicio 'series'.
 *  Usa el servicio 'tmdb' y la clave guardada por el módulo de cine. */
(function (global) {
  'use strict';
  const main = global.CeltigorMain;
  const IMG = 'https://image.tmdb.org/t/p/';
  let app;

  function open({ h, win, face, store, save }) {
    if (app?.el.isConnected) return app.focus();
    const W = app = win('Series', 600, 580), view = h('div', { className: 'cine series' });
    const mine = () => store.series ||= {};
    const button = (t, f) => h('button', { textContent: t, onclick: f });
    const say = t => { face.stop(); face.say(t, !face.muted()); };
    let turn = 0, back = () => discover();

    // La clave vive en el servidor: se consulta a través de /api/tmdb
    const tmdb = (path, query = {}) => main.call('tmdb', 'tmdb', { query: { path, language: 'es-ES', ...query } });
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

    // ---- Progreso ----
    // De cada serie se guarda cuántos episodios se han emitido por temporada
    function meta(s) {
      const last = s.last_episode_to_air;
      return {
        id: s.id, name: s.name, poster_path: s.poster_path, ended: ['Ended', 'Canceled'].includes(s.status),
        seasons: s.seasons.filter(t => t.season_number > 0 && t.episode_count).map(t => ({
          n: t.season_number,
          aired: !last || t.season_number > last.season_number ? 0 : t.season_number < last.season_number ? t.episode_count : Math.min(t.episode_count, last.episode_number),
        })),
      };
    }
    const count = e => Object.keys(e.seen).length;
    function nextEpisode(e) {
      for (const t of e.seasons) for (let i = 1; i <= t.aired; i++) if (!e.seen[`${t.n}:${i}`]) return { s: t.n, e: i };
      return null;
    }
    const state = e => !count(e) ? 'pend' : nextEpisode(e) ? 'watching' : 'done';
    const label = e => {
      const next = nextEpisode(e);
      if (!count(e)) return 'Sin empezar';
      return next ? `Siguiente: T${next.s} · E${next.e}` : e.ended ? 'Terminada' : 'Al día';
    };
    const entry = s => mine()[s.id] ||= { ...meta(s), seen: {} };
    function mark(e, keys, value = true) {
      const before = state(e);
      for (const k of keys) value ? e.seen[k] = true : delete e.seen[k];
      save();
      if (before !== 'done' && state(e) === 'done') say(e.ended ? '[sorpresa] Serie terminada. ¿Y ahora qué vas a hacer con tu vida?' : '[feliz] Estás al día.');
    }
    // Todos los episodios emitidos hasta la temporada y posición indicadas
    const upTo = (e, season, pos) => e.seasons.filter(t => t.n <= season)
      .flatMap(t => Array.from({ length: t.n === season ? pos : t.aired }, (_, i) => `${t.n}:${i + 1}`));

    // ---- Pantallas ----
    const image = (path, size, alt) => path ? h('img', { src: IMG + size + path, alt, loading: 'lazy' }) : h('div', { className: 'sin', textContent: '📺' });
    const card = (path, title, sub, onclick) => h('button', { className: 'card', onclick }, image(path, 'w185', title), h('b', { textContent: title }), h('small', { textContent: sub }));
    const tvCard = s => card(s.poster_path, s.name, (s.first_air_date || '').slice(0, 4) + (s.vote_average ? ` · ★ ${s.vote_average.toFixed(1)}` : ''), () => series(s.id));
    const personCard = (p, sub) => card(p.profile_path, p.name, sub, () => person(p.id));
    const grid = cards => cards.length ? h('div', { className: 'rejilla' }, ...cards) : h('p', { textContent: 'No hay nada aquí todavía.' });
    const title = t => h('h3', { textContent: t });

    function discover() {
      back = discover;
      show(() => Promise.all([tmdb('tv/on_the_air'), tmdb('tv/popular')]),
        ([now, popular]) => [title('En emisión'), grid(now.results.slice(0, 8).map(tvCard)), title('Populares'), grid(popular.results.slice(0, 12).map(tvCard))]);
    }
    function search(text) {
      back = () => search(text);
      show(() => Promise.all([tmdb('search/tv', { query: text }), tmdb('search/person', { query: text })]),
        ([tv, people]) => [title(`Series: “${text}”`), grid(tv.results.map(tvCard)), title('Personas'), grid(people.results.slice(0, 8).map(p => personCard(p, '')))]);
    }

    function series(id, openSeason) {
      show(() => tmdb('tv/' + id, { append_to_response: 'aggregate_credits' }), s => {
        if (mine()[s.id]) { Object.assign(mine()[s.id], meta(s)); save(); }
        const actions = h('div', { className: 'bar' }), episodes = h('div'), progress = h('p');
        const select = h('select', { ariaLabel: 'Temporada' }, ...s.seasons.map(t => new Option(`${t.name} (${t.episode_count})`, t.season_number)));
        const draw = () => {
          const e = mine()[s.id];
          progress.textContent = e ? `${label(e)} · ${count(e)} episodios vistos` : '';
          actions.replaceChildren(e
            ? button('✕ Quitar de mi lista', () => { delete mine()[s.id]; save(); draw(); loadSeason(); })
            : button('➕ Añadir a pendientes', () => { entry(s); save(); draw(); say('[feliz] Apuntada en pendientes.'); }));
        };
        async function loadSeason() {
          const n = Number(select.value);
          episodes.replaceChildren(h('p', { textContent: 'Cargando episodios…' }));
          try {
            const season = await tmdb(`tv/${s.id}/season/${n}`);
            if (Number(select.value) !== n || !episodes.isConnected) return;
            const today = new Date().toLocaleDateString('sv');
            const rows = () => episodes.replaceChildren(...season.episodes.map((ep, i) => {
              const key = `${n}:${i + 1}`, e = mine()[s.id], out = ep.air_date && ep.air_date <= today;
              const check = h('input', { type: 'checkbox', checked: Boolean(e?.seen[key]), disabled: !out || n === 0, ariaLabel: 'Visto' });
              check.onchange = () => { mark(entry(s), [key], check.checked); draw(); };
              const upto = button('Hasta aquí', () => { const x = entry(s); mark(x, upTo(x, n, i + 1)); draw(); rows(); });
              upto.disabled = !out || n === 0;
              return h('div', { className: 'episodio' }, check,
                h('details', {}, h('summary', { textContent: `E${ep.episode_number} · ${ep.name}` }), h('p', { textContent: ep.overview || 'Sin sinopsis.' })),
                h('small', { textContent: ep.air_date || 'Sin fecha' }), upto);
            }));
            rows();
          } catch (err) { episodes.replaceChildren(h('p', { textContent: 'No he podido cargar la temporada: ' + err.message })); }
        }
        select.onchange = loadSeason;
        const first = s.seasons.find(t => t.season_number > 0) || s.seasons[0];
        const next = mine()[s.id] && nextEpisode(mine()[s.id]);
        if (first) select.value = openSeason ?? next?.s ?? first.season_number;
        draw();
        queueMicrotask(() => first && loadSeason());
        return [button('← Volver', back),
          h('div', { className: 'ficha' }, image(s.poster_path, 'w342', s.name), h('div', {},
            h('h3', { textContent: s.name }),
            h('p', { textContent: [(s.first_air_date || '').slice(0, 4), `${s.number_of_seasons} temporadas`, s.genres.map(g => g.name).join(', '), s.vote_average && '★ ' + s.vote_average.toFixed(1)].filter(Boolean).join(' · ') }),
            actions, progress, h('p', { textContent: s.overview || 'Sin sinopsis en castellano.' }))),
          title('Episodios'), select, episodes,
          title('Creación'), grid(s.created_by.map(p => personCard(p, 'Creador'))),
          title('Reparto'), grid(s.aggregate_credits.cast.slice(0, 12).map(p => personCard(p, p.roles?.[0]?.character || '')))];
      });
    }

    function person(id) {
      show(() => tmdb('person/' + id, { append_to_response: 'tv_credits' }), p => {
        const list = [...new Map([...p.tv_credits.crew, ...p.tv_credits.cast].map(s => [s.id, s])).values()].sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).slice(0, 20);
        return [button('← Volver', back),
          h('div', { className: 'ficha' }, image(p.profile_path, 'w342', p.name), h('div', {}, h('h3', { textContent: p.name }), h('p', { textContent: p.biography || 'Sin biografía en castellano.' }))),
          title('Series'), grid(list.map(tvCard))];
      });
    }

    function myList(wanted, name, refresh = true) {
      const id = ++turn;
      back = () => myList(wanted, name);
      const items = Object.values(mine()).filter(e => state(e) === wanted);
      view.replaceChildren(title(`${name} (${items.length})`), grid(items.map(e => {
        const next = nextEpisode(e);
        const cell = h('div', { className: 'celda' }, card(e.poster_path, e.name, label(e), () => series(e.id, next?.s)));
        if (wanted === 'watching') cell.append(button(`✓ Visto T${next.s}·E${next.e}`, () => { mark(e, [`${next.s}:${next.e}`]); myList(wanted, name, false); }));
        return cell;
      })));
      // Busca episodios nuevos en las series que siguen en emisión
      const stale = Object.values(mine()).filter(e => !e.ended);
      if (refresh && stale.length) Promise.allSettled(stale.map(async e => Object.assign(e, meta(await tmdb('tv/' + e.id))))).then(() => { save(); if (id === turn) myList(wanted, name, false); });
    }

    const query = h('input', { placeholder: 'Serie, actor o creador', ariaLabel: 'Buscar' });
    const go = () => { const t = query.value.trim(); if (t) search(t); };
    query.onkeydown = e => { if (e.key === 'Enter') go(); };
    W.body.append(
      h('div', { className: 'bar' }, query, button('🔍', go)),
      h('div', { className: 'bar' }, button('Descubrir', discover), button('Siguiendo', () => myList('watching', 'Siguiendo')), button('Pendientes', () => myList('pend', 'Pendientes')), button('Al día', () => myList('done', 'Al día y terminadas'))),
      view,
      h('small', { textContent: 'This product uses the TMDB API but is not endorsed or certified by TMDB. Datos e imágenes de TMDB.' }));
    // Si ya hay series empezadas, se abre por donde te quedaste
    if (Object.values(mine()).some(e => state(e) === 'watching')) myList('watching', 'Siguiendo');
    else discover();
  }

  main.registerService('series', {
    meta: { kind: 'app', title: 'Series', icon: '📺' },
    async call(action, { host }) { if (action === 'abrir') open(host); },
  });
})(window);
