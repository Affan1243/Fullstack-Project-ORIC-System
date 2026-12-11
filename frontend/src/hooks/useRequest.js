import { useCallback, useEffect, useState } from 'react';
import { api, apiMessage } from '../api/client';

export function queryPath(path, filters) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined));
  return query.size ? `${path}?${query}` : path;
}

export function useRequest(path, pollInterval) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({});
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    if (!path) return;
    let controller;
    function load() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      api.get(path, { signal }).then(({ data }) => {
        if (!signal.aborted) setState({ path, version, result: data });
      }).catch((error) => {
        if (!signal.aborted) setState({
          path, version, status: error.response?.status,
          error: apiMessage(error, 'Could not load this information.'),
        });
      });
    }
    load();
    const timer = pollInterval ? setInterval(load, pollInterval) : undefined;
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [path, version, pollInterval]);

  const current = path && state.path === path && state.version === version;
  return { ...(current ? state : {}), previousResult: state.path === path ? state.result : undefined, loading: !!path && !current, reload };
}
