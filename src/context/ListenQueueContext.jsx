import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createArtist, createListen, createTrack, searchArtists, searchTracks } from '../api';
import { ackListens, captureSupported, peekListens } from '../../modules/music-capture';
import { fetchDuration, fetchScrobbles, lastfmConfigured } from '../lastfm';
import { createEntry, flushQueue } from '../utils/listenQueue';
import { runSync } from '../utils/lastfmSync';
import { useSession } from './SessionContext';

const ListenQueueContext = createContext(null);

const api = { searchArtists, createArtist, searchTracks, createTrack, createListen };
const SYNC_INTERVAL_MS = 60000;
const LASTFM_MIN_GAP_MS = 120000;
const LASTFM_BACKFILL_MS = 24 * 60 * 60 * 1000;
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{2,15}$/;
const DURATIONS_KEY = 'mt:lastfm:durations';

const storageKey = (userId) => `mt:listenQueue:${userId}`;
const lastfmKey = (userId) => `mt:lastfm:${userId}`;

export function ListenQueueProvider({ children }) {
  const { session, authed } = useSession();
  const [entries, setEntries] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [lastError, setLastError] = useState('');
  const [lastfm, setLastfm] = useState(null);
  const store = useRef({ entries: [], loaded: false, busy: false, dirty: false, blockedUntil: 0, lastfm: null, lastfmBusy: false });

  const commit = useCallback(
    (next) => {
      store.current.entries = next;
      setEntries(next);
      if (!session) {
        return Promise.resolve();
      }
      return AsyncStorage.setItem(storageKey(session.userId), JSON.stringify(next)).catch(() => {});
    },
    [session]
  );

  const flush = useCallback(
    async ({ force = false } = {}) => {
      const state = store.current;
      if (!session || !state.loaded) {
        return;
      }
      if (state.busy) {
        state.dirty = true;
        return;
      }
      if (!force && Date.now() < state.blockedUntil) {
        return;
      }
      if (!state.entries.some((entry) => entry.status === 'pending')) {
        return;
      }
      state.busy = true;
      setSyncing(true);
      setLastError('');
      try {
        const result = await authed(async (current) => {
          const outcome = await flushQueue(state.entries, api, current.apiKey, {
            onUpdate: (id, patch) => {
              const next =
                patch === null
                  ? state.entries.filter((entry) => entry.id !== id)
                  : state.entries.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry));
              commit(next);
            },
          });
          if (outcome.authError) {
            throw outcome.authError;
          }
          return outcome;
        });
        state.blockedUntil = result.blockedUntil;
        if (result.authError) {
          setLastError(result.authError.message);
        }
      } catch (error) {
        setLastError(error.message);
      } finally {
        state.busy = false;
        setSyncing(false);
        if (state.dirty) {
          state.dirty = false;
          flush();
        }
      }
    },
    [session, authed, commit]
  );

  const importCaptured = useCallback(async () => {
    const state = store.current;
    if (!captureSupported || !session || !state.loaded) {
      return;
    }
    const captured = peekListens();
    if (captured.length === 0) {
      return;
    }
    const known = new Set(state.entries.map((entry) => entry.id));
    const added = [];
    captured.forEach((item) => {
      try {
        const entry = createEntry({
          userId: session.userId,
          title: item.title,
          artist: item.artist,
          durationSeconds: item.seconds,
          startedAt: item.startedAt,
        });
        if (!known.has(entry.id)) {
          known.add(entry.id);
          added.push(entry);
        }
      } catch (error) {
        return;
      }
    });
    if (added.length > 0) {
      await commit([...state.entries, ...added]);
    }
    ackListens(captured.map((item) => item.id));
    flush({ force: true });
  }, [session, commit, flush]);

  const saveLastfm = useCallback(
    (settings) => {
      store.current.lastfm = settings;
      setLastfm(settings);
      if (!session) {
        return Promise.resolve();
      }
      const key = lastfmKey(session.userId);
      const write = settings ? AsyncStorage.setItem(key, JSON.stringify(settings)) : AsyncStorage.removeItem(key);
      return write.catch(() => {});
    },
    [session]
  );

  const syncLastfm = useCallback(
    async ({ force = false } = {}) => {
      const state = store.current;
      const settings = state.lastfm;
      if (captureSupported || !session || !state.loaded || !settings || state.lastfmBusy || !lastfmConfigured()) {
        return;
      }
      if (!force && Date.now() - (settings.checkedAt || 0) < LASTFM_MIN_GAP_MS) {
        return;
      }
      state.lastfmBusy = true;
      try {
        const raw = await AsyncStorage.getItem(DURATIONS_KEY).catch(() => null);
        const result = await runSync({
          since: settings.since,
          durations: raw ? JSON.parse(raw) : {},
          fetchScrobbles: (since) => fetchScrobbles(settings.username, since),
          fetchDuration,
        });
        await AsyncStorage.setItem(DURATIONS_KEY, JSON.stringify(result.durations)).catch(() => {});
        const known = new Set(state.entries.map((entry) => entry.id));
        const added = [];
        result.listens.forEach((item) => {
          try {
            const entry = createEntry({ ...item, userId: session.userId });
            if (!known.has(entry.id)) {
              known.add(entry.id);
              added.push(entry);
            }
          } catch (error) {
            return;
          }
        });
        if (added.length > 0) {
          await commit([...state.entries, ...added]);
        }
        await saveLastfm({ ...settings, since: result.since, checkedAt: Date.now(), error: '' });
        flush({ force: true });
      } catch (error) {
        await saveLastfm({ ...settings, checkedAt: Date.now(), error: error.message });
      } finally {
        state.lastfmBusy = false;
      }
    },
    [session, commit, flush, saveLastfm]
  );

  const connectLastfm = useCallback(
    async (username) => {
      const name = String(username || '').trim();
      if (!USERNAME_PATTERN.test(name)) {
        throw new Error('Informe o seu usuário do Last.fm (2 a 15 letras, números, - ou _).');
      }
      const since = Date.now() - LASTFM_BACKFILL_MS;
      await fetchScrobbles(name, Date.now());
      await saveLastfm({ username: name, since, checkedAt: 0, error: '' });
      await syncLastfm({ force: true });
    },
    [saveLastfm, syncLastfm]
  );

  const disconnectLastfm = useCallback(() => saveLastfm(null), [saveLastfm]);

  const refresh = useCallback(async () => {
    await importCaptured();
    await syncLastfm();
    flush();
  }, [importCaptured, syncLastfm, flush]);

  useEffect(() => {
    store.current = { entries: [], loaded: false, busy: false, dirty: false, blockedUntil: 0, lastfm: null, lastfmBusy: false };
    setEntries([]);
    setLastError('');
    setLastfm(null);
    if (!session) {
      return undefined;
    }
    let active = true;
    Promise.all([
      AsyncStorage.getItem(storageKey(session.userId)).then((raw) => (raw ? JSON.parse(raw) : [])).catch(() => []),
      AsyncStorage.getItem(lastfmKey(session.userId)).then((raw) => (raw ? JSON.parse(raw) : null)).catch(() => null),
    ]).then(([saved, savedLastfm]) => {
      if (!active) {
        return;
      }
      store.current.entries = saved;
      store.current.lastfm = savedLastfm;
      store.current.loaded = true;
      setEntries(saved);
      setLastfm(savedLastfm);
      refresh();
    });
    return () => {
      active = false;
    };
  }, [session && session.userId]);

  useEffect(() => {
    if (!session) {
      return undefined;
    }
    const timer = setInterval(() => refresh(), SYNC_INTERVAL_MS);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        refresh();
      }
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [session, refresh]);

  const enqueue = useCallback(
    (data) => {
      const entry = createEntry({ ...data, userId: session.userId });
      if (!store.current.entries.some((item) => item.id === entry.id)) {
        commit([...store.current.entries, entry]);
      }
      flush({ force: true });
      return entry;
    },
    [session, commit, flush]
  );

  const forgetAccount = useCallback(async () => {
    if (!session) {
      return;
    }
    store.current.entries = [];
    store.current.lastfm = null;
    setEntries([]);
    setLastfm(null);
    await AsyncStorage.multiRemove([storageKey(session.userId), lastfmKey(session.userId)]).catch(() => {});
  }, [session]);

  const dismissFailed = useCallback(() => {
    commit(store.current.entries.filter((entry) => entry.status !== 'failed'));
  }, [commit]);

  const value = useMemo(() => {
    const pending = entries.filter((entry) => entry.status === 'pending');
    const failed = entries.filter((entry) => entry.status === 'failed');
    return {
      pending,
      failed,
      syncing,
      lastError,
      enqueue,
      flush: () => flush({ force: true }),
      dismissFailed,
      forgetAccount,
      lastfm,
      connectLastfm,
      disconnectLastfm,
      syncLastfm: () => syncLastfm({ force: true }),
    };
  }, [entries, syncing, lastError, enqueue, flush, dismissFailed, forgetAccount, lastfm, connectLastfm, disconnectLastfm, syncLastfm]);

  return <ListenQueueContext.Provider value={value}>{children}</ListenQueueContext.Provider>;
}

export function useListenQueue() {
  const value = useContext(ListenQueueContext);
  if (!value) {
    throw new Error('useListenQueue precisa estar dentro de ListenQueueProvider');
  }
  return value;
}
