jest.mock('../src/api/http', () => ({apiFetch: jest.fn()}));
import {bridge} from '../src/api/wavescanBridge';

const session = ['https://example.invalid/', 'test'];
const reply = (status, data) =>
  jest.fn(async () => ({status, ok: status === 200, json: async () => data}));
const summary = {
  status: 'SUCCESS',
  version: 1,
  role: 'scanner',
  event_id: 32,
  issued: 30,
  checked: 13,
  unchecked: 16,
  other: 1,
};
test('only an absent plugin allows legacy event discovery', async () => {
  expect(
    await bridge(session, 'events', {}, reply(404, {code: 'rest_no_route'})),
  ).toBeNull();
  for (const status of [401, 403, 404, 503]) {
    await expect(
      bridge(session, 'events', {}, reply(status, {})),
    ).rejects.toThrow();
  }
});
test('reads authenticated event summaries for the selected date', async () => {
  const send = reply(200, summary);
  const data = await bridge(session, 'summary', {eid: 32, calendar: 'a'}, send);
  expect(data.checked).toBe(13);
  expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
    eid: 32,
    calendar: 'a',
    token: 'test',
  });
});
test('refuses mismatched events, incorrect totals and scanner exports', async () => {
  await expect(
    bridge(session, 'summary', {eid: 2}, reply(200, summary)),
  ).rejects.toThrow();
  await expect(
    bridge(session, 'summary', {eid: 32}, reply(200, {...summary, issued: 31})),
  ).rejects.toThrow();
  await expect(
    bridge(session, 'report', {eid: 32}, reply(200, summary)),
  ).rejects.toThrow();
});
test('manager may receive report', async () => {
  const result = await bridge(
    session,
    'report',
    {eid: 32},
    reply(200, {...summary, role: 'manager', tickets: []}),
  );
  expect(result.role).toBe('manager');
});
