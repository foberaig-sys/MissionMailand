// Nur für die Entwicklungsvorschau im Browser.
import { useCallback, useEffect, useRef } from 'react';

import type { MapViewProps } from './mapTypes';
import { MAP_PAGE } from './page/html.generated';
import type { ToPage } from './page/messages';
import { useMapBridge } from './useMapBridge';

export function MapView(props: MapViewProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const post = useCallback((message: ToPage) => (frame.current?.contentWindow as any)?.receive?.(message), []);
  const receive = useMapBridge(props, post);
  const handler = useRef(receive);
  useEffect(() => {
    handler.current = receive;
  });
  useEffect(() => {
    const listen = (e: MessageEvent) => e.source === frame.current?.contentWindow && handler.current(e.data);
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);
  return <iframe ref={frame} title="Karte" srcDoc={MAP_PAGE} style={{ flex: 1, border: 0, width: '100%', height: '100%' }} />;
}
