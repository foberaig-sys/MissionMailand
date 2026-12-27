import type { ImageSourcePropType } from 'react-native';

/**
 * Avatare je Platz (Person 1 bis 6). Quadratische Bilder nach assets/avatars/ legen und hier eintragen, z. B.
 * require('../../assets/avatars/1.png'). Sie erscheinen dann überall in der App. null = Anfangsbuchstabe.
 */
export const AVATARS: readonly (ImageSourcePropType | null)[] = [null, null, null, null, null, null];
