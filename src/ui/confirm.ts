import { Alert, Platform } from 'react-native';

/** Rückfrage vor Aktionen, die sich nicht zurücknehmen lassen. */
export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    // Alert gibt es im Browser nicht (nur für die Entwicklungsvorschau).
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Abbrechen', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
