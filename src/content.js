// content/nodes.json을 불러와 월드 제목, 본문, 티저, 장소 이름을 내보내는 모듈
const res = await fetch(new URL('../content/nodes.json', import.meta.url));
if (!res.ok) throw new Error(`content/nodes.json: HTTP ${res.status}`);
const data = await res.json();

export const QUESTION = data.question;
export const NODES = data.nodes;
export const PLACES = data.places;
export const TEASE = data.teasers;
