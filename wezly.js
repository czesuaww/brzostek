// The node list shared by the exporters and the run time (see MOST.md). Plain module without imports:
// it works on window.__gra of the old game and on window.most.g of the headless logic alike.
export const GRUPY = ['pan', 'kolega', 'mama', 'pani', 'kot', 'pies', 'reka', 'ruchome']
export const DODATKOWE = 92, NA_WEZEL = 10
/** what the host and the friend are doing, as a number (place in this list + 1, 0 = not known); Assets/Skrypty/Ruch.cs has the same list */
export const AKCJE = ['stoi', 'prosto', 'pyta', 'wzrusza', 'biodra', 'zauwaza', 'gada', 'krzyczy', 'toast', 'pije', 'siega', 'otwiera', 'rzut', 'podchodzi', 'do', 'idz', 'spacer', 'upadek', 'macha', 'pusta', 'daje', 'mow', 'dzwoni', 'telefon', 'wola', 'czeka', 'szlak', 'trzezwy', 'szturcha', 'podnosi', 'zabawa', 'aport']
/** names of the whole-body poses, same rule */
export const POZY = ['stoi', 'pije', 'otwiera', 'siega', 'piesc', 'wskaz', 'rece', 'zamach', 'rzut', 'toast', 'macha', 'padaT', 'lezyT', 'siedzi', 'kleka', 'padaP', 'lezyP', 'kuca']
const GESTY = ['drapie', 'drapie', 'glaszcz', 'luz'] // small gestures of the free hand are told apart by their hand shape and length
const LUDZIE = ['pan', 'kolega', 'mama', 'pani']

/** every node with its source: { grupa, nazwa, rodzic, o, i } (o: three.js object, i: instance number, or -1) */
export function obiekty(g) {
  g.pies.trzymaj(g.pies.niesie) // the can in the dog's mouth is created lazily: make it exist so that the list never changes
  const L = []
  const grupa = (nazwaGr, korzenie, imiona = new Map()) => {
    const n0 = L.length, ile = {}
    const dodaj = (o, rodzic, nazwa, i = -1) => { L.push({ grupa: nazwaGr, nazwa, rodzic, o, i }); return L.length - 1 - n0 }
    const wglab = (o, rodzic, nazwa) => {
      if (o.isPoints) return // beer foam: particles, not a node
      const t = o.type.replace(/^Skinned|^Instanced/, ''), n = nazwa ?? imiona.get(o) ?? (o.name || t + '_' + (ile[t] = (ile[t] ?? -1) + 1)), k = dodaj(o, rodzic, n); for (const c of o.children) wglab(c, k)
    }
    korzenie(wglab, dodaj)
  }
  for (const k of LUDZIE) { const P = g[k]; grupa(k, w => w(P.group, -1, k), new Map([[P.m.korzen, 'korzen'], [P.m.cialo, 'cialo'], [P.m.futro, 'futro'], [P.m.puszka, 'puszka'], [P.tel, 'telefon'], [P.cien, 'cien'], [P.torba, 'siatka']])) }
  { const K = g.kot; grupa('kot', w => w(K.group, -1, 'kot'), new Map([[K.m.siatki[0], 'cialo'], [K.m.siatki[1], 'detale'], [K.m.futro, 'futro'], [K.cien, 'cien'], [K.m.oczy[0], 'okoL'], [K.m.oczy[1], 'okoP']])) }
  { const P = g.pies; grupa('pies', w => w(P.group, -1, 'pies'), new Map([[P.m.korzen, 'korzen'], [P.m.korzen.children.find(o => o.isSkinnedMesh && o !== P.m.futro) ?? P.group.children.find(o => o.isSkinnedMesh && o !== P.m.futro), 'cialo'], [P.m.futro, 'futro'], [P.m.jezyk, 'jezyk'], [P.cien, 'cien'], [P.puszka, 'puszka']])) }
  { const R = g.misje.reka; grupa('reka', w => w(R.group, -1, 'reka'), new Map([[R.puszka, 'puszka'], [R.torba, 'siatka']])) }
  grupa('ruchome', (w, dodaj) => {
    const wsz = (f) => { const r = []; for (const p of g.dz) p.group.traverse(o => { if (f(o)) r.push(o) }); return r }, po = n => wsz(o => o.name === n)
    w(po('drzwi12')[0].parent, -1, 'drzwi_dom12')
    po('skrzydlo').forEach((o, i) => w(o, -1, 'brama12_' + i)); w(po('garaz12_furtka')[0].parent, -1, 'furtka_garaz')
    g.street.gates.forEach((q, i) => q.leafs.forEach((l, k) => w(l.o, -1, `brama_${i}_${k}`)))
    wsz(o => o.isGroup && o.parent === g.spoz.group && o.children[0]?.geometry?.parameters?.width === .86 || o.userData.sklepDrzwi).forEach((o, i) => { o.userData.sklepDrzwi = true; w(o, -1, 'sklep_drzwi_' + i) }) // the mark keeps them findable after their shapes are dropped
    g.spoz.browary.forEach((b, i) => w(b.g, -1, 'browar_' + i)); w(g.spoz.siatka, -1, 'siatka_lada')
    const ptaki = wsz(o => o.isInstancedMesh && !o.frustumCulled); ptaki.forEach((o, k) => { for (let i = 0; i < o.count; i++) dodaj(o, -1, (k ? 'golab_skrzydlo_' : 'golab_') + i, i) })
    for (let i = 0; i < g.pan.puszki.l.length; i++) dodaj(g.pan.puszki.siatka, -1, 'puszka_' + i, i)
    w(g.misje.strzalka, -1, 'strzalka')
    g.scene.children.filter(o => o.isPointLight).forEach((o, i) => dodaj(o, -1, 'latarnia_' + i)) // six lights that follow the player at dusk and night; scale = brightness 0..1
  })
  return L
}
/** the list itself, as written to eksport/wezly.json */
export const wezly = g => obiekty(g).map(({ grupa, nazwa, rodzic }) => ({ grupa, nazwa, rodzic }))

const zacisnij = v => v < 0 ? 0 : v > 1 ? 1 : v
/** rotation matrix (column-major 4x4 at offset a, with scale s) to quaternion x y z w */
function obrot(m, a, s, q) {
  const r = (i) => m[a + i] / s, t = r(0) + r(5) + r(10); let k
  if (t > 0) { k = .5 / Math.sqrt(t + 1); q[3] = .25 / k; q[0] = (r(6) - r(9)) * k; q[1] = (r(8) - r(2)) * k; q[2] = (r(1) - r(4)) * k }
  else if (r(0) > r(5) && r(0) > r(10)) { k = 2 * Math.sqrt(1 + r(0) - r(5) - r(10)); q[3] = (r(6) - r(9)) / k; q[0] = .25 * k; q[1] = (r(4) + r(1)) / k; q[2] = (r(8) + r(2)) / k }
  else if (r(5) > r(10)) { k = 2 * Math.sqrt(1 + r(5) - r(0) - r(10)); q[3] = (r(8) - r(2)) / k; q[0] = (r(4) + r(1)) / k; q[1] = .25 * k; q[2] = (r(9) + r(6)) / k }
  else { k = 2 * Math.sqrt(1 + r(10) - r(0) - r(5)); q[3] = (r(1) - r(4)) / k; q[0] = (r(8) + r(2)) / k; q[1] = (r(9) + r(6)) / k; q[2] = .25 * k }
}

const kat = a => Math.atan2(Math.sin(a), Math.cos(a))
/** how a line is said, from the hints for the recording: 0 ordinary, 1 cheerful, 2 asking or unsure, 3 angry, 4 quiet or sad, 5 triumph */
const NASTROJE = [[1, /ale weso/], [5, /triumf|zwycięsk|wielka radość|z całego serca$/], [3, /wściek|wkurz|groźnie|krzyk|oburz|zirytow|ostro|rozkaz|pretensj|stanowcz|pouczaj|urażon|głośno|zniecierpliw/], [4, /cicho|półgłos|ściszon|szept|żal|płacz|wzrusz|smut|zmęcz|zrezygn|politowan|pod nosem|stękając|przeprasz|przestrasz|rozmarz|czule|błogo/], [1, /weso|żart|śmie|zadowol|dumn|dum|szczer|serdecz|radoś|zachwyc|triumf|toast|śpiew|zaczepn|uśmiech|znajom|rozmach|komentator|uroczy|łask|poczci/], [2, /niedowierz|podejrzliw|niewinn|szuka|tłumacz|liczysz|nie dowierzasz|ramion|coraz mniej|filozof|logik/]]
const nastroj = k => { const j = (k.jak ?? '').toLowerCase(), kt = k.kat ?? ''; for (const [n, r] of NASTROJE) if (r.test(j)) return n; return /krzyczy|zauwaza/.test(kt) ? 3 : k.t?.includes('?') ? 2 : 0 }

/** makes the writer: zapisz(array, offset) fills one frame; zapisz.liczba = how many numbers a frame has */
export function zapisywacz(g) {
  for (const P of [g.pan, g.kolega]) if (!P.__podsluch) { P.__podsluch = true; const o = P.onMow; P.onMow = (k, d, p) => { P.__nastroj = nastroj(k); P.__kwestia = ((P.__kwestia ?? 0) + 1) % 4096; return o(k, d, p) } }
  const L = obiekty(g), q = [0, 0, 0, 1], mrug = LUDZIE.map(k => g[k])
  // parents of the "world" nodes never move, so their place is worked out once
  const W = L.map(({ o, rodzic, i }) => {
    if (rodzic >= 0 || i >= 0) return null; const p = o.parent; if (!p) return { p: null, prosta: true }
    p.updateWorldMatrix(true, false); const pos = o.position.clone(), rot = o.quaternion.clone(), sk = o.scale.clone(); p.matrixWorld.decompose(pos, rot, sk)
    return { p, pos, rot, sk, v: o.position.clone(), r: o.quaternion.clone(), prosta: p.matrixWorld.elements.every((e, k) => e === (k % 5 ? 0 : 1)) }
  })
  const widac = p => { for (; p; p = p.parent) if (!p.visible) return false; return true }
  /** 24 numbers about one man, see MOST.md; n: counts how many things he has started, so that the same thing twice in a row can be told apart */
  const czynnosc = (P, c, T, a) => {
    const A = P.akcja, L = P.gL, kto = P.na; if (A !== c.a) { c.a = A; c.n = (c.n + 1) % 4096 } if (L !== c.l) { c.l = L; c.g = L ? GESTY.indexOf(L.g.d) + (L.g.n === 'glowa' ? 1 : 0) + 1 : 0 }
    T[a] = AKCJE.indexOf(A.n) + 1; T[a + 1] = P.t; T[a + 2] = Math.min(A.T, 999); T[a + 3] = c.n; T[a + 4] = P.v; T[a + 5] = P.faza; T[a + 6] = P.om; T[a + 7] = P.czas < P.mowi ? 1 : 0
    T[a + 8] = (P.jest ? 1 : 0) + (P.siatka ? 2 : 0) + (P.tryb === 'awantura' ? 4 : 0) + (P.czeka ? 8 : 0) + (A.n === 'macha' || P.ogl || A.n === 'szlak' && P.cel.ly > 35 ? 16 : 0) + (P.pkt.length ? 32 : 0)
    T[a + 9] = POZY.indexOf(P.pn) + 1; { const q = g.reka?.patrzy?.(P); c.w = (c.w ?? 0) + ((q ? 1 : 0) - (c.w ?? 0)) * .12; if (q) { const d = Math.hypot(q.x - P.x, q.z - P.z); c.y = Math.max(-1.15, Math.min(1.15, kat(Math.atan2(P.z - q.z, q.x - P.x) - P.kier))); c.p = Math.max(-.4, Math.min(.4, Math.atan2(q.y - P.y - 1.55, Math.max(.5, d)))) } T[a + 10] = P.py + ((c.y ?? 0) - P.py) * c.w; T[a + 11] = P.pp + ((c.p ?? 0) - P.pp) * c.w } /* eyes on the player in a handshake or a toast */ T[a + 12] = c.g; T[a + 13] = L ? L.t : 0; T[a + 14] = P.gy[0] - P.y; T[a + 15] = P.gy[1] - P.y; T[a + 16] = P.ogl ? P.katOgl : 0; T[a + 17] = P.c.pij; T[a + 18] = P.c.ot; T[a + 19] = P.c.lw; T[a + 20] = Math.min(99, kto.d); T[a + 21] = P.__nastroj ?? 0; T[a + 22] = A.n === 'upadek' && A.tyl !== false ? 1 : 0; T[a + 23] = P.__kwestia ?? 0
  }, licz = [{ n: 0 }, { n: 0 }]
  const zapisz = (T, a = 0) => {
    for (let k = 0; k < L.length; k++, a += NA_WEZEL) {
      const { o, rodzic, i } = L[k]; let x, y, z, qx, qy, qz, qw, sx, sy, sz, v = o.visible
      if (i >= 0) { const m = o.instanceMatrix.array, b = i * 16; sx = sy = sz = Math.hypot(m[b], m[b + 1], m[b + 2]); x = m[b + 12]; y = m[b + 13]; z = m[b + 14]; if (sx < 1e-6) { v = false; q[0] = q[1] = q[2] = 0; q[3] = 1 } else obrot(m, b, sx, q); [qx, qy, qz, qw] = q; v &&= widac(o.parent) }
      else {
        let p = o.position, r = o.quaternion, s = o.scale; sx = s.x; sy = s.y; sz = s.z
        if (rodzic < 0) { const w = W[k]; v &&= widac(w.p); if (!w.prosta) { p = w.v.copy(p).multiply(w.sk).applyQuaternion(w.rot).add(w.pos); r = w.r.copy(w.rot).multiply(r); sx *= w.sk.x; sy *= w.sk.y; sz *= w.sk.z } }
        if (o.isPointLight) { sx = sy = sz = o.intensity / 70; v &&= sx > 0 }
        x = p.x; y = p.y; z = p.z; qx = r.x; qy = r.y; qz = r.z; qw = r.w
      }
      if (rodzic < 0) { x -= 690; z -= 560 } if (!v) sx = sy = sz = 0
      T[a] = x; T[a + 1] = y; T[a + 2] = -z; T[a + 3] = -qx; T[a + 4] = -qy; T[a + 5] = qz; T[a + 6] = qw; T[a + 7] = sx; T[a + 8] = sy; T[a + 9] = sz
    }
    const c = g.cam, p = c.position, r = c.quaternion; T[a] = p.x - 690; T[a + 1] = p.y; T[a + 2] = 560 - p.z; T[a + 3] = -r.x; T[a + 4] = -r.y; T[a + 5] = r.z; T[a + 6] = r.w; T[a + 7] = c.fov
    for (let k = 0; k < 4; k++) { T[a + 8 + k] = zacisnij(mrug[k].pys); T[a + 12 + k] = zacisnij(Math.sin(Math.PI * Math.min(1, mrug[k].mr))) }
    czynnosc(g.pan, licz[0], T, a + 16); czynnosc(g.kolega, licz[1], T, a + 40); if (g.reka?.zapisz) g.reka.zapisz(T, a + 64); else T.fill(0, a + 64, a + 88); if (g.pijany) g.pijany.zapisz(T, a + 88); else T.fill(.4, a + 88, a + 92) /* how drunk: historia.js */ /* the player's hands, reka.js */
  }
  zapisz.liczba = L.length * NA_WEZEL + DODATKOWE; zapisz.wezly = L.length; zapisz.lista = L; return zapisz
}
