"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

type Result = "copied" | "failed";

/** Copies text, and tells for a moment how that went. */
export function CopyButton({
  children,
  getText,
  what,
}: {
  readonly children: ReactNode;
  readonly getText: () => string;
  /** What gets copied, for screen readers. */
  readonly what: string;
}) {
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    if (!result) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setResult(undefined);
    }, 2_500);
    return () => {
      clearTimeout(timer);
    };
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getText());
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  return (
    <>
      <button
        aria-label={result ? undefined : `Copy ${what}`}
        className="doc-button"
        data-success={result === "copied" || undefined}
        type="button"
        onClick={() => void copy()}
      >
        {result === "copied" ? (
          <Check aria-hidden="true" size={16} />
        ) : (
          <Copy aria-hidden="true" size={16} />
        )}
        <span>
          {result === "copied" ? "Copied" : result === "failed" ? "Not allowed" : children}
        </span>
      </button>
      <span className="bench-status" role="status">
        {result === "copied"
          ? `The ${what} is on your clipboard.`
          : result === "failed"
            ? `Your browser did not let the ${what} be copied.`
            : ""}
      </span>
    </>
  );
}
