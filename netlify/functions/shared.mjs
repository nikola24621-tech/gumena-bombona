import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export const HOURS = 48;
export const SALE = [
  'Ej, 48 sati bez bombone?! Šećer vam je pao na nulu 🧸',
  'Medved je zabrinut. Dva dana bez bombone, ovo nije normalno 🐻',
  'Alo bre, kesica bombona stoji neotvorena već 48h 🍬',
  'Hitno! Nivo šećera kritičan. Preporuka lekara: jedna bombona, odmah 😏',
  'Dva dana pauze. Gumeni meda je stupio u štrajk 🪧🧸',
  'Bombone ne jedu same sebe, znate 😉',
];

export const ZELJE = [
  'Neko ovde jako želi bombonu 🤤🧸',
  'Hitna dostava: jedna bombona, molim 😏',
  'Gumeni meda javlja: drugoj strani se jede bombona 🍬',
  'Šećer je pao, tražim pojačanje 🧸',
  'Kesica bombona te čeka. Samo kažem 😉',
];
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const MONTHS = ['januaru','februaru','martu','aprilu','maju','junu','julu','avgustu','septembru','oktobru','novembru','decembru'];
export const bombonaWord = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'bombona' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'bombone' : 'bombona'; };

// naziv uređaja za prikaz; za starije pretplate pogađamo po push servisu
export function subLabel(s) {
  if (s.label) return s.label;
  const e = s.endpoint || '';
  if (e.includes('push.apple.com')) return 'Apple uređaj';
  if (e.includes('fcm.googleapis.com')) return 'Chrome';
  if (e.includes('mozilla.com')) return 'Firefox';
  if (e.includes('notify.windows.com')) return 'Edge';
  return 'nepoznat uređaj';
}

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
export async function sendToPair(pairId, rec, payload, exceptEndpoint = '') {
  await vapid();
  let sent = 0;
  const keep = [];
  for (const sub of rec.subs || []) {
    if (exceptEndpoint && sub.endpoint === exceptEndpoint) { keep.push(sub); continue; }
    try {
      await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 24 * 3600, urgency: 'normal' });
      sent++; keep.push(sub);
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) continue; // telefon odjavljen
      console.error('push greška', err.statusCode, err.body || err.message);
      keep.push(sub);
    }
  }
  rec.subs = keep;
  return sent;
}

export const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
