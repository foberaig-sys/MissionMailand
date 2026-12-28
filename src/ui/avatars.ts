import type { ImageSourcePropType } from 'react-native';

import { FACES } from './faces.generated';

/** Bild je Person, erkannt an den ersten zwei Buchstaben des Namens. So passt es auch zu Spitznamen und auf jedem Platz. */
const AVATARS: Record<string, ImageSourcePropType> = {
  el: require('../../assets/avatars/elissa.png'),
  fe: require('../../assets/avatars/felix.png'),
  lu: require('../../assets/avatars/lukas.png'),
  mi: require('../../assets/avatars/mischa.png'),
  pa: require('../../assets/avatars/patrik.png'),
  va: require('../../assets/avatars/vali.png'),
};

type FigureImages = { stand: ImageSourcePropType; pose: ImageSourcePropType };

/** Ganzkörperfiguren, freigestellt: erst gerade stehend, dann in der eigenen Pose. */
const FIGURES: Record<string, FigureImages> = {
  el: { stand: require('../../assets/figures/elissa-stand.png'), pose: require('../../assets/figures/elissa-pose.png') },
  fe: { stand: require('../../assets/figures/felix-stand.png'), pose: require('../../assets/figures/felix-pose.png') },
  lu: { stand: require('../../assets/figures/lukas-stand.png'), pose: require('../../assets/figures/lukas-pose.png') },
  mi: { stand: require('../../assets/figures/mischa-stand.png'), pose: require('../../assets/figures/mischa-pose.png') },
  pa: { stand: require('../../assets/figures/patrik-stand.png'), pose: require('../../assets/figures/patrik-pose.png') },
  va: { stand: require('../../assets/figures/vali-stand.png'), pose: require('../../assets/figures/vali-pose.png') },
};

const keyOf = (name: string) => name.trim().slice(0, 2).toLowerCase();

/** Dasselbe Bild klein als Daten-URL, fürs Video. */
export const faceFor = (name: string): string | undefined => FACES[keyOf(name)];
export const avatarFor = (name: string): ImageSourcePropType | undefined => AVATARS[keyOf(name)];
export const figureFor = (name: string): FigureImages | undefined => FIGURES[keyOf(name)];
