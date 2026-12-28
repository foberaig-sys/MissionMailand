import type { FromPage, ToPage } from './page/messages';

export type MapHandle = { send: (message: ToPage) => void };
export type MapViewProps = {
  markers: Extract<ToPage, { type: 'show' }>['markers'];
  route: Extract<ToPage, { type: 'show' }>['route'];
  me: Extract<ToPage, { type: 'show' }>['me'];
  /** Alles außer „ready“, das regelt die Karte selbst. */
  onMessage?: (message: Exclude<FromPage, { type: 'ready' }>) => void;
  /** Karte ist (wieder) bereit, etwa um den Ausschnitt zu setzen. */
  onReady?: (map: MapHandle) => void;
  ref?: React.Ref<MapHandle>;
};
