// Three.js 로드를 확인한 뒤 게임 모듈을 불러오는 시작 스크립트
import { loaderEl } from './env.js';

if (!window.THREE) {
  loaderEl.textContent = 'The 3D library did not load. Check your connection and reload.';
} else {
  try {
    await import('./main.js');
  } catch (e) {
    loaderEl.textContent = e.userMessage || 'The game did not load. Check your connection and reload.';
    if (!e.userMessage) throw e;
  }
}
