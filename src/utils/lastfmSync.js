import { normalize } from './listenQueue';

export const DEFAULT_SECONDS = 180;
const MAX_LOOKUPS = 25;

export function lastfmMessage(code, fallback) {
  if (code === 6) {
    return 'Usuário não encontrado no Last.fm.';
  }
  if (code === 17) {
    return 'O histórico desse usuário é privado. Deixe a atividade recente pública nas configurações de privacidade do Last.fm.';
  }
  if (code === 10 || code === 26) {
    return 'A chave da API do Last.fm não é válida.';
  }
  if (code === 29) {
    return 'O Last.fm limitou as consultas. Tente de novo em instantes.';
  }
  return fallback || 'Erro do Last.fm.';
}

export function parseRecentTracks(data) {
  if (data && data.error) {
    const error = new Error(lastfmMessage(data.error, data.message));
    error.code = data.error;
    throw error;
  }
  const root = data && data.recenttracks;
  const raw = root && root.track;
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const attr = root && root['@attr'];
  const totalPages = attr ? Number(attr.totalPages) || 1 : 1;
  const tracks = list
    .filter((item) => !(item['@attr'] && item['@attr'].nowplaying === 'true') && item.date && item.date.uts)
    .map((item) => ({
      title: item.name,
      artist: (item.artist && (item.artist['#text'] || item.artist.name)) || '',
      startedAt: Number(item.date.uts) * 1000,
    }));
  return { tracks, totalPages };
}

export function parseDuration(data) {
  if (data && data.error) {
    if (data.error === 6) {
      return 0;
    }
    const error = new Error(lastfmMessage(data.error, data.message));
    error.code = data.error;
    throw error;
  }
  const milliseconds = Number(data && data.track && data.track.duration);
  return Number.isFinite(milliseconds) && milliseconds > 0 ? Math.round(milliseconds / 1000) : 0;
}

export async function runSync({ since, durations, fetchScrobbles, fetchDuration }) {
  const scrobbles = (await fetchScrobbles(since)).sort((a, b) => a.startedAt - b.startedAt);
  const cache = { ...durations };
  const listens = [];
  let watermark = since;
  let lookups = 0;
  for (const scrobble of scrobbles) {
    const key = `${normalize(scrobble.artist)}|${normalize(scrobble.title)}`;
    if (!(key in cache)) {
      if (lookups >= MAX_LOOKUPS) {
        break;
      }
      lookups += 1;
      let seconds;
      try {
        seconds = await fetchDuration(scrobble.artist, scrobble.title);
      } catch (error) {
        break;
      }
      cache[key] = seconds > 0 ? seconds : DEFAULT_SECONDS;
    }
    listens.push({ title: scrobble.title, artist: scrobble.artist, durationSeconds: cache[key], startedAt: scrobble.startedAt });
    watermark = scrobble.startedAt;
  }
  return { listens, since: watermark, durations: cache };
}
