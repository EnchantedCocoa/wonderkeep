// DOM 조회, 모션 설정, 글꼴 이름 같은 공통 환경 값
export const $ = (s) => document.querySelector(s);
export const loaderEl = $('#loader');

export const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
export const FONT_UI = '"Atkinson Hyperlegible", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"IM Fell English", "Iowan Old Style", Georgia, serif';
export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
