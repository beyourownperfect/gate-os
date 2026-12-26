// The address after # says which screen is open, for example #/topic/arrays/note/addr
import { useEffect, useState } from 'react';

const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);

export function useRoute(): string[] {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const change = () => setRoute(read());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return route;
}
export const go = (path: string) => { location.hash = `#/${path}`; };
