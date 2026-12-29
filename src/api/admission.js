// The legacy API returns every assigned event, even when eid is supplied.
export function selectedEvent(json, eid) {
  if (json?.status !== 'SUCCESS' || !Array.isArray(json.events) || !(Number(eid) > 0)) {
    return null;
  }
  return json.events.find(event => String(event.event_id) === String(eid)) || null;
}

export async function readAdmission(request, session, eid, qrcode, verify) {
  const [url, token] = session;
  if (!url || !token || !eid || !qrcode) {
    throw new Error('Missing scan context');
  }
  const route = verify ? 'ticket_detail' : 'validate_ticket';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await request(url + 'wp-json/meup/v1/' + route + '/', {
      method: 'POST',
      signal: controller.signal,
      body: JSON.stringify({token, eid, qrcode}),
    });
    if (!response.ok) {
      throw new Error('Unable to confirm result');
    }
    const json = await response.json();
    if (!['SUCCESS', 'FAIL'].includes(json?.status)) {
      throw new Error('Unexpected response');
    }
    if (!verify) {
      return json;
    }
    const ticket = json.ticket;
    if (json.status !== 'SUCCESS' || !ticket || String(ticket.event_id) !== String(eid)) {
      return {lookup: true, message: 'No matching ticket for this event.'};
    }
    return {
      lookup: true,
      name_customer: ticket.customer_name,
      ticket_type: ticket.ticket_type,
      seat: ticket.seat,
      ticket_source: ticket.ticket_source,
      message: ticket.ticket_status === 'checked' ? 'Already checked in' :
        ticket.ticket_status || 'No recorded check-in',
    };
  } finally {
    clearTimeout(timeout);
  }
}
