/** Función de Vercel: busca pistas en Jamendo con el client_id del servidor. */
const PARAMS = ['fuzzytags', 'search', 'order'];

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método no permitido' });
  const id = process.env.JAMENDO_CLIENT_ID;
  if (!id) return res.status(500).json({ error: 'Falta la variable JAMENDO_CLIENT_ID' });

  const url = new URL('https://api.jamendo.com/v3.0/tracks/');
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 20));
  url.search = new URLSearchParams({ client_id: id, format: 'json', audioformat: 'mp32', limit });
  for (const name of PARAMS) {
    if (typeof req.query[name] === 'string') url.searchParams.set(name, req.query[name].slice(0, 100));
  }
  try {
    const reply = await fetch(url);
    const body = await reply.json();
    if (body.headers?.status !== 'success') return res.status(502).json({ error: body.headers?.error_message || 'Jamendo ha devuelto un error' });
    res.setHeader('Cache-Control', 's-maxage=600');
    return res.status(200).json(body);
  } catch {
    return res.status(502).json({ error: 'No se pudo contactar con Jamendo' });
  }
};
