import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Severity = "info" | "error";

interface Toast {
  id: number;
  message: string;
  severity: Severity;
}

interface SnackbarContextValue {
  notify: (message: string, severity?: Severity) => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

const AUTO_DISMISS_MS = 5000;

/**
 * Minimal toast host. Kept in the template because almost every app needs one
 * and because it is the seam mutations report failures through.
 */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, severity: Severity = "info") => {
      const id = Date.now() + Math.random();

      setToasts((current) => [...current, { id, message, severity }]);
      window.setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4">
        {toasts.map((toast) => (
          <button
            key={toast.id}
            onClick={() => dismiss(toast.id)}
            className={
              // Both variants are written out in full rather than assembled from
              // fragments: Tailwind scans source text, so a class built at
              // runtime would survive dev and vanish from the production build.
              toast.severity === "error"
                ? "pointer-events-auto w-full max-w-md rounded-lg bg-danger-100 px-4 py-3 text-left text-sm text-danger-600 shadow-lg"
                : "pointer-events-auto w-full max-w-md rounded-lg bg-brand-100 px-4 py-3 text-left text-sm text-brand-700 shadow-lg"
            }
          >
            {toast.message}
          </button>
        ))}
      </div>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): SnackbarContextValue {
  const context = useContext(SnackbarContext);

  if (!context) {
    throw new Error("useSnackbar must be used inside a SnackbarProvider");
  }

  return context;
}
