# PM Central

PM Central is a Svelte non-Kit PWA MVP for production managers. It is designed to be local-first, fast on mobile, and useful during prep and shoot days.

## Included MVP modules

- Projects dashboard
- Crew tracker
- Supplier tracker
- Task tracker
- Shoot day dashboard
- Budget tracker
- Change log
- Running notes
- JSON export and import
- PWA manifest and service worker

## Stack

- Svelte non-Kit
- Vite
- Local browser storage for MVP persistence
- Static deployment friendly

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

This project is suitable for static deployment on GitHub Pages or Cloudflare Pages.

## Notes

This MVP currently uses localStorage for persistence to keep setup simple. The next recommended upgrade is moving structured data into IndexedDB while keeping export and import support.
