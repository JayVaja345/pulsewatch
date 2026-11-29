
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    console.log("PulseWatch AutoRefresh mounted");

    const interval = setInterval(() => {
      console.log("Refreshing monitor data...");
      router.refresh();
    }, 10000);

    return () => {
      clearInterval(interval);
      console.log("PulseWatch AutoRefresh cleaned up");
    };
  }, [router]);

  return null;
}
