import { useCallback, useEffect, useState } from 'react';

// Runs an async loader whenever `deps` (primitive values) change and tracks
// { data, error, isLoading }. Previous data is kept while reloading, so lists do not
// flash empty between filters. Results from an outdated request are ignored.
export default function useAsync(load, deps) {
  const [reloadCount, setReloadCount] = useState(0);
  const requestKey = JSON.stringify([...deps, reloadCount]);
  const [state, setState] = useState({ key: null, data: undefined, error: null });

  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) setState({ key: requestKey, data, error: null });
      })
      .catch((error) => {
        if (active) setState((current) => ({ key: requestKey, data: current.data, error }));
      });
    return () => {
      active = false;
    };
    // The request key captures every input that should trigger a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const setData = useCallback(
    (update) =>
      setState((current) => ({
        ...current,
        data: typeof update === 'function' ? update(current.data) : update,
      })),
    [],
  );

  const isCurrent = state.key === requestKey;
  return { data: state.data, error: isCurrent ? state.error : null, isLoading: !isCurrent, reload, setData };
}
