import { pairs, vapid, validPair, sendToPair, json, ZELJE, pick, subLabel } from './shared.mjs';

// /api/vapid, /api/subscribe, /api/ping, /api/test, /api/zelja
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
    const device = typeof body.device === 'string' ? body.device.slice(0, 40) : '';
    const label = typeof body.label === 'string' ? body.label.slice(0, 40) : '';
    // jedan uređaj = jedna pretplata (stara pretplata istog uređaja se zamenjuje)
    rec.subs = (rec.subs || []).filter(x => x.endpoint !== s.endpoint && !(device && x.device === device));
    rec.subs.push({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, device, label, at: Date.now() });
    rec.subs = rec.subs.slice(-10);
    await store.setJSON(body.pair, rec);
    return json({ ok: true, phones: rec.subs.length });
  }
  if (action === 'ping') {
    const last = body.last === null ? null : Number(body.last);
    if (last !== null && !Number.isFinite(last)) return json({ error: 'bad last' }, 400);
    rec.last = last;
    if (body.months && typeof body.months === 'object') {
      rec.months = rec.months || {};
      for (const [ym, n] of Object.entries(body.months).slice(0, 6))
        if (/^\d{4}-\d{2}$/.test(ym) && Number.isInteger(n) && n >= 0 && n < 100000) rec.months[ym] = n;
      // čuvaj samo poslednjih 6 meseci
      const keep = Object.keys(rec.months).sort().slice(-6);
      rec.months = Object.fromEntries(keep.map(k => [k, rec.months[k]]));
    }
    await store.setJSON(body.pair, rec);
    return json({ ok: true });
  }
  if (action === 'unsubscribe') {
    const ep = typeof body.endpoint === 'string' ? body.endpoint : '';
    const before = (rec.subs || []).length;
    rec.subs = (rec.subs || []).filter(x => x.endpoint !== ep);
    await store.setJSON(body.pair, rec);
    return json({ ok: true, removed: before - rec.subs.length });
  }
  if (action === 'zelja') {
    const now = Date.now();
    if (rec.lastWish && now - rec.lastWish < 2 * 60e3) return json({ error: 'prebrzo' }, 429);
    rec.lastWish = now;
    const from = typeof body.from === 'string' ? body.from : '';
    const sent = await sendToPair(body.pair, rec, { title: 'Gumena bombona 🧸', body: pick(ZELJE), tag: 'zelja' }, from);
    await store.setJSON(body.pair, rec);
    return json({ ok: true, sent });
  }
  if (action === 'test') {
    const sent = await sendToPair(body.pair, rec, { title: 'Gumena bombona 🧸', body: 'Probno obaveštenje. Ako ovo vidiš, notifikacije rade! 🎉', tag: 'test' });
    await store.setJSON(body.pair, rec);
    return json({ ok: true, sent, devices: rec.subs.map(subLabel) });
  }
  return json({ error: 'unknown' }, 404);
};

export const config = { path: '/api/:action' };
