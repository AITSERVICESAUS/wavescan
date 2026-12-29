import React, {Component} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

import {apiFetch} from '../api/http';
import CustomAlert from '../components/CustomAlert';
import FormScreen from '../components/glass/FormScreen';
import GlassButton from '../components/glass/GlassButton';
import GlassField from '../components/glass/GlassField';
import ScreenHeader from '../components/glass/ScreenHeader';
import {BRAND, C} from '../components/glass/tokens';

const STEPS = {
  1: {
    header: 'Reset Password',
    title: 'Forgot your password?',
    subtitle: 'We’ll send a 6-digit verification code to your email.',
  },
  2: {
    header: 'Verification Code',
    title: 'Check your email',
    subtitle: 'Enter the 6-digit code we sent to your address.',
  },
  3: {
    header: 'Set New Password',
    title: 'Create a new password',
    subtitle: 'Use at least 10 characters.',
  },
};

const Link = ({text, onPress, disabled}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    disabled={disabled}
    style={({pressed}) => [styles.link, (pressed || disabled) && styles.pressed]}>
    <Text style={styles.linkText}>{text}</Text>
  </Pressable>
);

async function postJson(url, path, body) {
  const res = await apiFetch(url + path, {
    method: 'POST',
    headers: {Accept: 'application/json', 'Content-Type': 'application/json'},
    body: JSON.stringify(body || {}),
  });
  return res.json();
}

class ResetPassword extends Component {
  constructor(props) {
    super(props);

    const passedUrl = props.route?.params?.url;
    this.state = {
      url: passedUrl || 'https://staging5.ticketwave.com.au/',
      step: 1, // 1=email, 2=otp, 3=new password

      email: '',
      code: '',
      resetToken: '',

      newPassword: '',
      confirmPassword: '',

      loading: false,

      alertVisible: false,
      alertTitle: '',
      alertMessage: '',
      alertHideButton: false,
    };
  }

  showAlert = (title, message, hideButton = false) => {
    this.setState({
      alertVisible: true,
      alertTitle: title,
      alertMessage: message,
      alertHideButton: hideButton,
    });
  };

  hideAlert = () => {
    this.setState({alertVisible: false});
  };

  isValidEmail = (v) => {
    const s = String(v || '').trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  };

  // STEP 1: Send OTP
  sendCode = async () => {
    const {url, email} = this.state;

    if (!url || !url.endsWith('/')) {
      this.showAlert('Validation Error', 'URL must end with a trailing slash (/).');
      return;
    }

    if (!this.isValidEmail(email)) {
      this.showAlert('Validation Error', 'Please enter a valid email address.');
      return;
    }

    this.setState({loading: true});
    try {
      const json = await postJson(url, 'wp-json/meup/v1/forgot_password/', {email: email.trim()});

      // Backend always returns SUCCESS to prevent enumeration.
      this.showAlert('Code Sent', json?.msg || 'If the account exists, we sent a verification code.');
      this.setState({step: 2});
    } catch (e) {
      console.error(e);
      this.showAlert('Error', e.message || 'Something went wrong.');
    } finally {
      this.setState({loading: false});
    }
  };

  // STEP 2: Verify OTP -> get reset_token
  verifyCode = async () => {
    const {url, email, code} = this.state;

    if (!this.isValidEmail(email)) {
      this.showAlert('Validation Error', 'Please enter a valid email address.');
      return;
    }
    if (!/^\d{6}$/.test(String(code).trim())) {
      this.showAlert('Validation Error', 'Enter the 6-digit code.');
      return;
    }

    this.setState({loading: true});
    try {
      const json = await postJson(url, 'wp-json/meup/v1/verify_reset_code/', {
        email: email.trim(),
        code: String(code).trim(),
      });

      if (json?.status === 'SUCCESS' && json?.reset_token) {
        this.showAlert('Verified', 'Code verified. Please set a new password.');
        this.setState({resetToken: json.reset_token, step: 3});
      } else {
        this.showAlert('Invalid Code', json?.msg || 'Invalid code or expired.');
      }
    } catch (e) {
      console.error(e);
      this.showAlert('Error', e.message || 'Something went wrong.');
    } finally {
      this.setState({loading: false});
    }
  };

  resendCode = async () => {
    const {url, email} = this.state;

    if (!this.isValidEmail(email)) {
      this.showAlert('Validation Error', 'Please enter a valid email address.');
      return;
    }

    this.setState({loading: true});
    try {
      const json = await postJson(url, 'wp-json/meup/v1/resend_reset_code/', {
        email: email.trim(),
      });

      this.showAlert('Code Sent', json?.msg || 'If the account exists, we sent a verification code.');
    } catch (e) {
      console.error(e);
      this.showAlert('Error', e.message || 'Something went wrong.');
    } finally {
      this.setState({loading: false});
    }
  };

  // STEP 3: Reset password
  resetPassword = async () => {
    const {url, email, resetToken, newPassword, confirmPassword} = this.state;

    if (!resetToken || resetToken.length < 20) {
      this.showAlert('Error', 'Reset token missing. Please verify the code again.');
      this.setState({step: 2});
      return;
    }

    if (String(newPassword).trim().length < 10) {
      this.showAlert('Validation Error', 'Password must be at least 10 characters.');
      return;
    }

    if (String(newPassword) !== String(confirmPassword)) {
      this.showAlert('Validation Error', 'Passwords do not match.');
      return;
    }

    this.setState({loading: true});
    try {
      const json = await postJson(url, 'wp-json/meup/v1/reset_password/', {
        email: email.trim(),
        reset_token: resetToken,
        new_password: newPassword,
      });

      if (json?.status === 'SUCCESS') {
        this.showAlert('Success', 'Password updated successfully.', true);

        // go back to login after a moment
        setTimeout(() => {
          this.hideAlert();
          this.props.navigation.goBack();
        }, 1200);
      } else {
        this.showAlert('Failed', json?.msg || 'Reset token invalid or expired.');
      }
    } catch (e) {
      console.error(e);
      this.showAlert('Error', e.message || 'Something went wrong.');
    } finally {
      this.setState({loading: false});
    }
  };

  render() {
    const {email, code, newPassword, confirmPassword, step, loading} = this.state;
    const {header, title, subtitle} = STEPS[step];

    return (
      <>
        <FormScreen top={10}>
          <ScreenHeader title={header} onBack={() => this.props.navigation.goBack()} />

          <View style={styles.progress}>
            {[1, 2, 3].map(n =>
              n <= step ? (
                <LinearGradient
                  key={n}
                  colors={BRAND}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={styles.bar}
                />
              ) : (
                <View key={n} style={[styles.bar, styles.barEmpty]} />
              ),
            )}
          </View>

          <Text style={styles.step}>Step {step} of 3</Text>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>

          {step !== 3 && (
            <GlassField
              key="email"
              label="Email"
              placeholder="username@gmail.com"
              keyboardType="email-address"
              textContentType="username"
              autoComplete="email"
              value={email}
              onChangeText={t => this.setState({email: t})}
            />
          )}

          {step === 1 && (
            <GlassButton
              icon="mail-outline"
              text={loading ? 'Sending...' : 'Send Code'}
              onPress={this.sendCode}
              disabled={loading}
            />
          )}

          {step === 2 && (
            <>
              <GlassField
                label="6-digit Code"
                placeholder="123456"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChangeText={t => this.setState({code: t.replace(/[^0-9]/g, '')})}
              />
              <GlassButton
                text={loading ? 'Verifying...' : 'Verify Code'}
                onPress={this.verifyCode}
                disabled={loading}
              />
              <Link text="Resend code" onPress={this.resendCode} disabled={loading} />
            </>
          )}

          {step === 3 && (
            <>
              <GlassField
                label="New Password"
                placeholder="New password"
                password
                textContentType="newPassword"
                autoComplete="new-password"
                value={newPassword}
                onChangeText={t => this.setState({newPassword: t})}
              />
              <GlassField
                label="Confirm Password"
                placeholder="Confirm password"
                password
                textContentType="newPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChangeText={t => this.setState({confirmPassword: t})}
              />
              <GlassButton
                text={loading ? 'Updating...' : 'Update Password'}
                onPress={this.resetPassword}
                disabled={loading}
              />
              <Link
                text="Back to code verification"
                onPress={() => this.setState({step: 2})}
                disabled={loading}
              />
            </>
          )}
        </FormScreen>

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
  progress: {flexDirection: 'row', gap: 8, marginBottom: 16},
  bar: {flex: 1, height: 4, borderRadius: 2, overflow: 'hidden'},
  barEmpty: {backgroundColor: 'rgba(255,255,255,0.12)'},
  step: {color: C.muted, fontSize: 12, lineHeight: 16},
  title: {color: C.text, fontSize: 24, lineHeight: 34, fontWeight: '800'},
  subtitle: {color: C.muted, fontSize: 14, lineHeight: 20, marginBottom: 16},
  link: {alignSelf: 'center', minHeight: 44, paddingHorizontal: 16, marginTop: 6, justifyContent: 'center'},
  linkText: {color: C.pink, fontSize: 16, fontWeight: '600', textDecorationLine: 'underline'},
  pressed: {opacity: 0.6},
});

export default ResetPassword;
