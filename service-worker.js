const CACHE = 'vamijo-v1';
const FILES = ['/', '/index.html', '/styles.css', '/manifest.json', '/assets/icons/icon-192.png', '/assets/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(resp => resp || fetch(e.request)));
});

// Handle push notifications (even when app is closed!)
self.addEventListener('push', event => {
  const options = {
    body: event.data ? event.data.text() : 'New update from VAMIJO!',
    icon: '/assets/icons/icon-192.png',
    badge: '/assets/icons/icon-192.png',
    vibrate: [200, 100, 200]
  };
  event.waitUntil(self.registration.showNotification('VAMIJO', options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/'));
});