import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import GlassSurface from './GlassSurface';
import {C} from './tokens';

/** 44pt square glass button. icon: an icon element. */
export const IconButton = ({icon, label, onPress}) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.button}>
    <GlassSurface radius={16} interactive />
    <View style={styles.icon} pointerEvents="none">
      {icon}
    </View>
  </Pressable>
);

/** Centred title, optional back button on the left and actions on the right. */
const ScreenHeader = ({title, onBack, right}) => (
  <View style={styles.row}>
    <View style={styles.side}>
      {onBack && (
        <IconButton
          label="Back"
          onPress={onBack}
          icon={<Ionicons name="chevron-back" size={20} color={C.text} />}
        />
      )}
    </View>
    <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.3} accessibilityRole="header">
      {title}
    </Text>
    <View style={[styles.side, styles.right]}>{right}</View>
  </View>
);

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: 18},
  side: {flex: 1, flexDirection: 'row', gap: 8},
  right: {justifyContent: 'flex-end'},
  title: {color: C.text, fontSize: 17, fontWeight: '600', textAlign: 'center', flexShrink: 1},
  button: {width: 44, height: 44},
  icon: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center'},
});

export default ScreenHeader;
