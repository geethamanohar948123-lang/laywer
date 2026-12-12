import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const CaseContext = createContext(null);
const CHANNEL_NAME = 'vakilsab_realtime_sync';

export function CaseProvider({ children }) {
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerSync = (reason = 'LOCAL_UPDATE') => {
    setRefreshTick((t) => t + 1);
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage({ reason, ts: Date.now() });
        ch.close();
      }
    } catch {
      // ignore if BroadcastChannel unsupported
    }
  };

  useEffect(() => {
    let ch = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(CHANNEL_NAME);
        ch.onmessage = () => {
          setRefreshTick((t) => t + 1);
        };
      }
    } catch {
      // ignore
    }

    // Keep Render backend warm while portal tabs are open (every 4 min to prevent 15-min idle sleep)
    const keepAlive = setInterval(() => {
      api.get('/health').catch(() => {});
    }, 4 * 60 * 1000);

    return () => {
      if (ch) ch.close();
      clearInterval(keepAlive);
    };
  }, []);

  return (
    <CaseContext.Provider value={{ selectedCaseId, setSelectedCaseId, refreshTick, triggerSync }}>
      {children}
    </CaseContext.Provider>
  );
}

export function useCaseSync() {
  return useContext(CaseContext);
}
