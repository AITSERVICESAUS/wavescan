import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import {bridge} from '../api/wavescanBridge';
import EventsApi from '../api/EventsApi';
import getToken from '../api/getToken';
import AuroraBackground from '../components/glass/AuroraBackground';
import {Card} from '../components/glass/Card';
import ScreenHeader, {IconButton} from '../components/glass/ScreenHeader';
import {C, PAD} from '../components/glass/tokens';
import LogoutAlert from '../components/LogoutAlert';
import {decodeHtml} from '../utils/tickets';

// "jane.doe@x.com" or "jane_doe" -> "Jane".
const nameFromLogin = login => {
  const first = String(login || '').split('@')[0].split(/[._\-\s]+/)[0];
  return first ? first[0].toUpperCase() + first.slice(1) : '';
};

const Events = ({navigation}) => {
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | failed
  const [askLogout, setAskLogout] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [name, setName] = useState('');
  const [serverMsg, setServerMsg] = useState('');

  // pull: keep the current list on screen while it reloads.
  const load = useCallback(async ({pull = false} = {}) => {
    if (pull) {
      setRefreshing(true);
    } else {
      setStatus('loading');
    }
    try {
      const session = await getToken();
      const current = await bridge(session, 'events');
      const data = current ? {...current, events: current.events.map(e => ({...e, bridge: true}))} : await EventsApi(session);
      setEvents((data?.status === 'SUCCESS' && data.events) || []);
      // Show why, when the server says no rather than sending an empty list.
      setServerMsg(data?.status === 'SUCCESS' ? '' : String(data?.msg || ''));
      setStatus('ready');
    } catch (e) {
      setEvents([]);
      setStatus('failed');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    // The login reply has no name field, so greet by the login name.
    AsyncStorage.getItem('@email').then(email => setName(nameFromLogin(email)));
  }, [load]);

  const renderItem = ({item}) => {
    const title = decodeHtml(item.post_title);
    return (
      <Pressable
        accessibilityRole="button"
        style={({pressed}) => pressed && styles.pressed}
        onPress={() => navigation.navigate('ListTickets', {eid: parseInt(item.ID, 10), title, bridge: !!item.bridge})}>
        <Card style={styles.card}>
          <View style={styles.icon}>
            <Icon name="calendar-blank-outline" size={22} color={C.pink} />
          </View>
          <Text style={styles.name} numberOfLines={2}>
            {title}
          </Text>
          {item.bridge && <Text style={{color:C.pink,fontSize:12}}>{item.role === 'manager' ? 'Event Manager' : 'Scanner'}</Text>}
          <Icon name="chevron-right"  size={22} color={C.muted} />
        </Card>
      </Pressable>
    );
  };

  return (
    <AuroraBackground>
      <FlatList
        data={status === 'ready' ? events : []}
        renderItem={renderItem}
        keyExtractor={item => String(item.ID || item.post_title)}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          paddingHorizontal: PAD,
          paddingTop: insets.top + 10,
          paddingBottom: insets.bottom + PAD,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load({pull: true})} tintColor={C.magenta} colors={[C.magenta]} />}
        ListHeaderComponent={
          <>
            <ScreenHeader
              title="Events"
              right={
                <>
                  <IconButton
                    label="Settings"
                    onPress={() => navigation.navigate('SecuritySettings')}
                    icon={<Icon name="tune-variant" size={20} color={C.text} />}
                  />
                  <IconButton
                    label="Logout"
                    onPress={() => setAskLogout(true)}
                    icon={<Icon name="logout" size={20} color={C.text} />}
                  />
                </>
              }
            />
            <Text style={styles.title} numberOfLines={2}>
              {name ? `Welcome, ${name}` : 'Ready to scan?'}
            </Text>
            <Text style={styles.subtitle}>Choose an event to start checking in guests.</Text>
          </>
        }
        ListEmptyComponent={
          status === 'loading' ? (
            <ActivityIndicator size="large" color={C.magenta} style={styles.empty} />
          ) : (
            <Pressable accessibilityRole="button" onPress={() => load()}>
              <Text style={[styles.empty, styles.emptyText]}>
                {status === 'failed' ? 'Couldn’t load events.' : serverMsg || 'No events found.'} Tap to refresh.
              </Text>
            </Pressable>
          )
        }
      />
      <LogoutAlert visible={askLogout} onClose={() => setAskLogout(false)} />
    </AuroraBackground>
  );
};

const styles = StyleSheet.create({
  title: {color: C.text, fontSize: 26, lineHeight: 32, fontWeight: '800'},
  subtitle: {color: C.muted, fontSize: 14, lineHeight: 20, marginBottom: 16},
  card: {flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 10},
  pressed: {opacity: 0.7},
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(124,58,237,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {flex: 1, color: C.text, fontSize: 16, fontWeight: '600'},
  empty: {marginTop: 80},
  emptyText: {color: C.muted, fontSize: 15, textAlign: 'center'},
});

export default Events;
