import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import GlassSurface from './glass/GlassSurface';
import {BRAND_GLASS, C} from './glass/tokens';

const BAR_HEIGHT = 67;

/** Space the bar takes up, for padding the content above it. */
export const useNavBarHeight = () => BAR_HEIGHT + useSafeAreaInsets().bottom;

// Which tab is highlighted on each screen.
const TAB_FOR_ROUTE = {
  ListTickets: 'ListTickets',
  SecuritySettings: 'ListTickets',
  ScanBarcode: 'ScanBarcode',
  History: 'History',
  TicketView: 'History',
};

const Tab = ({label, icon, active, onPress}) => {
  const color = active ? C.pink : C.muted;
  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [styles.tab, pressed && styles.pressed]}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{selected: active}}>
      <Icon name={icon} size={22} color={color} />
      <Text style={[styles.label, {color}]} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
};

const BottomNavBar = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const height = useNavBarHeight();

  // The open event is the Event Details screen below us in the stack.
  const routes = navigation.getState().routes;
  const event = routes.find(r => r.name === 'ListTickets')?.params;
  if (!event) {
    return null; // e.g. Settings opened from the events list
  }

  const active = TAB_FOR_ROUTE[route.name];

  // Reuse or replace screens instead of stacking them, so only one camera is
  // ever mounted and Back stays predictable.
  const go = target => {
    if (route.name === target) {
      return;
    }
    if (routes.some(r => r.name === target)) {
      navigation.popTo(target, undefined, {merge: true});
    } else if (route.name === 'ListTickets') {
      navigation.navigate(target, {eid: event.eid});
    } else {
      navigation.replace(target, {eid: event.eid});
    }
  };

  return (
    <View style={[styles.bar, {height}]} accessibilityRole="tablist">
      <Tab label="History" icon="history" active={active === 'History'} onPress={() => go('History')} />

      <View style={styles.tab}>
        <Pressable
          onPress={() => go('ScanBarcode')}
          style={styles.scan}
          accessibilityRole="tab"
          accessibilityLabel="Scan"
          accessibilityState={{selected: active === 'ScanBarcode'}}>
          <GlassSurface radius={22} colors={BRAND_GLASS} interactive />
          <View style={styles.scanIcon} pointerEvents="none">
            <Icon name="line-scan" size={28} color="#FFFFFF" />
          </View>
        </Pressable>
        <Text
          style={[styles.label, {color: active === 'ScanBarcode' ? C.pink : C.muted}]}
          maxFontSizeMultiplier={1.2}>
          Scan
        </Text>
      </View>

      <Tab
        label="Event"
        icon="calendar-blank-outline"
        active={active === 'ListTickets'}
        onPress={() => go('ListTickets')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: 'rgba(10,10,18,0.94)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  tab: {flex: 1, height: BAR_HEIGHT, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2},
  label: {fontSize: 11, marginTop: 4},
  pressed: {opacity: 0.6},
  scan: {
    width: 62,
    height: 62,
    borderRadius: 22,
    shadowColor: '#A03BE8',
    shadowOpacity: 0.55,
    shadowRadius: 16,
    shadowOffset: {width: 0, height: 4},
  },
  scanIcon: {...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center'},
});

export default BottomNavBar;
