import {apiFetch} from './http';

// Only a WordPress "no route" response means the bridge is not installed.
export async function bridge(session, action, args = {}, request = apiFetch) {
  const [base, token] = session;
  if (!base || !token) throw new Error('Sign in again');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    const res = await request(
      base + 'wp-json/ticketwave-wavescan/v1/' + action,
      {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({...args, token}),
      },
    );
    const data = await res.json();
    if (
      res.status === 404 &&
      data?.code === 'rest_no_route' &&
      action === 'events'
    )
      return null;
    if (!res.ok || data?.status !== 'SUCCESS' || data.version !== 1)
      throw new Error('WaveScan access unavailable');
    if (action === 'events') {
      if (!Array.isArray(data.events)) throw new Error('Invalid event list');
    } else if (
      Number(data.event_id) !== Number(args.eid) ||
      !['manager', 'scanner'].includes(data.role) ||
      (action === 'report' && data.role !== 'manager') ||
      ![data.issued, data.checked, data.unchecked, data.other].every(
        n => Number.isSafeInteger(n) && n >= 0,
      ) ||
      data.issued !== data.checked + data.unchecked + data.other
    ) {
      throw new Error('Invalid event summary');
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}
