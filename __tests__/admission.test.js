import {readAdmission, selectedEvent} from '../src/api/admission';

const session = ['https://example.invalid/', 'synthetic'];
const reply = json => jest.fn(async () => ({ok: true, json: async () => json}));

test('selects the requested event even when it is second', () => {
  const json = {status: 'SUCCESS', events: [{event_id: 1}, {event_id: '2'}]};
  expect(selectedEvent(json, 2)).toBe(json.events[1]);
  expect(selectedEvent(json, 3)).toBeNull();
  expect(selectedEvent({...json, status: 'FAIL'}, 2)).toBeNull();
});

test('verify only never sends an admission request or reports success', async () => {
  const request = reply({status: 'SUCCESS', ticket: {event_id: '2', ticket_status: 'checked'}});
  const result = await readAdmission(request, session, 2, 'demo', true);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toMatch(/ticket_detail\/$/);
  expect(result.lookup).toBe(true);
  expect(result.status).toBeUndefined();
  expect(result.message).toBe('Already checked in');
});

test('other event details stay private', async () => {
  const request = reply({status: 'SUCCESS', ticket: {event_id: 3, customer_name: 'Private'}});
  const result = await readAdmission(request, session, 2, 'demo', true);
  expect(result.name_customer).toBeUndefined();
  expect(result.message).toMatch(/No matching/);
});

test.each(['SUCCESS', 'FAIL'])('preserves the server verdict %s', async status => {
  const request = reply({status, seat: 'A12'});
  const result = await readAdmission(request, session, 2, 'demo', false);
  expect(request.mock.calls[0][0]).toMatch(/validate_ticket\/$/);
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({eid: 2, token: session[1], qrcode: 'demo'});
  expect(result).toEqual({status, seat: 'A12'});
});

test('never retries an uncertain check-in', async () => {
  const request = jest.fn().mockRejectedValue(new Error('Timeout'));
  await expect(readAdmission(request, session, 2, 'demo', false)).rejects.toThrow();
  expect(request).toHaveBeenCalledTimes(1);
});

test('rejects a missing session and unexpected responses', async () => {
  const request = reply({});
  await expect(readAdmission(request, '', 2, 'demo', false)).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
  await expect(readAdmission(request, session, 2, 'demo', false)).rejects.toThrow();
});
