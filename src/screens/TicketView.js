import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, RefreshControl, StyleSheet, Text, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import TicketDetail from '../api/TicketDetails';
import BottomNavBar from '../components/BottomNavBar';
import {Card, InfoRow, SourcePill} from '../components/glass/Card';
import FormScreen from '../components/glass/FormScreen';
import ScreenHeader from '../components/glass/ScreenHeader';
import {C} from '../components/glass/tokens';
import {decodeHtml, formatTime, shortCode, statusMeta, ticketSource} from '../utils/tickets';

const TicketView = ({navigation, route}) => {
  const {ticketNum, ticket: fromHistory} = route.params;
  // Show what History already loaded straight away, then refresh it.
  const [ticket, setTicket] = useState(fromHistory?._enriched ? fromHistory : null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async () => {
    const detail = await TicketDetail(ticketNum);
    if (mounted.current) {
      setTicket(current => detail || current);
      setLoading(false);
    }
  }, [ticketNum]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    if (mounted.current) {
      setRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const status = statusMeta(ticket?.ticket_status);
  const source = ticketSource(ticket);

  return (
    <FormScreen
      top={10}
      footer={<BottomNavBar />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.magenta} colors={[C.magenta]} />}>
      <ScreenHeader title="Ticket Details" onBack={() => navigation.goBack()} />

      {ticket ? (
        <Card style={styles.card}>
          <View style={styles.top}>
            <View style={styles.icon}>
              <Icon name="ticket-confirmation-outline" size={24} color={C.pink} />
            </View>
            <View style={styles.info}>
              <Text style={styles.title} numberOfLines={2}>
                {decodeHtml(ticket.event_title) || 'Ticket'}
              </Text>
              <Text style={styles.muted}>{shortCode(ticket.qr_code)}</Text>
              {!!ticket.customer_name && <Text style={styles.name}>{ticket.customer_name}</Text>}
              {!!ticket.checkin_time && (
                <Text style={styles.muted}>{formatTime(ticket.checkin_time, {year: true})}</Text>
              )}
            </View>
          </View>

          <View style={styles.dashClip}>
            <View style={styles.dash} />
          </View>

          <InfoRow label="Status" color={status.color}>
            {status.label}
          </InfoRow>
          <InfoRow label="Type">{String(ticket.ticket_type || 'N/A')}</InfoRow>
          {!!source && (
            <InfoRow label="Source">
              <SourcePill source={source} />
            </InfoRow>
          )}
        </Card>
      ) : loading ? (
        <ActivityIndicator size="large" color={C.magenta} style={styles.empty} />
      ) : (
        <Text style={[styles.empty, styles.emptyText]}>Couldn’t load this ticket.</Text>
      )}
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  card: {padding: 16},
  top: {flexDirection: 'row', gap: 14},
  icon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(124,58,237,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {flex: 1},
  title: {color: C.text, fontSize: 20, lineHeight: 24, fontWeight: '700'},
  muted: {color: C.muted, fontSize: 13, lineHeight: 17},
  name: {color: C.text, fontSize: 16, marginTop: 6},
  // A dashed border only draws on all four sides, so clip a box to one edge.
  dashClip: {height: 2, overflow: 'hidden', marginTop: 16, marginBottom: 10},
  dash: {height: 6, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.16)', marginHorizontal: -2},
  empty: {marginTop: 80},
  emptyText: {color: C.muted, fontSize: 15, textAlign: 'center'},
});

export default TicketView;
