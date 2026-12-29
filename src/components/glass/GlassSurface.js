import React from 'react';
import {Platform, StyleSheet, View, requireNativeComponent} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';

export const HAS_LIQUID_GLASS =
  Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 26;

const NativeGlass = HAS_LIQUID_GLASS
  ? requireNativeComponent('LiquidGlassView')
  : null;

const LEFT = {x: 0, y: 0.5};
const RIGHT = {x: 1, y: 0.5};

/**
 * Glass background layer. Place it first inside a container and put the
 * content after it. Real Liquid Glass on iOS 26+; a light gradient imitation
 * on Android and older iOS.
 *
 * colors: optional left-to-right gradient inside the glass.
 * tint: optional single tint colour.
 */
const GlassSurface = ({radius = 16, colors, tint, interactive = false, clear = false}) => {
  if (NativeGlass) {
    return (
      <NativeGlass
        style={StyleSheet.absoluteFill}
        pointerEvents={interactive ? 'auto' : 'none'}
        glassRadius={radius}
        gradientColors={colors}
        glassTint={tint}
        interactive={interactive}
        clearGlass={clear}
      />
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.fallback,
        {borderRadius: radius, backgroundColor: tint || 'rgba(255,255,255,0.08)'},
      ]}>
      {colors && (
        <LinearGradient
          colors={colors}
          start={LEFT}
          end={RIGHT}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={['rgba(255,255,255,0.24)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0.05)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  fallback: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
});

export default React.memo(GlassSurface);
