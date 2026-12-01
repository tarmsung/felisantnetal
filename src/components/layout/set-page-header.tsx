"use client";

import { usePageHeader } from "@/lib/contexts/page-header-context";

export function SetPageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  usePageHeader({ title, subtitle });
  return null;
}
