import { useEffect, useState } from "react";

const WARN_MS = 5 * 60_000;
const TICK_MS = 5_000;

export interface SessionClock {
  /** Whole minutes left, and only once there are five or fewer of them. */
  readonly minutesLeft: number | null;
  readonly over: boolean;
}

/** Read off the clock on every tick, because a timer stands still while a laptop sleeps. */
export function readClock(expiresAt: string | null | undefined, now: number): SessionClock {
  if (expiresAt == null) return { minutesLeft: null, over: false };
  const left = new Date(expiresAt).getTime() - now;
  if (left <= 0) return { minutesLeft: null, over: true };
  return { minutesLeft: left <= WARN_MS ? Math.ceil(left / 60_000) : null, over: false };
}

export function useSessionClock(expiresAt: string | null | undefined): SessionClock {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, []);
  return readClock(expiresAt, now);
}
