const {selectedEvent} = require('./admission');
const {apiFetch} = require('./http');

const Tickets_by_events = (token, eid) => (
  apiFetch(token[0] + 'wp-json/meup/v1/tickets_by_events/', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      eid: eid,
      token: token[1],
    }),
  })
    .then((res) => res.json())
    .then(json => selectedEvent(json, eid))
    .catch((error) => {
      console.error('Error in TicketsApi:', error);
      return null;
    })
);

module.exports = Tickets_by_events;
