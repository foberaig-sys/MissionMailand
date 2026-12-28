import { Platform } from 'react-native';

// Alle Schriften liegen iOS bei. Der Browser (nur Vorschau) nimmt eine ähnliche.
const font = (ios: string, web: string) => Platform.select({ ios, default: web })!;

export const FONT = {
  serif: font('Georgia-Bold', 'Georgia, "Liberation Serif", serif'),
  didot: font('Didot-Bold', 'Didot, "Liberation Serif", serif'),
  typewriter: font('AmericanTypewriter-Bold', '"American Typewriter", "Liberation Mono", monospace'),
  marker: font('MarkerFelt-Wide', '"Marker Felt", "Comic Sans MS", sans-serif'),
  heavy: font('AvenirNextCondensed-Heavy', '"Avenir Next Condensed", "Liberation Sans Narrow", sans-serif'),
  round: font('AvenirNext-Heavy', '"Avenir Next", sans-serif'),
  gauge: font('DINAlternate-Bold', '"DIN Alternate", sans-serif'),
};
