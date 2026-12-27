/** Función de Vercel: consulta TMDB con la clave del servidor. El navegador nunca la ve. */
const ALLOWED = /^(movie\/(now_playing|popular|\d+)|tv\/(on_the_air|popular|\d+(\/season\/\d+)?)|search\/(multi|tv|person)|person\/\d+)$/;
const PARAMS = ['language', 'region', 'query', 'include_adult', 'append_to_response'];

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: 'Falta la variable TMDB_API_KEY' });

  // Solo las rutas que usa la aplicación, para que no sea un proxy abierto
  const path = String(req.query.path || '');
  if (!ALLOWED.test(path)) return res.status(400).json({ error: 'Ruta no permitida' });

  const url = new URL('https://api.themoviedb.org/3/' + path);
  for (const name of PARAMS) {
    if (typeof req.query[name] === 'string') url.searchParams.set(name, req.query[name].slice(0, 200));
  }
  const long = key.length > 40; // token de lectura (v4) o clave corta (v3)
  if (!long) url.searchParams.set('api_key', key);

  try {
    const reply = await fetch(url, long ? { headers: { Authorization: 'Bearer ' + key } } : {});
    const body = await reply.json();
    if (reply.ok) res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(reply.status).json(body);
  } catch {
    return res.status(502).json({ error: 'No se pudo contactar con TMDB' });
  }
};
