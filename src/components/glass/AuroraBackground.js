import React from 'react';
import {Image, StatusBar, StyleSheet, View} from 'react-native';
import {C} from './tokens';

const AuroraBackground = ({children, onImageLoad}) => (
  <View style={styles.root}>
    <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
    {/* One small pre-rendered image: cheaper than stacking live gradients. */}
    <Image
      source={require('../../assets/aurora-bg.png')}
      style={styles.image}
      resizeMode="stretch"
      fadeDuration={0}
      onLoadEnd={onImageLoad}
    />
    {children}
  </View>
);

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: C.bg},
  image: {position: 'absolute', top: 0, left: 0, width: '100%', height: '100%'},
});

export default AuroraBackground;
