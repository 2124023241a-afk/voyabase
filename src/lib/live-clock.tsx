"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const LiveClockContext = createContext<Date>(new Date());

export function LiveClockProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  return (
    <LiveClockContext.Provider value={now}>
      {children}
    </LiveClockContext.Provider>
  );
}

export function useLiveClock(): Date {
  return useContext(LiveClockContext);
}
