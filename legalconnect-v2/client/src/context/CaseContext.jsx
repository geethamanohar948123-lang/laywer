import React, { createContext, useContext, useState } from 'react';

const CaseContext = createContext(null);

export function CaseProvider({ children }) {
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerSync = () => setRefreshTick((t) => t + 1);

  return (
    <CaseContext.Provider value={{ selectedCaseId, setSelectedCaseId, refreshTick, triggerSync }}>
      {children}
    </CaseContext.Provider>
  );
}

export function useCaseSync() {
  return useContext(CaseContext);
}
