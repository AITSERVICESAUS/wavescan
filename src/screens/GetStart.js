import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import AuroraBackground from '../components/glass/AuroraBackground';
import BrandLockup from '../components/glass/BrandLockup';
import GlassButton from '../components/glass/GlassButton';
import {C} from '../components/glass/tokens';

const GetStart = ({navigation}) => (
  <AuroraBackground>
    <View style={styles.container}>
      <BrandLockup width={256} style={styles.logo} />
      <Text style={styles.title} accessibilityRole="header">
        Welcome to{'\n'}WaveScan
      </Text>
      <Text style={styles.subtitle}>
        Explore powerful tools for hassle-free event ticket scanning, totally free!
      </Text>
      <GlassButton
        text="Let’s Start"
        icon="chevron-forward"
        onPress={() => navigation.navigate('Login')}
      />
    </View>
  </AuroraBackground>
);

const styles = StyleSheet.create({
  container: {flex: 1, justifyContent: 'center', paddingHorizontal: 28},
  logo: {marginBottom: 38},
  title: {
    color: C.text,
    fontSize: 32,
    lineHeight: 39,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  subtitle: {
    color: C.muted,
    fontSize: 15,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 32,
  },
});

export default GetStart;
