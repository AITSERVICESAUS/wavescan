import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import GlassSurface from './GlassSurface';
import {C} from './tokens';

export const ROLES = [
  {id: 'administrator', label: 'Administrator'},
  {id: 'organizer', label: 'Organizer'},
  {id: 'seller', label: 'Seller'},
];

const SELECTED = ['rgba(192,38,211,0.6)', 'rgba(37,99,235,0.6)'];

const RoleTabs = ({value, onChange}) => (
  <View style={styles.row} accessibilityRole="tablist">
    {ROLES.map(role => {
      const selected = role.id === value;
      return (
        <Pressable
          key={role.id}
          onPress={() => onChange(role.id)}
          hitSlop={{top: 5, bottom: 5}}
          accessibilityRole="tab"
          accessibilityLabel={role.label}
          accessibilityState={{selected}}
          style={styles.tab}>
          <GlassSurface radius={14} colors={selected ? SELECTED : undefined} interactive />
          <View style={styles.center} pointerEvents="none">
            <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.15}>
              {role.label}
            </Text>
          </View>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: 6, marginBottom: 18},
  tab: {flex: 1, height: 35},
  center: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center'},
  text: {color: C.text, fontSize: 12.5, fontWeight: '600'},
});

export default RoleTabs;
