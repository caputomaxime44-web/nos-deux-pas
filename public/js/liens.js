// Liens et lieux reconnus : la même lecture dans l'application et sur le serveur.
export const LIEUX = new Set(['maison', 'sport', 'travail', 'etudes', 'cafe', 'resto', 'courses', 'route', 'balade', 'cine', 'fete', 'plage']);
/** lien de reel ou de publication Instagram, nettoyé de son suivi ; null si ce n'en est pas un */
export function reel(t) {
  const m = /https?:\/\/(?:www\.|m\.)?instagram\.com\/[^\s"'<>]+/i.exec(String(t || '')); if (!m) return null;
  let u; try { u = new URL(m[0]); } catch { return null; }
  const p = /^\/(?:(?!share\/)[\w.]+\/)?(reels?|p|tv)\/([\w-]{5,40})/.exec(u.pathname); if (p) return { u: `https://www.instagram.com/${p[1] === 'p' ? 'p' : 'reel'}/${p[2]}/`, c: p[2] };
  const s = /^\/share\/(?:(?:reel|p)\/)?([\w-]{5,40})/.exec(u.pathname); return s ? { u: 'https://www.instagram.com' + s[0].replace(/\/$/, '') + '/', c: null } : null;
}
const SUR = /^(open\.spotify\.com|spotify\.link|spoti\.fi|(www|link|api|m)\.deezer\.com|deezer\.com|deezer\.page\.link)$/;
const sur = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && SUR.test(x.hostname) ? x : null; } catch { return null; } };
/** reconnaît un lien Spotify ou Deezer complet */
export function chanson(t) {
  const m = /https?:\/\/[^\s"'<>]+/.exec(String(t || '')); if (!m) return null; const u = sur(m[0].replace(/^http:/, 'https:')); if (!u) return null;
  let p = /^\/(?:intl-[\w-]+\/)?(?:embed\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{10,40})/.exec(u.pathname); if (u.hostname === 'open.spotify.com' && p) return { s: 'spotify', k: p[1], c: p[2], u: `https://open.spotify.com/${p[1]}/${p[2]}` };
  p = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(track|album|playlist)\/(\d{1,20})/.exec(u.pathname); if (/(^|\.)deezer\.com$/.test(u.hostname) && p) return { s: 'deezer', k: p[1], c: p[2], u: `https://www.deezer.com/${p[1]}/${p[2]}` };
  return { court: u.href };
}
