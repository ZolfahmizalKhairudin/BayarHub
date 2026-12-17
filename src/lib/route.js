import { useEffect, useState } from 'react';

/** The page path, kept in step with the back button. */
export function useRoute() {
  const [path, setPath] = useState(() => location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener('popstate', on);
    return () => removeEventListener('popstate', on);
  }, []);
  const go = (to, { replace = false } = {}) => {
    if (to !== location.pathname) history[replace ? 'replaceState' : 'pushState'](null, '', to);
    setPath(to);
    window.scrollTo({ top: 0 });
  };
  return [path, go];
}

export const groupCodeIn = (path) => path.match(/^\/g\/([a-z0-9]{8,16})\/?$/)?.[1] ?? null;
