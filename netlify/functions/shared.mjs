import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export const HOURS = 48;
export const SALE = [
  'Ej, 48 sati bez bombone?! Šećer vam je pao na nulu 🧸',
  'Medved je zabrinut. Dva dana bez bombone, ovo nije normalno 🐻',
  'Alo bre, kesica bombona stoji neotvorena već 48h 🍬',
  'Hitno! Nivo šećera kritičan. Preporuka lekara: jedna bombona, odmah 😏',
  'Dva dana suša. Gumeni meda je stupio u štrajk 🪧🧸',
  'Bombone ne jedu same sebe, znate 😉',
];

export const pairs = () => getStore({ name: 'parovi', consistency: 'strong' });
const config = () => getStore({ name: 'podesavanja', consistency: 'strong' });

// VAPID ključevi se prave sami pri prvom pokretanju i čuvaju u Netlify Blobs.
export async function vapid() {
  const store = config();
  let keys = await store.get('vapid', { type: 'json' });
  if (!keys) {
    keys = webpush.generateVAPIDKeys();
    await store.setJSON('vapid', keys);
  }
  const site = process.env.URL || 'https://gumena-bombona.netlify.app';
  webpush.setVapidDetails(site, keys.publicKey, keys.privateKey);
  return keys;
}

export const validPair = p => typeof p === 'string' && /^[0-9a-f]{32}$/.test(p);

// Šalje obaveštenje na sve telefone para; izbacuje pretplate koje više ne važe.
export async function sendToPair(pairId, rec, payload) {
  await vapid();
  let sent = 0;
  const keep = [];
  for (const sub of rec.subs || []) {
    try {
      await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 24 * 3600, urgency: 'normal' });
      sent++; keep.push(sub);
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) continue; // telefon odjavljen
      console.error('push greška', err.statusCode, err.body, err.message);
      keep.push(sub);
    }
  }
  rec.subs = keep;
  return sent;
}

export const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
