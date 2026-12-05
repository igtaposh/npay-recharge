import { useEffect, useState } from "react";
import { api, errorMessage } from "../data/api";

export function useRetailerData<T>(path: string | null, revision = 0) {
  const [result, setResult] = useState<{
    path: string;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    if (!path) return;
    let active = true;
    void api.request<T>(path).then(
      ({ data }) => {
        if (active) setResult({ path, data });
      },
      (error: unknown) => {
        if (active) setResult({ path, error: errorMessage(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [path, revision]);
  return path && result?.path === path ? result : undefined;
}
