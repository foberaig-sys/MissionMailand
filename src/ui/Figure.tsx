import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { colorOf, playerName } from '../game/game';
import { useGame } from '../store';
import { Avatar } from './Avatar';
import { figureFor } from './avatars';
import { haptic } from './haptics';

/** Seitenverhältnis der freigestellten Bilder. Alle stehen auf derselben Bodenlinie. */
const RATIO = 440 / 980;
const FLOOR = 22;

/** Bühne, auf die die Person als Ganzkörperfigur springt und dann ihre eigene Pose einnimmt. `height`: ohne Bühne, direkt auf dem Hintergrund.
 * `waiting`: Die Person steht still da und nimmt ihre Pose erst ein, wenn sie an der Reihe ist, etwa beim Wischen. `stage`: Höhe der Bühne. */
export function Figure({ player, height: free, stage: wanted, waiting }: { player: number; height?: number; stage?: number; waiting?: boolean }) {
  const { state } = useGame();
  const { height: screen } = useWindowDimensions();
  const figure = figureFor(state.names[player]);
  const [enter] = useState(() => new Animated.Value(0));
  const [hop] = useState(() => new Animated.Value(0));
  const [pose] = useState(() => new Animated.Value(0));
  const known = figure !== undefined;
  /** Steht schon auf der Bühne und muss nicht mehr hereinspringen. */
  const standing = useRef(false);

  useEffect(() => {
    if (!known) return;
    let animation: Animated.CompositeAnimation | undefined;
    let landing: ReturnType<typeof setTimeout> | undefined;
    let left = false;
    const native = { useNativeDriver: Platform.OS !== 'web' };
    if (waiting) {
      standing.current = true;
      enter.setValue(1);
      hop.setValue(0);
      animation = Animated.timing(pose, { toValue: 0, duration: 150, ...native });
      animation.start();
      return () => animation?.stop();
    }
    const already = standing.current;
    standing.current = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (left) return;
      if (reduce) {
        // Ohne Bewegung: gleich in der Pose einblenden.
        enter.setValue(1);
        animation = Animated.timing(pose, { toValue: 1, duration: 300, ...native });
      } else {
        // Beim ersten Mal springt sie herein, sobald das Blatt hochgefahren ist.
        animation = Animated.sequence([
          Animated.delay(already ? 60 : 300),
          Animated.spring(enter, { toValue: 1, stiffness: 130, damping: 13, mass: 1, restDisplacementThreshold: 0.01, restSpeedThreshold: 0.1, ...native }),
          Animated.delay(already ? 0 : 150),
          Animated.parallel([
            Animated.sequence([
              Animated.timing(hop, { toValue: 1, duration: 190, easing: Easing.out(Easing.quad), ...native }),
              Animated.spring(hop, { toValue: 0, stiffness: 280, damping: 15, mass: 1, ...native }),
            ]),
            Animated.sequence([Animated.delay(130), Animated.timing(pose, { toValue: 1, duration: 110, ...native })]),
          ]),
        ]);
        if (!already) landing = setTimeout(haptic.open, 700);
      }
      animation.start();
    });
    return () => {
      left = true;
      clearTimeout(landing);
      animation?.stop();
    };
  }, [known, waiting, enter, hop, pose]);

  if (!figure) return <Avatar player={player} size={free ? Math.min(free * 0.6, 200) : 96} ring={!!free} />;

  const stage = free ?? wanted ?? Math.min(screen * 0.5, 460);
  const height = stage - FLOOR - 26;
  const size = { width: height * RATIO, height };
  const translateY = Animated.add(
    enter.interpolate({ inputRange: [0, 1], outputRange: [stage, 0] }),
    hop.interpolate({ inputRange: [0, 1], outputRange: [0, -26] }),
  );
  const shadow = Animated.multiply(enter, hop.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] }));

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={playerName(state, player)} style={[styles.stage, { height: stage, backgroundColor: free ? 'transparent' : colorOf(state, player).color }]}>
      <Animated.View style={[styles.shadow, { backgroundColor: '#000000', width: height * 0.4, height: height * 0.4, bottom: FLOOR + 6 - height * 0.2, transform: [{ scaleX: shadow }, { scaleY: 0.12 }] }]} />
      <Animated.View style={[styles.figure, size, { transform: [{ translateY }] }]}>
        <Animated.Image
          source={figure.stand}
          style={[StyleSheet.absoluteFill, size, { opacity: Animated.subtract(1, pose) }]}
          accessibilityIgnoresInvertColors
        />
        <Animated.Image source={figure.pose} style={[StyleSheet.absoluteFill, size, { opacity: pose }]} accessibilityIgnoresInvertColors />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'stretch', alignItems: 'center', overflow: 'hidden', borderRadius: 28, borderCurve: 'continuous' },
  figure: { position: 'absolute', bottom: FLOOR },
  shadow: { position: 'absolute', borderRadius: 999, opacity: 0.2 },
});
