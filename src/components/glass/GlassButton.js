import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import GlassSurface, {HAS_LIQUID_GLASS} from './GlassSurface';
import {BRAND_GLASS, C} from './tokens';

/**
 * variant: 'primary' (brand gradient), 'secondary' (neutral glass) or 'danger'.
 * icon: an Ionicons name, or an icon element from another set.
 */
const GlassButton = ({text, icon, onPress, variant = 'primary', disabled = false, style}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={text}
    accessibilityState={{disabled}}
    style={({pressed}) => [
      styles.button,
      style,
      // Liquid Glass has its own press response.
      pressed && !HAS_LIQUID_GLASS && styles.pressed,
      disabled && styles.disabled,
    ]}>
    <GlassSurface
      radius={18}
      colors={variant === 'primary' ? BRAND_GLASS : undefined}
      tint={variant === 'danger' ? 'rgba(239,68,68,0.12)' : undefined}
      interactive={!disabled}
    />
    {variant === 'danger' && <View style={styles.dangerRim} pointerEvents="none" />}
    <View style={styles.content} pointerEvents="none">
      {icon && (
        <View style={styles.icon}>
          {typeof icon === 'string' ? <Ionicons name={icon} size={18} color={C.text} /> : icon}
        </View>
      )}
      <Text
        style={[styles.text, variant === 'danger' && styles.dangerText]}
        numberOfLines={1} maxFontSizeMultiplier={1.4}>
        {text}
      </Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  button: {height: 52, alignSelf: 'stretch'},
  content: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {marginRight: 10},
  text: {color: '#FFFFFF', fontSize: 15, fontWeight: '600'},
  dangerText: {color: C.dangerText},
  dangerRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.6)',
  },
  pressed: {opacity: 0.85, transform: [{scale: 0.985}]},
  disabled: {opacity: 0.6},
});

export default GlassButton;
