import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

import type { MapHandle, MapViewProps } from './mapTypes';
import type { FromPage, ToPage } from './page/messages';

/** Gemeinsamer Teil der Kartenansicht: hält die Seite aktuell und reicht Nachrichten durch. */
export function useMapBridge({ markers, route, me, onMessage, onReady, ref }: MapViewProps, post: (message: ToPage) => void) {
  const [ready, setReady] = useState(0);
  const send = useCallback((message: ToPage) => post(message), [post]);
  useImperativeHandle(ref, (): MapHandle => ({ send }), [send]);

  useEffect(() => {
    if (ready) send({ type: 'show', markers, route, me });
  }, [ready, send, markers, route, me]);

  const readyRef = useRef(onReady);
  useEffect(() => {
    readyRef.current = onReady;
  });
  useEffect(() => {
    if (ready) readyRef.current?.({ send });
  }, [ready, send]);

  return (text: string) => {
    let message: FromPage;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    if (message.type === 'ready') setReady((n) => n + 1);
    else onMessage?.(message);
  };
}
