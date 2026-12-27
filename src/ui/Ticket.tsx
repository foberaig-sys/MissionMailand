import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { PAPER } from './theme';

/** Fahrschein mit gelochten Seiten. `behind` ist die Farbe, die durch die Löcher scheint. */
export function Ticket({ behind, children }: PropsWithChildren<{ behind: string }>) {
  return (
    <View style={styles.ticket}>
      {children}
      <View style={[styles.hole, { left: -14, backgroundColor: behind }]} />
      <View style={[styles.hole, { right: -14, backgroundColor: behind }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: {
    backgroundColor: PAPER.background,
    borderRadius: 14,
    minHeight: 300,
    marginTop: 18,
    paddingVertical: 28,
    paddingHorizontal: 28,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hole: { position: 'absolute', top: '50%', width: 28, height: 28, borderRadius: 14 },
});
