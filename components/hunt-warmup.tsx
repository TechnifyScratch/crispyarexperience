"use client";

import { useEffect } from "react";
import { preload } from "react-dom";

export function HuntWarmup() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    preload("/models/crispy-craig.glb", { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
    void import("@/lib/ar/eighthwall-provider")
      .then(({ warmEighthWall }) => warmEighthWall())
      .catch(() => {});
  }, []);

  return null;
}
