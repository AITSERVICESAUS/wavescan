// Event Details: ticket counts, dates, and the PDF report.
import React, {Component} from 'react';
import {Modal, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import RNHTMLtoPDF from 'react-native-html-to-pdf';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import SeatPreview from '../components/SeatPreview';
import {bridge} from '../api/wavescanBridge';
import EventDetails from '../api/EventDetails';
import getToken from '../api/getToken';
import Tickets_by_events from '../api/Tickets_by_events';
import BottomNavBar from '../components/BottomNavBar';
import CustomAlert from '../components/CustomAlert';
import {Card, InfoRow} from '../components/glass/Card';
import FormScreen from '../components/glass/FormScreen';
import GlassButton from '../components/glass/GlassButton';
import GlassSurface from '../components/glass/GlassSurface';
import ScreenHeader, {IconButton} from '../components/glass/ScreenHeader';
import {BRAND, C} from '../components/glass/tokens';
import LogoutAlert from '../components/LogoutAlert';
import {formatTime} from '../utils/tickets';

const Stat = ({label, value, color}) => (
  <Card style={styles.stat}>
    <Text style={styles.statLabel} numberOfLines={1} maxFontSizeMultiplier={1.2}>
      {label}
    </Text>
    <Text style={[styles.statValue, {color}]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
      {value}
    </Text>
  </Card>
);

const DateValue = ({value}) => (
  <View style={styles.date}>
    <Text style={styles.dateText} numberOfLines={2}>
      {value ? formatTime(value, {weekday: false, year: true}) : '–'}
    </Text>
    <Icon name="calendar-blank-outline" size={17} color={C.pink} />
  </View>
);

class ListTickets extends Component {
  constructor(props) {
    super(props);
    const { eid } = props.route.params;

    this.state = {
      eid: parseInt(eid, 10),

      loaded: false, // counts show as dashes until the first load
      failed: false,
      askLogout: false,
      generating: false,

      refreshing: false,
      soldTickets: 0,
      usedTickets: 0,
      remainingTickets: 0,
      tickets: [],

      eventFrom: '',
      eventTo: '',

      showCustomAlert: false,
      alertTitle: '',
      alertMessage: '',
      alertType: '',

      showPDFOptions: false,
      pdfFilePath: '',
      enrichingPdf: false,
    };
  }

  requestId = 0;

  componentDidMount() {
    this.unsubscribe = this.props.navigation.addListener('focus', this.loadEvent);
    if (this.props.navigation.isFocused()) this.loadEvent();
    if (this.props.route.params.bridge) {
      this.refreshTimer = setInterval(() => {
        if (this.props.navigation.isFocused() && !this.busy && !this.state.generating && !this.state.failed) {
          this.loadEvent();
        }
      }, 30000);
    }
  }

  componentWillUnmount() {
    this.requestId++;
    clearInterval(this.refreshTimer);
    this.unsubscribe();
  }

  loadEvent = async () => {
    const requestId = ++this.requestId;
    this.busy = true;
    try {
      const token = await getToken();
      const {eid} = this.state;
      const modern = this.props.route.params.bridge;
      const summary = modern ? await bridge(token, 'summary', {eid, calendar: this.calendar}) : null;
      const event = modern ? null : await Tickets_by_events(token, eid);
      if (!summary && !event) throw new Error('Missing event');
      if (requestId !== this.requestId) return;
      const used = summary ? summary.checked : Number(event.tickets_checked) || 0;
      const remaining = summary ? summary.unchecked : Number(event.tickets_available) || 0;
      this.setState({loaded:true, failed:false, summary, usedTickets:used, remainingTickets:remaining,
        soldTickets:summary ? summary.issued : used + remaining, tickets:event?.tickets || []});
      if (!this.state.eventFrom) {
        const dates = await EventDetails(token[0], eid, token[1]);
        if (requestId === this.requestId) this.setState({eventFrom:dates.from,eventTo:dates.to});
      }
    } catch {
      if (requestId === this.requestId) this.setState({failed:true,loaded:false,summary:null,tickets:[],soldTickets:0,usedTickets:0,remainingTickets:0});
    } finally {
      if (requestId === this.requestId) this.busy = false;
    }
  };

  onRefresh = async () => {
    this.setState({refreshing: true});
    await this.loadEvent();
    this.setState({refreshing: false});
  };

  showCustomAlert = (title, message, type) => {
    this.setState({
      showCustomAlert: true,
      alertTitle: title,
      alertMessage: message,
      alertType: type,
    });
  };

  hideCustomAlert = () => {
    this.setState({ showCustomAlert: false });
  };

  // -----------------------
  // Helpers for PDF
  // -----------------------
  escapeHtml = (value) => {
    const s = String(value ?? '');
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  formatPdfTime = (value) => {
    if (!value) return '—';
    // Your API returns strings like "July 10, 2025 2:34 pm" so keep if not parseable
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  onGeneratePdf = async () => {
    if (this.state.generating || this.state.summary?.role !== 'manager') return;
    this.setState({generating:true});
    try {
      const report = await bridge(await getToken(), 'report', {eid:this.state.eid});
      await this.generatePdf(report);
    } catch {
      this.showCustomAlert('Report unavailable', 'Refresh your event and check your permissions.', 'error');
    } finally {
      this.setState({generating:false});
    }
  };

  generatePdf = async report => {
    const {title} = this.props.route.params;
    const {tickets:enrichedTickets, issued:soldTickets, checked:usedTickets, unchecked:remainingTickets} = report;
    const {eventFrom,eventTo} = this.state;
    const eventTimeLine =
      eventFrom || eventTo
        ? `${this.escapeHtml(eventFrom)} — ${this.escapeHtml(eventTo)}`
        : '';

    const ticketRows = (enrichedTickets || [])
      .map((ticket, index) => {
        const statusRaw = String(ticket.ticket_status || '').toLowerCase().trim();
        const isChecked = statusRaw === 'checked';

        const rowStyle = isChecked
          ? 'background-color: #d4edda; color: #155724;'
          : 'background-color: #f8d7da; color: #721c24;';

        return `
          <tr style="${rowStyle}">
            <td style="border: 1px solid #999; padding: 6px;">${index + 1}</td>
            <td style="border: 1px solid #999; padding: 6px;">${this.escapeHtml(
              ticket.ticket_id ?? '—',
            )}</td>
            <td style="border: 1px solid #999; padding: 6px;">${this.escapeHtml(
              this.formatPdfTime(ticket.checkin_time),
            )}</td>
            <td style="border: 1px solid #999; padding: 6px;">${this.escapeHtml(
              ticket.seat || '—',
            )}</td>
            <td style="border: 1px solid #999; padding: 6px; font-weight: bold;">
              ${this.escapeHtml(ticket.ticket_status || 'Not Checked')}
            </td>
          </tr>`;
      })
      .join('');

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h1 style="text-align:center; color:#333;">${this.escapeHtml(title)}</h1>
        ${
          eventTimeLine
            ? `<p style="text-align:center; color:#555; margin-top: 6px; margin-bottom: 18px;">${eventTimeLine}</p>`
            : `<div style="height: 12px;"></div>`
        }

        <table style="width:100%; font-size:16px; margin-bottom:20px;">
          <tr><td><strong>Issued tickets:</strong></td><td>${soldTickets}</td></tr>
          <tr><td><strong>Checked in:</strong></td><td>${usedTickets}</td></tr>
          <tr><td><strong>Unchecked tickets:</strong></td><td>${remainingTickets}</td></tr>
        </table>

        <h2 style="text-align:center; margin-bottom:10px;">Ticket Details</h2>
        <table style="width:100%; border-collapse: collapse; font-size:14px; margin-bottom:30px;">
          <tr style="background-color: #343a40; color: #fff;">
            <th style="border: 1px solid #999; padding: 6px;">#</th>
            <th style="border: 1px solid #999; padding: 6px;">Ticket ID</th>
            <th style="border: 1px solid #999; padding: 6px;">Checked-in Time</th>
            <th style="border: 1px solid #999; padding: 6px;">Seat</th>
            <th style="border: 1px solid #999; padding: 6px;">Status</th>
          </tr>
          ${ticketRows}
        </table>

        <footer style="text-align: center; font-size: 12px; color: #888; border-top: 1px solid #ccc; padding-top: 10px;">
          Generated by <strong>TicketWave</strong> &mdash; Simplifying Event Entry
        </footer>
      </div>
    `;

    try {
      const options = {
        html: htmlContent,
        fileName: `TicketStats_${Date.now()}`,
        directory: 'Documents', // better than "Download" for Android scoped storage
      };

      const file = await RNHTMLtoPDF.convert(options);

      this.setState({
        pdfFilePath: file.filePath,
        showPDFOptions: true,
      });

      return file.filePath;
    } catch (error) {
      console.error('PDF generation error:', error);
      this.showCustomAlert('Error', 'Failed to generate PDF.', 'error');
      return null;
    }
  };

  hidePdfOptions = () => this.setState({showPDFOptions: false});

  viewPdf = () => {
    this.hidePdfOptions();
    this.props.navigation.navigate('PdfViewer', {filePath: this.state.pdfFilePath});
  };

  downloadPdf = () => {
    this.hidePdfOptions();
    this.showCustomAlert('Success', `PDF saved to:\n${this.state.pdfFilePath}`, 'success');
  };

  render() {
    const {title} = this.props.route.params;
    const {navigation} = this.props;
    const {loaded, failed, soldTickets, usedTickets, remainingTickets, generating} = this.state;
    const percent = soldTickets ? Math.round((usedTickets / soldTickets) * 100) : 0;
    const count = n => (loaded ? n : '–');

    return (
      <>
        <FormScreen
          top={10}
          footer={<BottomNavBar />}
          refreshControl={<RefreshControl refreshing={this.state.refreshing} onRefresh={this.onRefresh} tintColor={C.magenta} colors={[C.magenta]} />}>
          <ScreenHeader
            title="Event Details"
            onBack={() => navigation.goBack()}
            right={
              <>
                <IconButton
                  label="Settings"
                  onPress={() => navigation.navigate('SecuritySettings')}
                  icon={<Icon name="tune-variant" size={20} color={C.text} />}
                />
                <IconButton
                  label="Logout"
                  onPress={() => this.setState({askLogout: true})}
                  icon={<Icon name="logout" size={20} color={C.text} />}
                />
              </>
            }
          />

          <Text style={styles.title} numberOfLines={3}>
            {title}
          </Text>

          <View style={{flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginBottom: 8}}>
            <IconButton label="Refresh counts" onPress={this.onRefresh}
              icon={<Icon name="refresh" size={20} color={C.text} />} />
            <IconButton label="Verify only, without check-in"
              onPress={() => navigation.navigate('ScanBarcode', {eid: this.state.eid, verify: true})}
              icon={<Icon name="magnify-scan" size={20} color={C.text} />} />
            {loaded && this.state.summary?.role === 'manager' && !generating && <IconButton label="Generate PDF" onPress={this.onGeneratePdf}
              icon={<Icon name="file-pdf-box" size={20} color={C.text} />} />}
          </View>
          <View style={styles.stats}>
            <Stat label="Issued" value={count(soldTickets)} color={C.text} />
            <Stat label="Checked in" value={count(usedTickets)} color={C.success} />
            <Stat label="Unchecked" value={count(remainingTickets)} color={C.pink} />
          </View>

          {!!this.state.summary?.other && <Text style={styles.failed}>Other ticket states · {this.state.summary.other}</Text>}
          {!!this.state.summary && <Text style={[styles.progressLabel,{marginBottom:10}]}>All dates · {this.state.summary.role === 'manager' ? 'Event Manager' : 'Scanner'}</Text>}
          {failed && (
            <Pressable accessibilityRole="button" onPress={this.loadEvent}>
              <Text style={styles.failed}>Couldn’t update ticket numbers. Tap to try again.</Text>
            </Pressable>
          )}

          <Card style={styles.card}>
            <View style={styles.progressTop}>
              <Text style={styles.progressLabel}>Checked in</Text>
              <Text style={styles.percent}>{loaded ? `${percent}%` : '–'}</Text>
            </View>
            <View style={styles.track}>
              {/* Percentage widths on the gradient view itself are ignored, so size a plain wrapper. */}
              <View style={[styles.fill, {width: `${percent}%`}]}>
                <LinearGradient
                  colors={BRAND}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={StyleSheet.absoluteFill}
                />
              </View>
            </View>
          </Card>

          <Card style={styles.card}>
            <InfoRow label="From">
              <DateValue value={this.state.eventFrom} />
            </InfoRow>
            <InfoRow label="To">
              <DateValue value={this.state.eventTo} />
            </InfoRow>
          </Card>

          <GlassButton
            text="Start scanning"
            icon={<Icon name="line-scan" size={18} color={C.text} />}
            onPress={() => navigation.navigate('ScanBarcode', {eid: this.state.eid, verify: false})}
          />
          <SeatPreview data={this.state.summary} select={id => {this.calendar=id; this.loadEvent();}} />
          {generating && <Text style={styles.progressLabel}>Generating PDF…</Text>}
        </FormScreen>

        <LogoutAlert
          visible={this.state.askLogout}
          onClose={() => this.setState({askLogout: false})}
        />

        <CustomAlert
          visible={this.state.showCustomAlert}
          title={this.state.alertTitle}
          message={this.state.alertMessage}
          onClose={this.hideCustomAlert}
        />

        <Modal
          visible={this.state.showPDFOptions}
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={this.hidePdfOptions}>
          <View style={styles.backdrop}>
            <Pressable
              accessibilityLabel="Close"
              onPress={this.hidePdfOptions}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.sheet}>
              <GlassSurface radius={26} tint="rgba(30,31,56,0.92)" />
              <Text style={styles.sheetTitle}>PDF Options</Text>
              <Text style={styles.sheetSubtitle}>View the report or save it to your device.</Text>
              <GlassButton text="View PDF" onPress={this.viewPdf} />
              <GlassButton
                variant="secondary"
                text="Download PDF"
                onPress={this.downloadPdf}
                style={styles.gap}
              />
              <Pressable accessibilityRole="button" onPress={this.hidePdfOptions} style={styles.cancel}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </>
    );
  }
}

const styles = StyleSheet.create({
  title: {color: C.text, fontSize: 26, lineHeight: 32, fontWeight: '800', marginBottom: 12},
  stats: {flexDirection: 'row', gap: 10, marginBottom: 12},
  stat: {flex: 1, paddingHorizontal: 12, paddingVertical: 12},
  statLabel: {color: C.muted, fontSize: 12},
  statValue: {fontSize: 28, lineHeight: 36, fontWeight: '800', marginTop: 2},
  failed: {color: C.warning, fontSize: 13, marginBottom: 12},
  card: {padding: 16, marginBottom: 12},
  progressTop: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  progressLabel: {color: C.muted, fontSize: 14},
  percent: {color: C.text, fontSize: 14, fontWeight: '700'},
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: 10,
  },
  fill: {height: 8, borderRadius: 4, overflow: 'hidden'},
  date: {flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1},
  dateText: {color: C.text, fontSize: 14, fontWeight: '700', textAlign: 'right', flexShrink: 1},
  gap: {marginTop: 12},
  backdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: 28},
  sheet: {padding: 20},
  sheetTitle: {color: C.text, fontSize: 17, fontWeight: '600', textAlign: 'center', marginBottom: 6},
  sheetSubtitle: {color: '#C9CCE2', fontSize: 14, textAlign: 'center', marginBottom: 16},
  cancel: {minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8},
  cancelText: {color: C.pink, fontSize: 15, fontWeight: '600'},
});

export default ListTickets;
