// Vibrate / beep after a scan, controlled from Settings.
import {Image, NativeModules, Platform, Vibration} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const VIBRATE_KEY = '@vibrate';
const BEEP_KEY = '@beep';

// react-native-sound's JS wrapper crashes on RN 0.79 (it calls a module that is
// now an ES default export), so use its native module directly.
const {RNSound} = NativeModules;
const BEEP = 1; // player key
let beepReady = false;

export async function loadFeedbackSettings() {
  const vibrate = await AsyncStorage.getItem(VIBRATE_KEY);
  const sound = await AsyncStorage.getItem(BEEP_KEY);
  return {vibrate: vibrate !== 'false', beep: sound === 'true'}; // vibrate on, beep off by default
}

export const saveVibrate = on => AsyncStorage.setItem(VIBRATE_KEY, JSON.stringify(on));
export const saveBeep = on => AsyncStorage.setItem(BEEP_KEY, JSON.stringify(on));

export function playBeep() {
  if (!RNSound) {
    return;
  }
  if (beepReady) {
    RNSound.stop(BEEP, () => RNSound.play(BEEP, () => {}));
    return;
  }
  // Audible with the ring switch off, without stopping other audio.
  RNSound.setCategory('Playback', true);
  const file =
    Platform.OS === 'android'
      ? 'beep' // res/raw/beep.mp3
      : Image.resolveAssetSource(require('../assets/beep.mp3')).uri;
  RNSound.prepare(file, BEEP, {}, error => {
    if (error) {
      console.warn('Beep failed to load', error);
      return;
    }
    beepReady = true;
    RNSound.play(BEEP, () => {});
  });
}

export function scanFeedback(settings, kind) {
  if (settings.vibrate) {
    Vibration.vibrate(kind === 'valid' ? 200 : Platform.OS === 'ios' ? [0, 350] : [0, 100, 120, 100]);
  }
  if (settings.beep && kind === 'valid') {
    playBeep();
  }
}
