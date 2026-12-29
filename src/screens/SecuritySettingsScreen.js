// Settings: scan feedback, Secure Unlock, account.
import React, {Component} from 'react';
import {Platform, Pressable, StyleSheet, Switch, Text, Vibration, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {deviceRegisterApi, deviceRevokeApi} from '../api/DeviceAuthApi';
import BottomNavBar from '../components/BottomNavBar';
import CustomAlert from '../components/CustomAlert';
import {Card} from '../components/glass/Card';
import FormScreen from '../components/glass/FormScreen';
import GlassButton from '../components/glass/GlassButton';
import {HAS_LIQUID_GLASS} from '../components/glass/GlassSurface';
import ScreenHeader from '../components/glass/ScreenHeader';
import {C} from '../components/glass/tokens';
import LogoutAlert from '../components/LogoutAlert';
import {loadFeedbackSettings, playBeep, saveBeep, saveVibrate} from '../utils/scanFeedback';

// Storage keys
const DEVICE_ID_KEY = '@device_id';
const BIO_ENABLED_KEY = '@bio_enabled';
const BIO_EMAIL_KEY = '@bio_email';
const BIO_TOKEN_PRESENT_KEY = '@bio_token_present';

// Keychain services
const KC_DEVICE_TOKEN_SERVICE = 'meup_device_token';
const KC_DEVICE_ID_SERVICE = 'meup_device_id';

// Helper: store device_id in Keychain so it never drifts away from token
async function getOrCreateDeviceId() {
  try {
    const kc = await Keychain.getGenericPassword({ service: KC_DEVICE_ID_SERVICE });
    if (kc?.password) return kc.password;
  } catch (e) {}

  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = `dev_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }

  try {
    await Keychain.setGenericPassword('device_id', id, { service: KC_DEVICE_ID_SERVICE });
  } catch (e) {}

  return id;
}

async function wipeSecureUnlockLocal() {
  await AsyncStorage.setItem(BIO_ENABLED_KEY, '0');
  await AsyncStorage.setItem(BIO_TOKEN_PRESENT_KEY, '0');
  await AsyncStorage.removeItem(BIO_EMAIL_KEY);

  try {
    await Keychain.resetGenericPassword({ service: KC_DEVICE_TOKEN_SERVICE });
  } catch (e) {}
}

const ToggleRow = ({icon, title, subtitle, ...switchProps}) => (
  <View style={styles.row}>
    <Icon name={icon} size={22} color={C.pink} />
    <View style={styles.rowText}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.rowSubtitle}>{subtitle}</Text>
    </View>
    <View style={HAS_LIQUID_GLASS && styles.wideSwitch}>
      <Switch
        accessibilityLabel={title}
        trackColor={{false: '#3C3C43', true: C.success}}
        thumbColor="#FFFFFF"
        {...switchProps}
      />
    </View>
  </View>
);

export default class SecuritySettingsScreen extends Component {
  state = {
    enabled: false,
    busy: false,
    vibrate: true,
    beep: false,
    askLogout: false,

    alertVisible: false,
    alertTitle: '',
    alertMessage: '',
    alertHideButton: false,
  };

  async componentDidMount() {
    await this.loadState();
  }

  showAlert = (title, message, hideButton = false) => {
    this.setState({
      alertVisible: true,
      alertTitle: title,
      alertMessage: message,
      alertHideButton: hideButton,
    });
  };

  hideAlert = () => this.setState({ alertVisible: false });

  loadState = async () => {
    const enabled = (await AsyncStorage.getItem(BIO_ENABLED_KEY)) === '1';
    this.setState({ enabled, ...(await loadFeedbackSettings()) });
  };

  // Each toggle plays a sample when switched on.
  onVibrate = on => {
    this.setState({vibrate: on});
    saveVibrate(on);
    if (on) {
      Vibration.vibrate(200);
    }
  };

  onBeep = on => {
    this.setState({beep: on});
    saveBeep(on);
    if (on) {
      playBeep();
    }
  };

  // ✅ Back button (like History)
  handleBack = () => {
    this.props.navigation.goBack();
  };

  // ✅ Get the email identity reliably (prevents "Email Missing" loop)
  getIdentityEmail = async () => {
    // Priority:
    // 1) @email (stored on successful normal login)
    // 2) BIO_EMAIL_KEY (if previously enabled)
    const e1 = ((await AsyncStorage.getItem('@email')) || '').trim();
    if (e1) return e1.toLowerCase();

    const e2 = ((await AsyncStorage.getItem(BIO_EMAIL_KEY)) || '').trim();
    if (e2) return e2.toLowerCase();

    return '';
  };

  enableSecureUnlock = async () => {
    if (this.state.busy) return;
    this.setState({ busy: true });

    try {
      const jwt = (await AsyncStorage.getItem('@token')) || '';
      const baseUrl = (await AsyncStorage.getItem('@url')) || '';

      if (!jwt || !baseUrl) {
        this.showAlert(
          'Not Logged In',
          'Please login first. Then enable Secure Unlock from Settings.',
        );
        return;
      }

      const device_id = await getOrCreateDeviceId();
      const email = await this.getIdentityEmail();

      if (!email) {
        this.showAlert(
          'Email Missing',
          'Please login again so we can identify your account, then try enabling Secure Unlock.',
        );
        return;
      }

      // Register device (JWT)
      const label = `WaveScan Secure Unlock`;
      const reg = await deviceRegisterApi(baseUrl, jwt, device_id, label);
      const regData = reg?.json || reg;

      if (!(regData?.status === 'SUCCESS' && regData?.device_token)) {
        this.showAlert(
          'Setup Failed',
          regData?.msg || reg?.raw || 'Could not register this device.',
        );
        return;
      }

      const tokenToStore = regData.device_token;

      // ✅ Store device_token securely
      if (Platform.OS === 'ios') {
        // iOS: biometrics OR passcode
        await Keychain.setGenericPassword('device', tokenToStore, {
          service: KC_DEVICE_TOKEN_SERVICE,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
        });
      } else {
        // ✅ Android: allow biometrics (fingerprint if available) OR device credential (PIN/pattern/password)
        await Keychain.setGenericPassword('device', tokenToStore, {
          service: KC_DEVICE_TOKEN_SERVICE,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
        });
      }

      // Persist flags AFTER Keychain succeeds
      await AsyncStorage.setItem(BIO_ENABLED_KEY, '1');
      await AsyncStorage.setItem(BIO_TOKEN_PRESENT_KEY, '1');
      await AsyncStorage.setItem(BIO_EMAIL_KEY, email.toLowerCase());

      this.setState({ enabled: true });
      this.showAlert('Secure Unlock Enabled', 'This device can now be unlocked quickly.');
    } catch (e) {
      this.showAlert('Error', e?.message || String(e));
    } finally {
      this.setState({ busy: false });
    }
  };

  disableSecureUnlock = async () => {
    if (this.state.busy) return;
    this.setState({ busy: true });

    try {
      const jwt = (await AsyncStorage.getItem('@token')) || '';
      const baseUrl = (await AsyncStorage.getItem('@url')) || '';
      const device_id = await getOrCreateDeviceId();

      // Optional: revoke on server if logged in
      if (jwt && baseUrl) {
        try {
          await deviceRevokeApi(baseUrl, jwt, device_id);
        } catch (e) {
          // ignore revoke failures
        }
      }

      await wipeSecureUnlockLocal();

      this.setState({ enabled: false });
      this.showAlert('Disabled', 'Secure Unlock has been disabled on this device.');
    } catch (e) {
      this.showAlert('Error', e?.message || String(e));
    } finally {
      this.setState({ busy: false });
    }
  };

  changeAccount = async () => {
    if (this.state.busy) return;
    this.setState({ busy: true });

    try {
      // wipe secure unlock
      await wipeSecureUnlockLocal();

      // wipe session + identity
      await AsyncStorage.multiRemove(['@token', '@email']);
      await AsyncStorage.setItem('@isLoggedIn', '0');

      this.showAlert('Account Cleared', 'Please login with a different account.', true);

      setTimeout(() => {
        this.hideAlert();
        this.props.navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      }, 600);
    } catch (e) {
      this.showAlert('Error', e?.message || String(e));
    } finally {
      this.setState({ busy: false });
    }
  };

  onToggle = async (v) => {
    if (v) await this.enableSecureUnlock();
    else await this.disableSecureUnlock();
  };

  render() {
    const {enabled, busy, vibrate, beep} = this.state;

    return (
      <>
        <FormScreen top={10} footer={<BottomNavBar />}>
          <ScreenHeader title="Settings" onBack={this.handleBack} />

          <Text style={styles.section}>SCAN FEEDBACK</Text>
          <Card style={styles.card}>
            <ToggleRow
              icon="vibrate"
              title="Vibrate"
              subtitle="Vibration when scan is done."
              value={vibrate}
              onValueChange={this.onVibrate}
            />
            <ToggleRow
              icon="bell-outline"
              title="Beep"
              subtitle="Beep when scan is done."
              value={beep}
              onValueChange={this.onBeep}
            />
          </Card>

          <Text style={styles.section}>SECURITY</Text>
          <Card style={styles.card}>
            <ToggleRow
              icon="lock-outline"
              title="Secure Unlock"
              subtitle={
                Platform.OS === 'ios'
                  ? 'Unlock WaveScan with Face ID, Touch ID or passcode.'
                  : 'Unlock WaveScan with your fingerprint or screen lock.'
              }
              value={enabled}
              onValueChange={this.onToggle}
              disabled={busy}
            />
            <View style={styles.divider} />
            <Pressable
              accessibilityRole="button"
              onPress={this.changeAccount}
              disabled={busy}
              style={({pressed}) => [styles.link, pressed && styles.pressed]}>
              <Text style={styles.rowTitle}>Change Account</Text>
              <Icon name="chevron-right" size={22} color={C.muted} />
            </Pressable>
          </Card>

          <GlassButton
            variant="danger"
            text="Logout"
            icon={<Icon name="logout" size={18} color={C.dangerText} />}
            onPress={() => this.setState({askLogout: true})}
            disabled={busy}
            style={styles.logout}
          />
        </FormScreen>

        <LogoutAlert
          visible={this.state.askLogout}
          onClose={() => this.setState({askLogout: false})}
        />

        <CustomAlert
          visible={this.state.alertVisible}
          title={this.state.alertTitle}
          message={this.state.alertMessage}
          onClose={this.hideAlert}
          hideButton={this.state.alertHideButton}
        />
      </>
    );
  }
}

const styles = StyleSheet.create({
  section: {color: C.muted, fontSize: 12, letterSpacing: 0.8, marginLeft: 4, marginTop: 8, marginBottom: 8},
  card: {paddingHorizontal: 16, paddingVertical: 8, marginBottom: 8},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8},
  rowText: {flex: 1},
  // iOS 26+ switches are 63x28, but RN 0.79 still lays them out as 51x31.
  wideSwitch: {width: 63, height: 28, alignItems: 'flex-start'},
  rowTitle: {color: C.text, fontSize: 15, fontWeight: '600'},
  rowSubtitle: {color: C.muted, fontSize: 12, lineHeight: 15},
  divider: {height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 6},
  link: {minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  pressed: {opacity: 0.6},
  logout: {marginTop: 8},
});
