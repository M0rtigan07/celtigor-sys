(function (global) {
  'use strict';

  const listeners = new Map();
  const services = new Map();

  function on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => off(event, fn);
  }

  function off(event, fn) {
    listeners.get(event)?.delete(fn);
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try { fn(payload); } catch (err) { console.error(`[CeltigorMain:${event}]`, err); }
    }
  }

  function registerService(name, def) {
    if (!name || !def || typeof def.call !== 'function') {
      throw new Error(`Servicio inválido: ${name}`);
    }
    services.set(name, {
      name,
      enabled: def.enabled !== false,
      meta: def.meta || {},
      init: def.init || null,
      call: def.call,
      timeoutMs: def.timeoutMs || 15000,
      ready: false,
    });
    emit('service:registered', { name });
  }

  function setEnabled(name, enabled) {
    const s = services.get(name);
    if (!s) return false;
    s.enabled = Boolean(enabled);
    emit('service:state', { name, enabled: s.enabled });
    return true;
  }

  function listServices() {
    return [...services.values()].map(({ name, enabled, ready, meta }) => ({
      name, enabled, ready, meta,
    }));
  }

  async function initAll() {
    for (const s of services.values()) {
      if (!s.enabled || s.ready || !s.init) continue;
      try {
        await s.init();
        s.ready = true;
        emit('service:ready', { name: s.name });
      } catch (err) {
        emit('service:error', { name: s.name, error: err });
      }
    }
  }

  async function callService(name, action, payload = {}, opts = {}) {
    const s = services.get(name);
    if (!s) throw new Error(`Servicio no registrado: ${name}`);
    if (!s.enabled) throw new Error(`Servicio desactivado: ${name}`);

    const timeoutMs = opts.timeoutMs || s.timeoutMs;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(new Error(`Timeout en ${name}:${action}`)), timeoutMs);

    try {
      const res = await s.call(action, payload, { signal: ac.signal, main: api });
      emit('service:call', { name, action, ok: true });
      return res;
    } catch (err) {
      emit('service:error', { name, action, error: err });
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // Adaptador HTTP genérico para APIs externas (JSON / CORS)
  function createHttpService(name, baseUrl, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    registerService(name, {
      meta: { kind: 'http', baseUrl },
      timeoutMs: opts.timeoutMs || 15000,
      async call(action, payload = {}, { signal }) {
        const path = typeof action === 'string' ? action : payload.path || '';
        const url = new URL(path.replace(/^\//, ''), baseUrl.endsWith('/') ? baseUrl : baseUrl + '/');
        if (payload.query) {
          for (const [k, v] of Object.entries(payload.query)) {
            if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
          }
        }
        const res = await fetch(url.toString(), {
          method: payload.method || 'GET',
          headers: Object.assign({}, headers, payload.headers || {}),
          body: payload.body !== undefined ? JSON.stringify(payload.body) : undefined,
          signal,
        });
        const text = await res.text();
        let data = text;
        try { data = JSON.parse(text); } catch (_) {}
        if (!res.ok) throw new Error(`HTTP ${res.status} en ${name}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
        return data;
      },
    });
  }

  const api = {
    on, off, emit,
    registerService,
    setEnabled,
    listServices,
    initAll,
    call: callService,
    createHttpService,
  };

  global.CeltigorMain = api;
})(window);