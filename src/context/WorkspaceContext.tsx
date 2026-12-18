import React, { createContext, useContext, useState } from 'react';

interface WorkspaceContextValue {
  activeWorkspaceId: string; // '' means All Workspaces
  setActiveWorkspaceId: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    () => localStorage.getItem('devboard_workspace_id') || ''
  );

  const handleSetWorkspace = (id: string) => {
    setActiveWorkspaceId(id);
    if (id) {
      localStorage.setItem('devboard_workspace_id', id);
    } else {
      localStorage.removeItem('devboard_workspace_id');
    }
  };

  return (
    <WorkspaceContext.Provider value={{ activeWorkspaceId, setActiveWorkspaceId: handleSetWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
