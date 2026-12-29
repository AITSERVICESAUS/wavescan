import AsyncStorage from '@react-native-async-storage/async-storage';
import {apiFetch} from './http';

// Uses the same base URL the user logged in with (@url), so it follows
// whichever environment (production / staging5) is active.
const TicketDetail = async qrcode => {
  try {
    const url = await AsyncStorage.getItem('@url');
    const token = await AsyncStorage.getItem('@token');
    if (!url) {
      throw new Error('No base URL stored (@url). User not logged in?');
    }

    const res = await apiFetch(`${url}wp-json/meup/v1/ticket_detail/`, {
      body: JSON.stringify({qrcode, token}),
    });
    const json = await res.json();

    if (json.status === 'SUCCESS' && json.ticket) {
      return json.ticket;
    }
    throw new Error('Invalid response or no ticket data');
  } catch (error) {
    console.error('Error in TicketDetail API:', error);
    return null;
  }
};

export default TicketDetail;
