import { useCallback, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';

import type { MapViewProps } from './mapTypes';
import { MAP_PAGE } from './page/html.generated';
import type { ToPage } from './page/messages';
import { useMapBridge } from './useMapBridge';

// Die https-Adresse macht die Seite zum „sicheren Kontext“. Nur dann gibt iOS den Video-Encoder frei.
const source = { html: MAP_PAGE, baseUrl: 'https://localhost/' };

/** Karte (MapLibre) in einer WebView. Die Seite steckt in der App, nur Kartenbilder kommen aus dem Netz. */
export function MapView(props: MapViewProps) {
  const view = useRef<WebView<object>>(null);
  const [life, setLife] = useState(0);
  const post = useCallback((message: ToPage) => view.current?.injectJavaScript(`window.receive(${JSON.stringify(message)});true;`), []);
  const receive = useMapBridge(props, post);
  return (
    <WebView<object>
      key={life}
      ref={view}
      source={source}
      originWhitelist={['*']}
      onMessage={(e) => receive(e.nativeEvent.data)}
      // iOS beendet die Karte bei Speichermangel. Dann neu laden; der Weg liegt sicher in der App.
      onContentProcessDidTerminate={() => {
        props.onMessage?.({ type: 'error', message: 'Die Karte wurde neu geladen.' });
        setLife((n) => n + 1);
      }}
      onShouldStartLoadWithRequest={(request) => request.url.startsWith('https://localhost') || request.url.startsWith('about:')}
      bounces={false}
      scrollEnabled={false}
      allowsLinkPreview={false}
      style={{ flex: 1, backgroundColor: '#ECE9E2' }}
    />
  );
}
