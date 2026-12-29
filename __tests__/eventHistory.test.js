import {eventHistory} from '../src/api/eventHistory';

const session = ['https://example.invalid/', 'synthetic'];
const missing = async () => null;

test('returns the legacy tickets without asking the bridge', async () => {
  const summarise = jest.fn();
  const tickets = [{ticket_id: 1}];
  expect(await eventHistory(session, 2, async () => ({tickets}), summarise)).toBe(tickets);
  expect(summarise).not.toHaveBeenCalled();
});

test('a missing event is empty once the bridge confirms no scans', async () => {
  const summarise = jest.fn(async () => ({issued: 4, checked: 0, unchecked: 4, other: 0}));
  expect(await eventHistory(session, 2, missing, summarise)).toEqual([]);
  expect(summarise).toHaveBeenCalledWith(session, 'summary', {eid: 2});
});

test.each([
  {checked: 1, other: 0},
  {checked: 0, other: 1},
])('never hides recorded scans: %j', async counts => {
  expect(await eventHistory(session, 2, missing, async () => counts)).toBeNull();
});

test('stays an error when the bridge is unavailable', async () => {
  const summarise = jest.fn().mockRejectedValue(new Error('Unavailable'));
  expect(await eventHistory(session, 2, missing, summarise)).toBeNull();
});
