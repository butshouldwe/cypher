import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export const InChatLog = createContext(false);

export function useChatLog(children: ReactNode) {
  const nested = useContext(InChatLog);
  const [history, setHistory] = useState(() => (nested ? null : children));

  // Orca can process the initial insertion even after the first paint. Keep
  // only that render quiet; new children need the log immediately.
  useEffect(() => {
    if (history == null) return undefined;
    const timer = window.setTimeout(() => setHistory(null), 150);
    return () => window.clearTimeout(timer);
  }, [history]);

  return {
    role: nested ? 'group' : 'log',
    'aria-live': history != null && history === children ? 'off' : undefined,
  } as const;
}
