import { Alert, Platform } from 'react-native';

/**
 * Pop-up helpers. On phones they use the native Alert dialog.
 * (On web, React Native's Alert does nothing, so we fall back to the browser's dialogs.)
 */
const web = globalThis as unknown as { alert?: (m: string) => void; confirm?: (m: string) => boolean };

/** Simple message with one OK button. onOk runs after the user closes it. */
export function showMessage(title: string, message: string, onOk?: () => void, okText = 'OK'): void {
  if (Platform.OS === 'web') {
    web.alert?.(`${title}\n\n${message}`);
    onOk?.();
    return;
  }
  Alert.alert(title, message, [{ text: okText, onPress: onOk }], { cancelable: !onOk });
}

/** "Are you sure?" dialog. onConfirm runs only if the user taps the confirm button. */
export function confirmAction(
  title: string,
  message: string,
  confirmText: string,
  onConfirm: () => void,
  options: { cancelText?: string; destructive?: boolean } = {},
): void {
  const { cancelText = 'Cancel', destructive = true } = options;
  if (Platform.OS === 'web') {
    if (web.confirm?.(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}
