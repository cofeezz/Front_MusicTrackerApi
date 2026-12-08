import { LASTFM_API_KEY } from './config';
import { parseDuration, parseRecentTracks } from './utils/lastfmSync';

const BASE = 'https://ws.audioscrobbler.com/2.0/';
const MAX_PAGES = 5;

export function lastfmConfigured() {
  return LASTFM_API_KEY.length > 0;
}

async function call(params) {
  const query = new URLSearchParams({ ...params, api_key: LASTFM_API_KEY, format: 'json' }).toString();
  let response;
  try {
    response = await fetch(`${BASE}?${query}`);
  } catch (error) {
    throw new Error('Sem conexão com o Last.fm.');
  }
  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }
  if (data === null && !response.ok) {
    throw new Error(`O Last.fm respondeu com erro (${response.status}).`);
  }
  return data;
}

export async function fetchScrobbles(user, sinceMs) {
  const from = String(Math.floor(sinceMs / 1000) + 1);
  const all = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages && page <= MAX_PAGES) {
    const parsed = parseRecentTracks(
      await call({ method: 'user.getRecentTracks', user, limit: '200', page: String(page), from })
    );
    all.push(...parsed.tracks);
    totalPages = parsed.totalPages;
    page += 1;
  }
  return all;
}

export async function fetchDuration(artist, title) {
  return parseDuration(await call({ method: 'track.getInfo', artist, track: title, autocorrect: '1' }));
}
