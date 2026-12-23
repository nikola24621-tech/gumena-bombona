# Gumena bombona

Privatni zajednički kalendar. Statički sajt u `public/`, Netlify funkcije u `netlify/functions/`:
- `api.mjs`: `/api/vapid`, `/api/subscribe`, `/api/ping`, `/api/test`
- `podsetnik.mjs`: na svakih 15 min šalje Web Push ako je prošlo 48h od poslednje bombone

Podaci o bombonama su u Firebase (Firestore). Netlify Blobs čuva samo pretplate telefona i vreme poslednje bombone.

Podaci se ne nalaze u ovom repozitorijumu.
