import { pairs, vapid, validPair, sendToPair, json } from './shared.mjs';

// /api/vapid, /api/subscribe, /api/ping, /api/test
export default async (req, context) => {
  const action = context.params.action;
  if (action === 'vapid') return json({ publicKey: (await vapid()).publicKey });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
  if (!validPair(body.pair)) return json({ error: 'bad pair' }, 400);
  const store = pairs();
  const rec = (await store.get(body.pair, { type: 'json' })) || { subs: [], last: null, notifiedFor: null };

  if (action === 'subscribe') {
    const s = body.sub;
    if (!s || typeof s.endpoint !== 'string' || !s.endpoint.startsWith('https://') || !s.keys) return json({ error: 'bad sub' }, 400);
    rec.subs = (rec.subs || []).filter(x => x.endpoint !== s.endpoint);
    rec.subs.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } });
    rec.subs = rec.subs.slice(-10);
    await store.setJSON(body.pair, rec);
    return json({ ok: true, phones: rec.subs.length });
  }
  if (action === 'ping') {
    const last = body.last === null ? null : Number(body.last);
    if (last !== null && !Number.isFinite(last)) return json({ error: 'bad last' }, 400);
    rec.last = last;
    await store.setJSON(body.pair, rec);
    return json({ ok: true });
  }
  if (action === 'test') {
    const sent = await sendToPair(body.pair, rec, { title: 'Gumena bombona 🧸', body: 'Probno obaveštenje. Ako ovo vidiš, notifikacije rade! 🎉', tag: 'test' });
    await store.setJSON(body.pair, rec);
    return json({ ok: true, sent });
  }
  return json({ error: 'unknown' }, 404);
};

export const config = { path: '/api/:action' };
