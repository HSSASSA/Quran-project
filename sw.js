'use strict';
const CACHE = 'ayah-daily-v1';
const SHELL = ['./', './index.html', './styles.css', './mobile-app.css', './app.js', './i18n.js', './surahs.js', './manifest.webmanifest', './icons/app-icon.svg'];
const DAILY_REFS = ['14:7', '2:152', '2:153', '39:10', '94:5', '39:53', '21:107', '7:156', '51:56', '67:2', '13:28', '89:27'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin === location.origin) {
    event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
      if (response.ok && url.pathname.startsWith(location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1))) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
      }
      return response;
    })));
  }
});

function dailyKey(date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}
function localDayIndex(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}
async function currentAyah(date = new Date()) {
  const ref = DAILY_REFS[localDayIndex(date) % DAILY_REFS.length];
  const response = await fetch(`https://api.alquran.cloud/v1/ayah/${ref}/editions/quran-uthmani,en.itani`);
  const json = await response.json();
  const [ar, en] = json.data;
  return { ref, ar: ar.text, en: en.text };
}
async function readConfig() {
  const cache = await caches.open(CACHE);
  const saved = await cache.match('./__daily-config.json');
  if (!saved) return { enabled: false, time: '07:00', lang: 'en', lastSent: '' };
  return saved.json();
}
async function saveConfig(config) {
  const cache = await caches.open(CACHE);
  await cache.put('./__daily-config.json', new Response(JSON.stringify(config), { headers: { 'Content-Type': 'application/json' } }));
}
async function showDailyNotification(payload) {
  let data = payload;
  if (!data) {
    try { data = await currentAyah(); } catch { data = { ref: '', ar: 'آية كل يوم', en: 'Open the app for today’s Ayah.' }; }
  }
  return self.registration.showNotification(data.lang === 'ar' ? 'آية اليوم' : 'Ayah of the day', {
    body: data.lang === 'ar' ? `${data.ar}\n${data.ref}` : `${data.en}\n${data.ref}`,
    tag: `daily-ayah-${dailyKey(new Date())}`,
    renotify: false,
    icon: './icons/app-icon.svg',
    badge: './icons/app-icon.svg',
    data: { url: './#home' },
    actions: [{ action: 'open', title: data.lang === 'ar' ? 'اقرأ التفسير' : 'Read Tafsir' }]
  });
}
self.addEventListener('message', event => {
  if (event.data?.type === 'TEST_NOTIFICATION') event.waitUntil(showDailyNotification(event.data.payload));
  if (event.data?.type === 'DAILY_CONFIG') event.waitUntil(readConfig().then(old => saveConfig({ ...old, ...event.data.config })));
});
self.addEventListener('periodicsync', event => {
  if (event.tag !== 'daily-ayah') return;
  event.waitUntil((async () => {
    const config = await readConfig();
    if (!config.enabled || config.lastSent === dailyKey(new Date())) return;
    const [hour, minute] = (config.time || '07:00').split(':').map(Number);
    const now = new Date();
    if (now.getHours() * 60 + now.getMinutes() < hour * 60 + minute) return;
    await showDailyNotification();
    config.lastSent = dailyKey(now);
    await saveConfig(config);
  })());
});
self.addEventListener('push', event => {
  let payload;
  try { payload = event.data ? event.data.json() : null; } catch { payload = null; }
  event.waitUntil(showDailyNotification(payload));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || './#home', self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    return existing ? (existing.navigate(target).then(client => client.focus())) : self.clients.openWindow(target);
  }));
});
