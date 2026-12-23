"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { vibrate } from "@/lib/haptics";

export function ChallengeAcceptButton() {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    router.prefetch("/play");
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [router]);

  function acceptChallenge() {
    if (accepting) return;

    setAccepting(true);
    vibrate([18, 40, 28]);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(() => router.push("/play"), reducedMotion ? 150 : 900);
  }

  return (
    <button
      className={`intro-accept${accepting ? " is-accepting" : ""}`}
      type="button"
      onClick={acceptChallenge}
      aria-busy={accepting}
    >
      <span className="intro-accept-content">
        <svg className="intro-accept-check" viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="14" />
          <path d="m9.5 16.5 4.2 4.2 8.9-9.4" />
        </svg>
        <span>Challenge Accepted!</span>
      </span>
      <span className="intro-accept-spark intro-accept-spark-one" aria-hidden="true" />
      <span className="intro-accept-spark intro-accept-spark-two" aria-hidden="true" />
      <span className="intro-accept-spark intro-accept-spark-three" aria-hidden="true" />
      <span className="intro-accept-spark intro-accept-spark-four" aria-hidden="true" />
    </button>
  );
}
