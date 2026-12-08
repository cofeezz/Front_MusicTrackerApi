import { API_URL } from './config';

export class ApiError extends Error {
  constructor(status, message, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function newIdempotencyKey() {
  return `app-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const pendingKeys = new Map();

function embeddedItems(data) {
  if (!data || !data._embedded) {
    return [];
  }
  return Object.values(data._embedded).flat();
}

async function request(path, { method = 'GET', body, apiKey, version, idempotencyKey } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }
  if (version) {
    headers['X-API-Version'] = version;
  }
  let pendingId = null;
  if (method === 'POST' && idempotencyKey) {
    headers['X-Idempotency-Key'] = idempotencyKey;
  } else if (method === 'POST') {
    pendingId = `${path}|${apiKey || ''}|${JSON.stringify(body === undefined ? null : body)}`;
    if (!pendingKeys.has(pendingId)) {
      pendingKeys.set(pendingId, newIdempotencyKey());
    }
    headers['X-Idempotency-Key'] = pendingKeys.get(pendingId);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new ApiError(
      0,
      'Não foi possível conectar ao servidor. Se ele estava parado, aguarde cerca de 1 minuto e tente de novo.'
    );
  }

  if (pendingId && response.status !== 409 && response.status !== 429 && response.status < 500) {
    pendingKeys.delete(pendingId);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (error) {
      data = null;
    }
  }

  if (!response.ok) {
    const message = data && data.message ? data.message : `Erro ${response.status} ao falar com o servidor.`;
    throw new ApiError(response.status, message, response.headers.get('Retry-After'));
  }

  return data;
}

export function registerUser({ username, email, password }) {
  return request('/users', { method: 'POST', body: { username, email, password } });
}

export function createApiKey({ username, password, name }) {
  return request('/api-keys', { method: 'POST', body: { username, password, name } });
}

export function revokeApiKey(id, apiKey) {
  return request(`/api-keys/${id}`, { method: 'DELETE', apiKey });
}

export async function searchTracks(name, size = 10) {
  const data = await request(`/tracks/search?name=${encodeURIComponent(name)}&size=${size}`);
  return embeddedItems(data);
}

export async function searchArtists(name, size = 10) {
  const data = await request(`/artists/search?name=${encodeURIComponent(name)}&size=${size}`);
  return embeddedItems(data);
}

export function createArtist({ name, genre }, apiKey, idempotencyKey) {
  return request('/artists', { method: 'POST', body: { name, genre }, apiKey, idempotencyKey });
}

export function createTrack({ name, artistId }, apiKey, idempotencyKey) {
  return request('/tracks', { method: 'POST', body: { name, artistId }, apiKey, idempotencyKey });
}

export function createListen({ userId, trackId, durationSeconds, listenedAt }, apiKey, idempotencyKey) {
  const body = { userId, trackId, durationSeconds };
  if (listenedAt) {
    body.listenedAt = listenedAt;
  }
  return request('/listens', { method: 'POST', body, apiKey, idempotencyKey });
}

export async function fetchRanking({ userId, monthly, limit }, apiKey) {
  const path = monthly ? '/stats/top-tracks/monthly' : '/stats/top-tracks';
  const data = await request(`${path}?userId=${userId}&limit=${limit}`, { apiKey, version: '2' });
  if (!Array.isArray(data)) {
    return [];
  }
  return data.map((item, index) => ({
    ...item,
    rank: item.rank !== undefined ? item.rank : index + 1,
    totalMinutes:
      item.totalMinutes !== undefined ? item.totalMinutes : Math.round(item.totalSeconds / 6) / 10,
  }));
}

async function requestPage(path, options) {
  const data = await request(path, options);
  return {
    items: embeddedItems(data),
    totalPages: data && data.page ? data.page.totalPages : 1,
  };
}

export function fetchPlaylists({ page = 0, size = 10 } = {}) {
  return requestPage(`/playlists?page=${page}&size=${size}`);
}

export function fetchPlaylist(id) {
  return request(`/playlists/${id}`);
}

export function createPlaylist({ name }, apiKey) {
  return request('/playlists', { method: 'POST', body: { name }, apiKey });
}

export function deletePlaylist(id, apiKey) {
  return request(`/playlists/${id}`, { method: 'DELETE', apiKey });
}

export function addTrackToPlaylist(playlistId, trackId, apiKey) {
  return request(`/playlists/${playlistId}/tracks/${trackId}`, { method: 'POST', apiKey });
}

export function removeTrackFromPlaylist(playlistId, trackId, apiKey) {
  return request(`/playlists/${playlistId}/tracks/${trackId}`, { method: 'DELETE', apiKey });
}

export function fetchAccount(userId, apiKey) {
  return request(`/users/${userId}`, { apiKey });
}

export function deleteAccount(userId, apiKey) {
  return request(`/users/${userId}`, { method: 'DELETE', apiKey });
}

export async function fetchProfile(userId, apiKey) {
  try {
    return await request(`/profiles/by-user/${userId}`, { apiKey });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function saveProfile({ id, userId, bio, avatarUrl }, apiKey) {
  const body = { userId, bio: bio || null, avatarUrl: avatarUrl || null };
  if (id) {
    return request(`/profiles/${id}`, { method: 'PUT', body, apiKey });
  }
  return request('/profiles', { method: 'POST', body, apiKey });
}

export function deleteProfile(id, apiKey) {
  return request(`/profiles/${id}`, { method: 'DELETE', apiKey });
}

export function fetchCommunityComparison({ userId, limit = 10 }, apiKey) {
  return request(`/stats/community/comparison?userId=${userId}&limit=${limit}`, { apiKey });
}

export async function fetchCommunityTop({ limit = 10 }, apiKey) {
  const data = await request(`/stats/community/top-tracks?limit=${limit}`, { apiKey });
  return Array.isArray(data) ? data : [];
}

export function updateArtist(id, { name, genre }, apiKey) {
  return request(`/artists/${id}`, { method: 'PUT', body: { name, genre }, apiKey });
}

export function deleteArtist(id, apiKey) {
  return request(`/artists/${id}`, { method: 'DELETE', apiKey });
}
