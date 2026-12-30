// Ouverture hors ligne et notifications.
const V = 'adp-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  // réseau d'abord, copie locale si la connexion manque
  e.respondWith((async () => {
    const c = await caches.open(V);
    try { const r = await fetch(e.request); if (r.ok && r.type === 'basic' && !u.pathname.includes('/pano/')) c.put(e.request, r.clone()); return r; }
    catch { return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./')) || Response.error(); }
  })());
});
const G = (n, t) => n ? `${n} ${t}` : `Ta moitié ${t}`;
const T = {
  message: (n) => [n || 'Nouveau message', 't’a écrit un petit mot', 'messages'], photo: (n) => [n || 'Nouvelle photo', 't’a envoyé une photo', 'messages'], vocal: (n) => [n || 'Message vocal', 't’a laissé un vocal', 'messages'], lettre: (n) => ['Une lettre scellée', G(n, 't’a écrit une lettre'), 'nous'],
  bisou: (n) => ['Un geste tendre', G(n, 'pense à toi en ce moment'), 'accueil'], jeu: (n) => ['On joue ?', G(n, 't’attend pour une partie'), 'jeux'], dessin: (n) => ['Un dessin à deviner', G(n, 't’a fait un dessin'), 'jeux'], mot: (n) => ['Mot du jour', G(n, 'a joué, à toi !'), 'jeux'], question: (n) => ['Question du jour', G(n, 'a répondu, à toi !'), 'accueil'],
  reel: (n) => ['Un reel pour toi', G(n, 'a trouvé une pépite'), 'accueil'], musique: (n) => ['Un morceau pour toi', G(n, 'veut te faire écouter ça'), 'accueil'],
  j30: (n) => ['Plus qu’un mois', n ? `Dans 30 jours, tu retrouves ${n}` : 'Vos retrouvailles approchent', 'accueil'], j7: (n) => ['Plus que 7 jours !', n ? `Bientôt dans les bras de ${n}` : 'Vos retrouvailles approchent', 'accueil'], j1: (n) => ['C’est demain !', n ? `Demain, tu retrouves ${n}` : 'Vos retrouvailles sont demain', 'accueil'], j0: (n) => ['C’est le grand jour !', n ? `Aujourd’hui, tu retrouves ${n}` : 'Vous vous retrouvez aujourd’hui', 'accueil'],
  fete1: () => ['Une date à fêter demain', 'Regarde vite laquelle, et prépare un petit mot', 'nous'], fete: () => ['C’est jour de fête !', 'Une de vos dates importantes, c’est aujourd’hui', 'nous'], jour: () => ['Votre moment du jour', 'La question et le mot du jour vous attendent', 'accueil'], animal: () => ['Ton compagnon t’appelle', 'Il a un petit creux, ou très envie de jouer', 'animal'],
  essai: () => ['Ça marche !', 'Tu recevras les petits mots de ta moitié ici', 'accueil'],
};
const nom = async () => { try { return await (await (await caches.open(V)).match('./nom-autre'))?.text() || ''; } catch { return ''; } };
self.addEventListener('push', (e) => {
  let k = 'message'; try { k = e.data.json().t; } catch {}
  e.waitUntil((async () => {
    const [title, b, go] = (T[k] || T.message)(await nom()), body = b[0].toUpperCase() + b.slice(1);
    await self.registration.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: k, renotify: true, data: { go } });
    try { await self.navigator.setAppBadge?.((await self.registration.getNotifications()).length || 1); } catch {}
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const go = e.notification.data?.go || 'accueil';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => { const c = cs[0]; if (c) { c.postMessage({ go }); return c.focus(); } return clients.openWindow('./#' + go); }));
});
