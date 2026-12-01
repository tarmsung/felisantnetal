"use client";

import { createContext, useContext, useEffect, useState } from "react";

export interface HeaderOverride {
  title: string;
  subtitle?: string;
}

interface PageHeaderContextValue {
  override: HeaderOverride | null;
  setOverride: (override: HeaderOverride | null) => void;
}

const PageHeaderContext = createContext<PageHeaderContextValue | null>(null);

export function PageHeaderProvider({ children }: { children: React.ReactNode }) {
  const [override, setOverride] = useState<HeaderOverride | null>(null);
  return (
    <PageHeaderContext.Provider value={{ override, setOverride }}>
      {children}
    </PageHeaderContext.Provider>
  );
}

export function usePageHeaderContext(): PageHeaderContextValue {
  const ctx = useContext(PageHeaderContext);
  if (!ctx) {
    throw new Error("usePageHeaderContext must be used within PageHeaderProvider");
  }
  return ctx;
}

export function usePageHeader(override: HeaderOverride | null) {
  const { setOverride } = usePageHeaderContext();
  const title = override?.title;
  const subtitle = override?.subtitle;

  useEffect(() => {
    setOverride(title ? { title, subtitle } : null);
    return () => setOverride(null);
  }, [title, subtitle, setOverride]);
}
