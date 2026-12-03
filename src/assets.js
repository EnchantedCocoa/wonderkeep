// Loads CC0 glTF models (assets/rooms/<room>/...) and fits each into the space of the simple shapes it replaces
const LOADER = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
let loading = null;
const gltfLoader = () => (loading ||= new Promise((ok, no) => {
  if (THREE.GLTFLoader) { ok(); return; }
  const s = document.createElement('script'); s.src = LOADER; s.onload = ok; s.onerror = () => no(new Error('GLTFLoader did not load')); document.head.append(s);
}).then(() => new THREE.GLTFLoader()));

function dispose(o) { o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) [].concat(x.material).forEach((m) => { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) m[k].dispose(); m.dispose(); }); }); }

// stand: the placeholder meshes. The model is turned to run the same way, scaled to their length (or height, by: 'height'),
// set on the same floor spot, and the placeholders hidden. o.turn adds a turn (radians); o.grow scales past the placeholder size; o.stale() true means the room was left.
// If the model can't load, the placeholders simply stay.
export async function swapIn(g, stand, url, o = {}) {
  let gltf;
  try { const L = await gltfLoader(); gltf = await new Promise((ok, no) => L.load(url, ok, undefined, no)); }
  catch (e) { console.warn('model kept as a placeholder:', url, e.message || e); return null; }
  const m = gltf.scene;
  if (o.stale && o.stale()) { dispose(m); return null; }
  // measure in the group's own frame: a group turned to face the room (the Keep's bays) would otherwise skew the fit
  const keep = [g.position.clone(), g.quaternion.clone(), g.scale.clone()]; g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.set(1, 1, 1); g.updateMatrixWorld(true);
  const target = new THREE.Box3(), tsize = new THREE.Vector3(), size = new THREE.Vector3(), c = new THREE.Vector3(), tc = new THREE.Vector3();
  stand.forEach((s) => { s.updateMatrixWorld(true); target.expandByObject(s); }); target.getSize(tsize);
  let box = new THREE.Box3().setFromObject(m); box.getSize(size);
  if ((tsize.x > tsize.z) !== (size.x > size.z)) m.rotation.y = Math.PI / 2;
  m.rotation.y += o.turn || 0; m.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(m); box.getSize(size);
  const k = (o.grow || 1) * (o.by === 'height' ? tsize.y / size.y : Math.max(tsize.x, tsize.z) / Math.max(size.x, size.z));
  m.scale.multiplyScalar(k); m.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(m);
  box.getCenter(c); target.getCenter(tc);
  m.position.x += tc.x - c.x; m.position.z += tc.z - c.z; m.position.y += target.min.y - box.min.y + (o.lift || 0);
  m.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
  g.position.copy(keep[0]); g.quaternion.copy(keep[1]); g.scale.copy(keep[2]); g.updateMatrixWorld(true);
  g.add(m); stand.forEach((s) => { s.visible = false; });
  return m;
}
