// Shared fetch wrapper for the meup REST API.
// Adds HTTP Basic Auth for password-protected hosts (e.g. staging5).
import {BASIC_AUTH_HOSTS, BASIC_AUTH_USER, BASIC_AUTH_PASS} from './config';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

// Minimal base64 encoder (Android runs JSC, where btoa may not exist).
function base64(input) {
  const str = unescape(encodeURIComponent(input)); // UTF-8 -> bytes
  let out = '';
  for (let i = 0; i < str.length; i += 3) {
    const a = str.charCodeAt(i);
    const b = str.charCodeAt(i + 1);
    const c = str.charCodeAt(i + 2);
    out +=
      B64[a >> 2] +
      B64[((a & 3) << 4) | (b >> 4)] +
      (isNaN(b) ? '=' : B64[((b & 15) << 2) | (c >> 6)]) +
      (isNaN(c) ? '=' : B64[c & 63]);
  }
  return out;
}

function needsBasicAuth(url) {
  if (!BASIC_AUTH_USER) return false;
  return BASIC_AUTH_HOSTS.some(host => String(url).includes(host));
}

export function apiFetch(url, options = {}) {
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (needsBasicAuth(url)) {
    headers.Authorization =
      'Basic ' + base64(`${BASIC_AUTH_USER}:${BASIC_AUTH_PASS}`);
  }

  return fetch(url, {method: 'POST', ...options, headers});
}
