import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {C} from './tokens';

// Plain translucent fill, not live glass: cards are content and appear in long
// lists, where a glass effect per row would hurt scrolling.
export const Card = ({style, children}) => <View style={[styles.card, style]}>{children}</View>;

export const Pill = ({text, color}) => (
  <View style={[styles.pill, {borderColor: color}]}>
    <Text style={[styles.pillText, {color}]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
      {text}
    </Text>
  </View>
);

/** source: 'ONLINE' | 'PHYSICAL' | null (renders nothing). */
export const SourcePill = ({source}) =>
  source ? <Pill text={source} color={source === 'PHYSICAL' ? C.physical : C.text} /> : null;

/** Label on the left, value text (or any element) on the right. */
export const InfoRow = ({label, children, color = C.text}) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    {typeof children === 'string' ? (
      <Text style={[styles.value, {color}]} numberOfLines={2}>
        {children}
      </Text>
    ) : (
      children
    )}
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: C.field,
  },
  pill: {height: 24, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, justifyContent: 'center'},
  pillText: {fontSize: 11, fontWeight: '600'},
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 34, gap: 16},
  label: {color: C.muted, fontSize: 14},
  value: {flexShrink: 1, fontSize: 16, fontWeight: '700', textAlign: 'right'},
});
