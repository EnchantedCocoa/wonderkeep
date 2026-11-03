// 테스트 모드에서만 이벤트를 기기 안에 기록하는 모듈 (입력한 글은 기록하지 않는다)
const KEY = 'wonderkeep:v2:log', CAP = 2000;
let test = null; // { code, startedAt } while test mode is on
export function setLogTest(t) { test = t; }
export function readLog() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
export function clearLog() { try { localStorage.removeItem(KEY); } catch (e) { /* storage unavailable */ } }
export function track(e, fields) {
  if (!test) return;
  const log = readLog(); log.push({ t: Math.round((Date.now() - Date.parse(test.startedAt)) / 1000), e, ...fields });
  try { localStorage.setItem(KEY, JSON.stringify(log.slice(-CAP))); } catch (err) { /* storage unavailable: the log is lost, the game goes on */ }
}
