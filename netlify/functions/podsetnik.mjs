import { pairs, sendToPair, HOURS, SALE } from './shared.mjs';

// Pokreće se na svakih 15 minuta: ako je prošlo 48h od poslednje bombone, šalje šaljivu poruku (jednom).
export default async () => {
  const store = pairs();
  const { blobs } = await store.list();
  const now = Date.now();
  for (const { key } of blobs) {
    const rec = await store.get(key, { type: 'json' });
    if (!rec || !rec.last || !rec.subs?.length) continue;
    if (now - rec.last < HOURS * 3600e3 || rec.notifiedFor === rec.last) continue;
    const body = SALE[Math.floor(Math.random() * SALE.length)];
    const sent = await sendToPair(key, rec, { title: 'Gumena bombona 🧸', body, tag: 'podsetnik' });
    rec.notifiedFor = rec.last;
    await store.setJSON(key, rec);
    console.log('podsetnik poslat', key.slice(0, 6), sent);
  }
};

export const config = { schedule: '*/15 * * * *' };
