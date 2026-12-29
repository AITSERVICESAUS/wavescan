import React, {useCallback, useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import AuroraBackground from '../components/glass/AuroraBackground';
import BrandLockup from '../components/glass/BrandLockup';
import {C} from '../components/glass/tokens';

// Shown while the Welcome screen's code loads. No network call here: every
// launch goes to Welcome, then Login, so waiting for the server only delayed the app.
const AuthLoadingScreen = ({navigation}) => {
  const spin = useRef(new Animated.Value(0)).current;
  const pendingImages = useRef(2);
  const left = useRef(false);

  const goToWelcome = useCallback(() => {
    if (!left.current) {
      left.current = true;
      navigation.replace('GetStart');
    }
  }, [navigation]);

  // Leave only once both images have arrived. If this screen unmounts with
  // images in flight, Fabric (RN 0.79, iOS) can deliver them to recycled image
  // views on the next screen, which swapped its logo and background.
  const onImageLoad = useCallback(() => {
    pendingImages.current -= 1;
    if (pendingImages.current === 0) {
      goToWelcome();
    }
  }, [goToWelcome]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();

    // Safety net in case an image never reports back.
    const fallback = setTimeout(goToWelcome, 1500);

    return () => {
      clearTimeout(fallback);
      loop.stop();
    };
  }, [goToWelcome, spin]);

  const rotate = spin.interpolate({inputRange: [0, 1], outputRange: ['0deg', '360deg']});

  return (
    <AuroraBackground onImageLoad={onImageLoad}>
      {/* Same position as the native launch screen, so the logo doesn't jump. */}
      <View style={styles.logo}>
        <BrandLockup width={288} onImageLoad={onImageLoad} />
      </View>
      <View style={styles.loading}>
        <Animated.View style={[styles.spinner, {transform: [{rotate}]}]} />
        <Text style={styles.text}>Loading...</Text>
      </View>
    </AuroraBackground>
  );
};

const styles = StyleSheet.create({
  logo: {position: 'absolute', top: '44%', left: 0, right: 0, marginTop: -31},
  loading: {position: 'absolute', top: '44%', left: 0, right: 0, marginTop: 62, alignItems: 'center'},
  spinner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.15)',
    borderTopColor: C.magenta,
    marginBottom: 10,
  },
  text: {color: C.muted, fontSize: 14},
});

export default AuthLoadingScreen;
