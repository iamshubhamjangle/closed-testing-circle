"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/cohort-phase";

/**
 * Live countdown to `to`, on the server's (cohort) clock. `serverNow` is the server time when the
 * data was produced; the first render uses it as-is so server and client markup match.
 */
export function Countdown({
  to,
  serverNow,
  onDone,
  className,
}: {
  to: number;
  serverNow: number;
  /** Called once when the countdown reaches zero (e.g. to refetch the next phase). */
  onDone?: () => void;
  className?: string;
}) {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const skew = serverNow - Date.now();
    let fired = serverNow >= to;
    const id = setInterval(() => {
      const t = Date.now() + skew;
      setNow(t);
      if (!fired && t >= to) {
        fired = true;
        onDone?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [serverNow, to, onDone]);

  return (
    <time dateTime={new Date(to).toISOString()} className={className}>
      {formatCountdown(to - now)}
    </time>
  );
}
