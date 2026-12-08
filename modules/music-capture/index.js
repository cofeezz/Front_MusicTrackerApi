import { Platform } from 'react-native';
import { requireNativeModule } from 'expo';

let native = null;
if (Platform.OS === 'android') {
  try {
    native = requireNativeModule('MusicCapture');
  } catch (error) {
    native = null;
  }
}

export const captureSupported = native !== null;

export function isAccessGranted() {
  return native ? native.isAccessGranted() : false;
}

export function openAccessSettings() {
  if (native) {
    native.openAccessSettings();
  }
}

export function peekListens() {
  return native ? native.peekListens() : [];
}

export function ackListens(ids) {
  if (native && ids.length > 0) {
    native.ackListens(ids);
  }
}
