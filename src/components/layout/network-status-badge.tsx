"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function NetworkStatusBadge() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOnline(navigator.onLine);
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold",
        online
          ? "border-[#C8EBDA] bg-accent text-success"
          : "border-warning/30 bg-warning/10 text-warning",
      )}
    >
      <span
        className={cn(
          "h-[7px] w-[7px] rounded-full",
          online ? "bg-success" : "bg-warning",
        )}
      />
      {online ? "Online" : "Offline — changes may not save"}
    </div>
  );
}
