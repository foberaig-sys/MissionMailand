import { SymbolView, type SFSymbol } from 'expo-symbols';
import { View } from 'react-native';

/** SF Symbol. Im Browser (nur Entwicklungsvorschau) erscheint ein Platzhalter. */
export function Symbol({ name, size = 20, color }: { name: SFSymbol; size?: number; color: string }) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      fallback={<View style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: color, opacity: 0.6 }} />}
    />
  );
}
