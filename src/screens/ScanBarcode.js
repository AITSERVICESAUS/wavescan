import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Animated,
  AppState,
  Easing,
  Linking,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TurboModuleRegistry,
  View,
} from 'react-native';
import {Camera, CameraType} from 'react-native-camera-kit';
import LinearGradient from 'react-native-linear-gradient';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {readAdmission} from '../api/admission';
import getToken from '../api/getToken';
import {apiFetch} from '../api/http';
import BottomNavBar, {useNavBarHeight} from '../components/BottomNavBar';
import AuroraBackground from '../components/glass/AuroraBackground';
import {InfoRow, SourcePill} from '../components/glass/Card';
import GlassButton from '../components/glass/GlassButton';
import GlassSurface from '../components/glass/GlassSurface';
import ScreenHeader from '../components/glass/ScreenHeader';
import {C, PAD} from '../components/glass/tokens';
import {loadFeedbackSettings, scanFeedback} from '../utils/scanFeedback';
import {formatTime, ticketSource} from '../utils/tickets';

const FRAME = 276;
const LINE_TRAVEL = FRAME / 2 - 28;
// After "Scan Next", ignore the same ticket briefly: it is usually still in
// front of the camera and would come back as "already used".
const SAME_CODE_PAUSE = 2500;

async function requestCamera() {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  // Asks the first time, then just returns the saved answer.
  return TurboModuleRegistry.get('RNCameraKitModule').requestDeviceCameraAuthorization();
}

const checkCamera = () =>
  Platform.OS === 'android'
    ? PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA)
    : requestCamera();

function toResult(json) {
  const details = {
    name: json.name_customer,
    seat: json.seat,
    time: json.checkin_time,
    type: json.ticket_type,
    source: ticketSource(json),
  };
  if (json.lookup) {
    return {...details, kind: 'lookup', title: 'Verify only', subtitle: json.message + ' · No admission recorded by this lookup'};
  }
  if (json.status === 'SUCCESS') {
    return {...details, kind: 'valid', title: 'Ticket valid', subtitle: 'Checked in successfully'};
  }
  const alreadyUsed = json.checkin_time && /already|checked|used/i.test(json.msg || '');
  return {
    ...details,
    kind: 'invalid',
    title: 'Ticket invalid',
    subtitle: alreadyUsed
      ? `Already used on ${formatTime(json.checkin_time, {weekday: false})}`
      : json.msg || 'This ticket can’t be used for this event.',
  };
}

const KINDS = {
  lookup: {icon: 'information-outline', color: C.physical, background: C.field},
  valid: {icon: 'check', color: C.success, background: 'rgba(34,197,94,0.2)'},
  invalid: {icon: 'close', color: C.danger, background: 'rgba(239,68,68,0.2)'},
  error: {icon: 'alert-outline', color: C.warning, background: 'rgba(245,158,11,0.2)'},
};

const ResultSheet = ({result, onNext, bottom}) => {
  const kind = KINDS[result.kind];
  return (
    <View style={[styles.sheet, {bottom}]} accessibilityLiveRegion="assertive">
      <GlassSurface radius={26} tint="rgba(23,24,44,0.94)" />
      <View style={styles.sheetTop}>
        <View style={[styles.sheetIcon, {backgroundColor: kind.background}]}>
          <Icon name={kind.icon} size={28} color={kind.color} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.sheetTitle}>{result.title}</Text>
          <Text style={styles.sheetSubtitle} numberOfLines={3}>
            {result.subtitle}
          </Text>
        </View>
      </View>
      {!!result.name && <InfoRow label="Name">{String(result.name)}</InfoRow>}
      {!!result.seat && <InfoRow label="Seat">{String(result.seat)}</InfoRow>}
      {result.kind === 'valid' && !!result.time && <InfoRow label="Checked in">{String(result.time)}</InfoRow>}
      {!!result.source && (
        <InfoRow label="Ticket Source">
          <SourcePill source={result.source} />
        </InfoRow>
      )}
      {!!result.type && <InfoRow label="Ticket Type">{String(result.type)}</InfoRow>}
      <GlassButton
        text={result.kind === 'error' ? 'Dismiss' : 'Scan Next'}
        onPress={onNext}
        style={styles.sheetButton}
      />
    </View>
  );
};

const ScanLine = () => {
  const y = useRef(new Animated.Value(-LINE_TRAVEL)).current;

  useEffect(() => {
    const move = toValue =>
      Animated.timing(y, {
        toValue,
        duration: 1500,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([move(LINE_TRAVEL), move(-LINE_TRAVEL)]));
    loop.start();
    return () => loop.stop();
  }, [y]);

  return (
    <Animated.View style={[styles.line, {transform: [{translateY: y}]}]} pointerEvents="none">
      <LinearGradient
        colors={['rgba(224,96,240,0)', C.magenta, 'rgba(224,96,240,0)']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
        style={styles.flex}
      />
    </Animated.View>
  );
};

const ScanBarcode = ({navigation, route}) => {
  const {eid, verify = false} = route.params;
  const insets = useSafeAreaInsets();
  const navHeight = useNavBarHeight();

  const [camera, setCamera] = useState(null); // null = not known yet
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);

  // Refs, not state: the camera can report a code several times before React
  // re-renders, and a second request would mark a valid ticket "already used".
  const busy = useRef(false);
  const last = useRef({code: '', until: 0});
  const feedback = useRef({vibrate: true, beep: false});

  useEffect(() => {
    loadFeedbackSettings().then(s => (feedback.current = s));
    requestCamera().then(setCamera, () => setCamera(false));

    // Pick up a change made in the system settings.
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        checkCamera().then(setCamera, () => {});
      }
    });
    return () => sub.remove();
  }, []);

  const onReadCode = useCallback(
    async event => {
      const code = event.nativeEvent?.codeStringValue;
      if (!code || busy.current || (code === last.current.code && Date.now() < last.current.until)) {
        return;
      }
      busy.current = true;
      setChecking(true);

      let next;
      try {
        next = toResult(await readAdmission(apiFetch, await getToken(), eid, code, verify));
        last.current = {code, until: 0};
      } catch (e) {
        // Not a verdict on the ticket, so never show this as "invalid".
        next = {
          kind: 'error',
          title: 'Couldn’t check ticket',
          subtitle: verify ? 'Check your connection and sign-in.' : 'Check-in uncertain. Check history or verify before rescanning.',
        };
        last.current = {code, until: 0};
      }
      scanFeedback(feedback.current, next.kind);
      setChecking(false);
      setResult(next);
    },
    [eid, verify],
  );

  const scanNext = () => {
    last.current.until = Date.now() + SAME_CODE_PAUSE;
    busy.current = false;
    setResult(null);
  };

  const goBack = () => navigation.goBack();

  return (
    <AuroraBackground>
      {camera === false && (
        <View style={[styles.denied, {paddingBottom: navHeight}]}>
          <View style={styles.deniedIcon}>
            <Icon name="camera-off-outline" size={38} color={C.pink} />
          </View>
          <Text style={styles.deniedTitle}>Camera access is off</Text>
          <Text style={styles.deniedText}>WaveScan needs the camera to read ticket QR codes.</Text>
          <GlassButton text="Open Settings" onPress={() => Linking.openSettings()} />
          <GlassButton variant="secondary" text="Go back" onPress={goBack} style={styles.deniedBack} />
        </View>
      )}

      <View style={[styles.header, {paddingTop: insets.top + 10}]}>
        <ScreenHeader title={verify ? 'Verify only' : 'Check in'} onBack={goBack} />
      </View>

      {camera && (
        <View style={styles.scanner}>
          <View style={styles.frame}>
            <Camera
              cameraType={CameraType.Back}
              scanBarcode
              scanThrottleDelay={500}
              onReadCode={onReadCode}
              style={StyleSheet.absoluteFill}
            />
            {!result && <ScanLine />}
            <View style={styles.frameBorder} pointerEvents="none" />
          </View>
          <Text style={styles.hint}>
            {checking ? 'Checking ticket…' : verify ? 'Read only · No check-in' : 'Scan to admit this guest'}
          </Text>
        </View>
      )}

      {result && <ResultSheet result={result} onNext={scanNext} bottom={navHeight + 20} />}

      <BottomNavBar />
    </AuroraBackground>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  header: {paddingHorizontal: PAD},
  scanner: {alignItems: 'center', marginTop: 30},
  frame: {
    width: FRAME,
    height: FRAME,
    borderRadius: 30,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(40,14,70,0.35)',
  },
  frameBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 30,
    borderCurve: 'continuous',
    borderWidth: 2,
    borderColor: '#763B95',
  },
  line: {position: 'absolute', width: FRAME - 44, height: 2},
  hint: {color: C.muted, fontSize: 14, marginTop: 12},

  sheet: {position: 'absolute', left: 16, right: 16, padding: 18},
  sheetTop: {flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6},
  sheetIcon: {width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center'},
  sheetTitle: {color: C.text, fontSize: 20, fontWeight: '600'},
  sheetSubtitle: {color: C.muted, fontSize: 13, lineHeight: 17},
  sheetButton: {marginTop: 8},

  denied: {...StyleSheet.absoluteFillObject, justifyContent: 'center', paddingHorizontal: 30},
  deniedIcon: {
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 1,
    borderColor: C.fieldBorder,
    backgroundColor: C.field,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  deniedTitle: {color: C.text, fontSize: 22, fontWeight: '700', textAlign: 'center', marginBottom: 8},
  deniedText: {color: C.muted, fontSize: 15, lineHeight: 19, textAlign: 'center', marginBottom: 22},
  deniedBack: {marginTop: 10},
});

export default ScanBarcode;
