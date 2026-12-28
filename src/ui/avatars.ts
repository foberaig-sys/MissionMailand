import type { ImageSourcePropType } from 'react-native';

/** Bild je Person, erkannt an den ersten zwei Buchstaben des Namens. So passt es auch zu Spitznamen und auf jedem Platz. */
const AVATARS: Record<string, ImageSourcePropType> = {
  el: require('../../assets/avatars/elissa.png'),
  fe: require('../../assets/avatars/felix.png'),
  lu: require('../../assets/avatars/lukas.png'),
  mi: require('../../assets/avatars/mischa.png'),
  pa: require('../../assets/avatars/patrik.png'),
  va: require('../../assets/avatars/vali.png'),
};

export const avatarFor = (name: string): ImageSourcePropType | undefined => AVATARS[name.trim().slice(0, 2).toLowerCase()];
