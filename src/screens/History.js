import React, {Component} from 'react';
import {ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import getToken from '../api/getToken';
import TicketDetail from '../api/TicketDetails';
import Tickets_by_events from '../api/Tickets_by_events';
import BottomNavBar, {useNavBarHeight} from '../components/BottomNavBar';
import AuroraBackground from '../components/glass/AuroraBackground';
import {Card, Pill, SourcePill} from '../components/glass/Card';
import {C, PAD} from '../components/glass/tokens';
import {decodeHtml, formatTime, parseTime, shortCode, statusMeta, ticketSource} from '../utils/tickets';

const BATCH_SIZE = 10;

const isScanned = t => ['checked', 'invalid'].includes(String(t.ticket_status || '').toLowerCase().trim());

// Newest first; tickets whose time hasn't loaded yet go last.
function sortTickets(tickets) {
  const time = t => parseTime(t.checkin_time)?.getTime() ?? -1;
  return [...tickets].sort((a, b) => time(b) - time(a) || (b.ticket_id || 0) - (a.ticket_id || 0));
}

const TicketRow = React.memo(({ticket, onPress}) => {
  const status = statusMeta(ticket.ticket_status);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(ticket)}
      style={({pressed}) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={styles.icon}>
            <Icon name="ticket-confirmation-outline" size={22} color={C.pink} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.type} numberOfLines={1}>
              {ticket.ticket_type?.trim() || ticket.event_title || 'Ticket'}
            </Text>
            {!!ticket.customer_name && (
              <Text style={styles.name} numberOfLines={1}>
                {ticket.customer_name}
              </Text>
            )}
          </View>
          <Pill text={status.label} color={status.color} />
        </View>
        <View style={[styles.row, styles.bottomRow]}>
          <Text style={styles.meta} numberOfLines={1}>
            {formatTime(ticket.checkin_time)}
          </Text>
          <SourcePill source={ticketSource(ticket)} />
          <Text style={styles.meta} numberOfLines={1}>
            {shortCode(ticket.qr_code)}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
});

const Layout = ({children}) => {
  const insets = useSafeAreaInsets();
  const navHeight = useNavBarHeight();
  return (
    <AuroraBackground>
      {children({paddingTop: insets.top + 24, paddingBottom: navHeight + 36})}
      <BottomNavBar />
    </AuroraBackground>
  );
};

class History extends Component {
  state = {tickets: [], loading: true, failed: false, enriching: false, refreshing: false};

  componentDidMount() {
    this.fetchTickets();
  }

  // pull: keep the current list on screen while it reloads.
  fetchTickets = async ({pull = false} = {}) => {
    this.setState(pull ? {refreshing: true} : {loading: true, failed: false});
    const event = await Tickets_by_events(await getToken(), this.props.route.params.eid);
    if (pull && !event) {
      this.setState({refreshing: false});
      return;
    }
    const tickets = (event?.tickets || []).filter(isScanned);
    this.setState(
      {tickets: sortTickets(tickets), loading: false, refreshing: false, failed: !event},
      this.enrichNextBatch,
    );
  };

  onRefresh = () => this.fetchTickets({pull: true});

  // The list API has no type or check-in time, so fetch those per ticket, in batches.
  enrichNextBatch = async () => {
    if (this.state.enriching) {
      return;
    }
    const batch = this.state.tickets.filter(t => !t._enriched).slice(0, BATCH_SIZE);
    if (!batch.length) {
      return;
    }
    this.setState({enriching: true});

    const enriched = new Map();
    await Promise.all(
      batch.map(async ticket => {
        const detail = ticket.qr_code ? await TicketDetail(ticket.qr_code) : null;
        enriched.set(ticket, {
          ...ticket,
          ...detail,
          event_title: decodeHtml(detail?.event_title),
          _enriched: true,
        });
      }),
    );

    this.setState(prev => ({
      tickets: sortTickets(prev.tickets.map(t => enriched.get(t) || t)),
      enriching: false,
    }));
  };

  openTicket = ticket =>
    this.props.navigation.navigate('TicketView', {ticketNum: ticket.qr_code, ticket});

  renderTicket = ({item}) => <TicketRow ticket={item} onPress={this.openTicket} />;

  renderEmpty = () => {
    if (this.state.loading) {
      return <ActivityIndicator size="large" color={C.magenta} style={styles.empty} />;
    }
    return this.state.failed ? (
      <Pressable accessibilityRole="button" onPress={() => this.fetchTickets()}>
        <Text style={[styles.empty, styles.emptyText]}>Couldn’t load history. Tap to try again.</Text>
      </Pressable>
    ) : (
      <Text style={[styles.empty, styles.emptyText]}>No tickets scanned yet.</Text>
    );
  };

  render() {
    return (
      <Layout>
        {padding => (
          <FlatList
            data={this.state.tickets}
            renderItem={this.renderTicket}
            keyExtractor={item => String(item.ticket_id ?? item.qr_code)}
            contentContainerStyle={[styles.list, padding]}
            contentInsetAdjustmentBehavior="never"
            onEndReachedThreshold={0.5}
            onEndReached={this.enrichNextBatch}
            ListHeaderComponent={
              <Text style={styles.title} accessibilityRole="header">
                History
              </Text>
            }
            ListEmptyComponent={this.renderEmpty}
            ListFooterComponent={
              this.state.enriching ? <ActivityIndicator color={C.muted} style={styles.footer} /> : null
            }
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={this.state.refreshing} onRefresh={this.onRefresh} tintColor={C.magenta} colors={[C.magenta]} />
            }
          />
        )}
      </Layout>
    );
  }
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  list: {paddingHorizontal: PAD},
  title: {color: C.text, fontSize: 32, lineHeight: 40, fontWeight: '800', marginBottom: 14},
  card: {padding: 14, marginBottom: 10},
  pressed: {opacity: 0.7},
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  bottomRow: {marginTop: 10, minHeight: 24},
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(124,58,237,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  type: {color: C.text, fontSize: 15, fontWeight: '600'},
  name: {color: C.muted, fontSize: 13},
  meta: {color: C.muted, fontSize: 12, flexShrink: 1},
  empty: {marginTop: 80},
  emptyText: {color: C.muted, fontSize: 15, textAlign: 'center'},
  footer: {paddingVertical: 14},
});

export default History;
