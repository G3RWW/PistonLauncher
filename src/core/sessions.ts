import type { Session } from './types';
import { loadSessions, saveSessions } from './storage';

// Kept as a live, readable snapshot for code that just wants to *read*
// current session state (render.ts, statsHelpers.ts, etc.) without a
// storage round-trip per access. Refreshed after every mutation below.
//
// IMPORTANT: every mutation function re-reads from storage immediately
// before changing anything, rather than trusting this snapshot. The
// overlay window is a completely separate JS runtime with its own
// independent copy of this module — if a mutation here just read from
// `sessions` (this array) instead of storage, a pause/resume/end
// applied from the overlay could get silently overwritten the next
// time this window's own stale copy gets saved back, since neither
// window's in-memory copy ever includes the other's more recent write.
export let sessions: Session[] = loadSessions();

export function setSessions(next: Session[]) {
  sessions = next;
}

// A session's real counted duration up to a given point in time, with any
// paused time subtracted out. `endPoint` should be endedAt for finished
// sessions, or Date.now() for ones still in progress.
export function effectiveDurationSec(session: Session, endPoint: number): number {
  const pausedMs = session.pausedMs || 0;
  return Math.max(0, Math.round((endPoint - session.startedAt - pausedMs) / 1000));
}

export function totalPlaytimeFor(appId: string): number {
  return sessions
    .filter((s) => s.appId === appId && s.endedAt)
    .reduce((sum, s) => sum + effectiveDurationSec(s, s.endedAt as number), 0);
}

export function totalPlaytimeAll(): number {
  return sessions.filter((s) => s.endedAt).reduce((sum, s) => sum + effectiveDurationSec(s, s.endedAt as number), 0);
}

export function hasActiveSession(appId: string): boolean {
  return sessions.some((s) => s.appId === appId && !s.endedAt);
}

export function hasActiveSessionForPid(pid: number): boolean {
  return sessions.some((s) => s.pid === pid && !s.endedAt);
}

export function getActiveSessionForPid(pid: number): Session | undefined {
  return sessions.find((s) => s.pid === pid && !s.endedAt);
}

export function startSession(appId: string, pid?: number): Session {
  const fresh = loadSessions();
  const session: Session = { id: crypto.randomUUID(), appId, startedAt: Date.now(), pid };
  fresh.push(session);
  saveSessions(fresh);
  sessions = fresh;
  return session;
}

// Keeps an in-progress session alive under a new pid, used when a
// tracked app's process disappears and reappears under a different pid
// in quick succession (a self-update relaunch, an auto-restart) rather
// than genuinely quitting. Anything that depends on "is this app
// currently tracked" — like the overlay's focus-check — otherwise loses
// track of the app the moment that happens.
export function reassignSessionPid(sessionId: string, pid: number) {
  const fresh = loadSessions();
  const session = fresh.find((s) => s.id === sessionId);
  if (session && !session.endedAt) {
    session.pid = pid;
    saveSessions(fresh);
    sessions = fresh;
  }
}

export function endSession(sessionId: string) {
  const fresh = loadSessions();
  const session = fresh.find((s) => s.id === sessionId);
  if (session && !session.endedAt) {
    // Fold any still-open pause into pausedMs before closing out, so a
    // session that was paused right up until it ended is counted correctly.
    if (session.pausedAt) {
      session.pausedMs = (session.pausedMs || 0) + (Date.now() - session.pausedAt);
      session.pausedAt = undefined;
    }
    session.endedAt = Date.now();
    saveSessions(fresh);
    sessions = fresh;
  }
}

export function pauseSession(sessionId: string) {
  const fresh = loadSessions();
  const session = fresh.find((s) => s.id === sessionId);
  if (session && !session.endedAt && !session.pausedAt) {
    session.pausedAt = Date.now();
    saveSessions(fresh);
    sessions = fresh;
  }
}

export function resumeSession(sessionId: string) {
  const fresh = loadSessions();
  const session = fresh.find((s) => s.id === sessionId);
  if (session && session.pausedAt) {
    session.pausedMs = (session.pausedMs || 0) + (Date.now() - session.pausedAt);
    session.pausedAt = undefined;
    saveSessions(fresh);
    sessions = fresh;
  }
}

export function removeSessionsForApp(appId: string) {
  const fresh = loadSessions().filter((s) => s.appId !== appId);
  saveSessions(fresh);
  sessions = fresh;
}