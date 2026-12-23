import { pairs, sendToPair, MONTHS, bombonaWord } from './shared.mjs';

// Prvog u mesecu u 9:00 po našem vremenu (8:00 UTC zimi): koliko je bilo bombona prošlog meseca.
export function summary(n, m, monthIdx) {
  const mes = MONTHS[monthIdx];
  if (n === 0) return `U ${mes} nijedna bombona?! Meda je u šoku 😱🧸`;
  const base = `U ${mes} ste imali ${n} ${n % 10 === 1 && n % 100 !== 11 ? "bombonu" : bombonaWord(n)}`;
  if (n > m) return `${base} i oborili ste prošli mesec (${m})! 🏆🧸`;
  if (n === m) return `${base}, isto kao mesec pre. Stabilno 😎`;
  return `${base}, a mesec pre ${m}. Ajde da ovaj bude vreliji 🔥`;
}

export default async () => {
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const prev2 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
  const ym = d => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const store = pairs();
  const { blobs } = await store.list();
  for (const { key } of blobs) {
    const rec = await store.get(key, { type: 'json' });
    if (!rec || !rec.subs?.length || rec.monthSentFor === ym(prev)) continue;
    const n = rec.months?.[ym(prev)] || 0, m = rec.months?.[ym(prev2)] || 0;
    await sendToPair(key, rec, { title: 'Mesečni pregled 🧸', body: summary(n, m, prev.getUTCMonth()), tag: 'mesec' });
    rec.monthSentFor = ym(prev);
    await store.setJSON(key, rec);
  }
};

export const config = { schedule: '0 8 1 * *' };
