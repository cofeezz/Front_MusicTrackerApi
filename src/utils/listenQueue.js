const DEFAULT_GENRE = 'OTHER';
const MAX_ATTEMPTS = 8;
const MAX_NAME_LENGTH = 255;
const CLOCK_SKEW_MS = 60000;

export function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const PUNCTUATION = /[\s!-/:-@[-`{-~]/g;

export function primaryArtist(name) {
  const cleaned = String(name || '')
    .replace(/[([][^)\]]*[)\]]/g, ' ')
    .replace(/\s+(feat\.?|ft\.?|featuring)\s.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || String(name || '').trim();
}

export function artistKey(name) {
  return normalize(primaryArtist(name)).replace(/^the\s+/, '').replace(PUNCTUATION, '') || normalize(name);
}

export function trackKey(title) {
  return normalize(title).replace(PUNCTUATION, '') || normalize(title);
}

function artistSearchTerm(name) {
  const base = primaryArtist(name);
  const withoutArticle = base.replace(/^the\s+/i, '').trim();
  return withoutArticle || base;
}

function trackSearchTerm(title) {
  const base = String(title || '')
    .replace(/[([][^)\]]*[)\]]/g, ' ')
    .replace(/[\s!-/:-@[-`{-~]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return base || String(title || '').trim();
}

function hash(text) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193) >>> 0;
    b = Math.imul(b + code, 0x85ebca6b) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

export function toApiDateTime(date) {
  return new Date(date).toISOString().slice(0, 19);
}

export function createEntry({ userId, title, artist, durationSeconds, startedAt, trackId }) {
  const cleanTitle = String(title || '').trim().slice(0, MAX_NAME_LENGTH).trim();
  const cleanArtist = String(artist || '').trim().slice(0, MAX_NAME_LENGTH).trim();
  if (!cleanTitle || !cleanArtist) {
    throw new Error('Informe o nome da música e do artista.');
  }
  const duration = Math.round(Number(durationSeconds));
  if (!Number.isInteger(duration) || duration <= 0) {
    throw new Error('A duração da escuta deve ser maior que zero.');
  }
  const listenedAt = toApiDateTime(Math.min(new Date(startedAt || Date.now()).getTime(), Date.now() - CLOCK_SKEW_MS));
  return {
    id: `l-${userId}-${hash(`${normalize(cleanTitle)}|${normalize(cleanArtist)}|${listenedAt}`)}`,
    userId,
    title: cleanTitle,
    artist: cleanArtist,
    durationSeconds: duration,
    listenedAt,
    artistId: null,
    trackId: trackId || null,
    attempts: 0,
    status: 'pending',
    error: '',
  };
}

function findArtist(items, artistName) {
  const wanted = artistKey(artistName);
  return items.find((item) => artistKey(item.name) === wanted) || null;
}

function findTrack(items, title, artistId) {
  const wanted = trackKey(title);
  return items.find((item) => trackKey(item.name) === wanted && item.artist && item.artist.id === artistId) || null;
}

async function resolveArtist(entry, api, apiKey) {
  const term = artistSearchTerm(entry.artist);
  const found = findArtist(await api.searchArtists(term, 20), entry.artist);
  if (found) {
    return found.id;
  }
  const key = `a-${hash(artistKey(entry.artist))}`;
  try {
    const created = await api.createArtist({ name: primaryArtist(entry.artist), genre: DEFAULT_GENRE }, apiKey, key);
    return created.id;
  } catch (error) {
    if (error.status === 409) {
      const again = findArtist(await api.searchArtists(term, 50), entry.artist);
      if (again) {
        return again.id;
      }
    }
    throw error;
  }
}

async function resolveTrack(entry, artistId, api, apiKey) {
  const found = findTrack(await api.searchTracks(trackSearchTerm(entry.title), 20), entry.title, artistId);
  if (found) {
    return found.id;
  }
  const key = `t-${artistId}-${hash(trackKey(entry.title))}`;
  try {
    const created = await api.createTrack({ name: entry.title, artistId }, apiKey, key);
    return created.id;
  } catch (error) {
    if (error.status === 409) {
      const again = findTrack(await api.searchTracks(trackSearchTerm(entry.title), 50), entry.title, artistId);
      if (again) {
        return again.id;
      }
    }
    throw error;
  }
}

function classify(error, attempts) {
  const status = error && error.status;
  if (status === 401) {
    return 'auth';
  }
  if (!status || status === 429 || status === 409 || status >= 500) {
    return attempts >= MAX_ATTEMPTS && status === 409 ? 'failed' : 'retry';
  }
  return 'failed';
}

export async function processEntry(entry, api, apiKey) {
  const patch = {};
  try {
    let { artistId, trackId } = entry;
    if (!trackId) {
      if (!artistId) {
        artistId = await resolveArtist(entry, api, apiKey);
        patch.artistId = artistId;
      }
      trackId = await resolveTrack(entry, artistId, api, apiKey);
      patch.trackId = trackId;
    }
    await api.createListen(
      { userId: entry.userId, trackId, durationSeconds: entry.durationSeconds, listenedAt: entry.listenedAt },
      apiKey,
      entry.id
    );
    return { outcome: 'done', patch };
  } catch (error) {
    patch.attempts = entry.attempts + 1;
    patch.error = error.message || '';
    return { outcome: classify(error, patch.attempts), patch, error };
  }
}

export async function flushQueue(entries, api, apiKey, { onUpdate }) {
  let blockedUntil = 0;
  let authError = null;
  for (const entry of [...entries]) {
    if (entry.status !== 'pending') {
      continue;
    }
    const { outcome, patch, error } = await processEntry(entry, api, apiKey);
    if (outcome === 'done') {
      onUpdate(entry.id, null);
      continue;
    }
    if (outcome === 'failed') {
      onUpdate(entry.id, { ...patch, status: 'failed' });
      continue;
    }
    onUpdate(entry.id, patch);
    if (outcome === 'auth') {
      authError = error;
    }
    if (error && error.status === 429) {
      const wait = Number(error.retryAfter);
      blockedUntil = Date.now() + (Number.isFinite(wait) && wait > 0 ? wait * 1000 : 5000);
    }
    break;
  }
  return { blockedUntil, authError };
}
