import { useEffect, useState } from "react";

export function useResourceQuery<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ key: string; data: T | null; error: string }>({ key: "", data: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ key, data, error: "" });
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setState({ key, data: null, error: cause instanceof Error ? cause.message : "The data could not be loaded." });
    });
    return () => controller.abort();
  }, [key, load]);
  const current = state.key === key;
  return { data: current ? state.data : null, error: current ? state.error : "", loading: !current };
}
