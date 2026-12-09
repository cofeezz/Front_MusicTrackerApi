export const MIN_SECONDS = 30;
const MAX_GAP_MS = 2000;

export function startSession(now) {
  return { startedAt: now, lastTick: null, wasPlaying: false, playedMs: 0 };
}

export function tickSession(session, { playing, now }) {
  const gap = session.lastTick === null ? 0 : now - session.lastTick;
  const delta = session.wasPlaying ? Math.min(Math.max(gap, 0), MAX_GAP_MS) : 0;
  return { ...session, playedMs: session.playedMs + delta, lastTick: now, wasPlaying: playing };
}

export function finishSession(session, trackDuration) {
  if (!session) {
    return null;
  }
  const seconds = Math.floor(session.playedMs / 1000);
  const known = Number.isFinite(trackDuration) && trackDuration > 0 ? Math.floor(trackDuration) : MIN_SECONDS;
  const needed = Math.max(1, Math.min(MIN_SECONDS, known));
  if (seconds < needed) {
    return null;
  }
  return { startedAt: session.startedAt, durationSeconds: seconds };
}

export function formatTime(totalSeconds) {
  const value = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
