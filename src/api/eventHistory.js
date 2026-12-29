import Tickets_by_events from './Tickets_by_events';
import {bridge} from './wavescanBridge';

// Tickets for the History screen, or null when they can't be loaded.
// The legacy API can leave an event out of a successful reply, so a missing
// event only counts as "nothing scanned" once the bridge confirms it.
export async function eventHistory(session, eid, legacy = Tickets_by_events, summarise = bridge) {
  const event = await legacy(session, eid);
  if (event) {
    return event.tickets || [];
  }
  try {
    const {checked, other} = await summarise(session, 'summary', {eid});
    return checked === 0 && other === 0 ? [] : null;
  } catch {
    return null;
  }
}
