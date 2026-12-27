import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Aktuelle Zeit, etwa viermal pro Minute und beim Zurückkehren in die App aufgefrischt. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = setInterval(update, 15_000);
    const sub = AppState.addEventListener('change', (status) => status === 'active' && update());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return now;
}
