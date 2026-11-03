// 팰리스 코드(WK2)와 결과 코드(WR1)를 base64url + SHA-256 체크섬으로 만들고 푸는 모듈
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function checksum(text) {
  if (!(window.crypto && crypto.subtle)) throw new Error('This browser cannot make codes here. Open the page over https.');
  return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))).slice(0, 4);
}
export async function encode(prefix, obj) {
  const json = JSON.stringify(obj), body = b64(new TextEncoder().encode(json));
  return `${prefix}-${body}-${await checksum(json)}`;
}
// throws an Error with a plain message when the code is damaged
export async function decode(code, prefix) {
  const m = (code || '').trim().match(/^([A-Z]{2}\d)-([A-Za-z0-9_-]+)-([A-Za-z0-9_-]{4})$/);
  if (!m) throw new Error('That doesn’t look like a code. Paste the whole thing, from the first letter to the last.');
  if (m[1] !== prefix) throw new Error(`That is a ${m[1]} code; this needs a ${prefix} code.`);
  let json; try { json = new TextDecoder().decode(unb64(m[2])); } catch (e) { throw new Error('Part of the code is missing or changed.'); }
  if ((await checksum(json)) !== m[3]) throw new Error('The code’s check letters don’t match, so part of it is missing or changed.');
  return JSON.parse(json);
}
