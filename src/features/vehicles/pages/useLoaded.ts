import { useEffect, useRef, useState } from 'react';
import type { ApiProblem } from '../../../shared/http/apiProblem';

export type LoadResult<Value> = { value: Value } | { problem: ApiProblem | null };

interface Loaded<Value> {
  key: string;
  round: number;
  value: Value | null;
  problem: ApiProblem | null;
}

/**
 * Loads one record for its page (a vehicle, a sold copy). `problem` is set when it cannot be shown; both are null
 * while loading. `reload()` fetches again after an action changed it on the server.
 */
export function useLoaded<Value>(key: string, load: (key: string) => Promise<LoadResult<Value>>) {
  const [round, setRound] = useState(0);
  const [loaded, setLoaded] = useState<Loaded<Value> | null>(null);
  const loadRef = useRef(load);
  useEffect(() => { loadRef.current = load; });

  useEffect(() => {
    let isCurrent = true;
    void loadRef.current(key).then((result) => {
      if (!isCurrent) return;
      setLoaded('value' in result
        ? { key, round, value: result.value, problem: null }
        : { key, round, value: null, problem: result.problem });
    });
    return () => { isCurrent = false; };
  }, [key, round]);

  // A result for another record (the link changed) counts as still loading; a reload keeps the old one on screen.
  const current = loaded?.key === key ? loaded : null;
  return {
    value: current?.value ?? null,
    problem: current?.problem ?? null,
    reload: () => setRound((count) => count + 1),
  };
}
