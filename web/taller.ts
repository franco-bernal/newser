/** El taller: proporciones que se arrastran (con medidas en centímetros) y poses que se arman con el dedo. */
import type { Modelo } from "./modelo";
import { cadena, limita, NOMBRES, separa, type Pose } from "./poses";
export type P2 = [number, number];
type V3 = [number, number, number];

// ── medidas: se corta el cuerpo con un plano y se mira el borde del corte ──
type Grupo = "todo" | "tronco" | "pierna" | "brazo" | "cuello";
type Plano = { c: V3; n: V3; u: V3; g: Grupo };
export type Linea = {
	id: string; etiqueta: string; barra: string; vista: "frente" | "costado" | "regla"; hueso: number; par: boolean;
	/** Qué número se muestra: contorno, ancho o alto. */ dato: "contorno" | "ancho" | "alto"; plano?: (m: Modelo) => Plano; alto?: (m: Modelo) => number;
};
const piv = (m: Modelo, h: number): V3 => [m.piv[h * 3], m.piv[h * 3 + 1], m.piv[h * 3 + 2]], entre = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const nor = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cru = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const llano = (m: Modelo, z: number, u: V3, g: Grupo): Plano => ({ c: [0, 0, z], n: [0, 0, 1], u, g });
const tramo = (m: Modelo, a: number, b: number, t: number, g: Grupo): Plano => { const A = piv(m, a), B = piv(m, b), n = nor([B[0] - A[0], B[1] - A[1], B[2] - A[2]]), v = cru(n, [-1, 0, 0]); return { c: entre(A, B, t), n, u: nor(cru(v, n)), g }; };
let coronilla: number[] = [], menton = 0;
const altoCabeza = (m: Modelo) => { let z = 0; for (const i of coronilla) z = Math.max(z, m.forma[i * 3 + 2]); return z; }, altoMenton = (m: Modelo) => m.forma[menton * 3 + 2];
export const LINEAS: Linea[] = [
	{ id: "cuello", etiqueta: "Cuello", barra: "cuello_grueso", vista: "frente", hueso: 4, par: true, dato: "contorno", plano: (m) => llano(m, (piv(m, 4)[2] + piv(m, 5)[2]) / 2, [1, 0, 0], "cuello") },
	{ id: "hombros", etiqueta: "Hombros", barra: "hombros", vista: "frente", hueso: 3, par: true, dato: "ancho", plano: (m) => llano(m, piv(m, 7)[2] - 0.01, [1, 0, 0], "todo") },
	{ id: "torso", etiqueta: "Torso", barra: "torso", vista: "frente", hueso: 3, par: true, dato: "contorno", plano: (m) => llano(m, piv(m, 3)[2], [1, 0, 0], "tronco") },
	{ id: "brazos", etiqueta: "Brazo", barra: "brazos", vista: "frente", hueso: 7, par: true, dato: "contorno", plano: (m) => tramo(m, 7, 8, 0.52, "brazo") },
	{ id: "cintura", etiqueta: "Cintura", barra: "cintura", vista: "frente", hueso: 1, par: true, dato: "contorno", plano: (m) => llano(m, piv(m, 1)[2] + 0.055, [1, 0, 0], "tronco") },
	{ id: "cadera", etiqueta: "Cadera", barra: "cadera", vista: "frente", hueso: 0, par: true, dato: "contorno", plano: (m) => llano(m, piv(m, 0)[2] - 0.07, [1, 0, 0], "tronco") },
	{ id: "muslos", etiqueta: "Muslo", barra: "muslos", vista: "frente", hueso: 10, par: true, dato: "contorno", plano: (m) => tramo(m, 10, 11, 0.38, "pierna") },
	{ id: "pantorrillas", etiqueta: "Pantorrilla", barra: "pantorrillas", vista: "frente", hueso: 11, par: true, dato: "contorno", plano: (m) => tramo(m, 11, 12, 0.28, "pierna") },
	{ id: "busto", etiqueta: "Busto", barra: "busto", vista: "costado", hueso: 3, par: false, dato: "contorno", plano: (m) => llano(m, piv(m, 3)[2] - 0.055, [0, -1, 0], "tronco") },
	{ id: "gluteos", etiqueta: "Glúteos", barra: "gluteos", vista: "costado", hueso: 0, par: false, dato: "contorno", plano: (m) => llano(m, piv(m, 0)[2] - 0.065, [0, 1, 0], "tronco") },
	{ id: "cabeza", etiqueta: "Alto de la cabeza", barra: "cabeza", vista: "regla", hueso: 0, par: false, dato: "alto", alto: (m) => altoCabeza(m) - altoMenton(m) },
	{ id: "cuello_l", etiqueta: "Largo del cuello", barra: "cuello_largo", vista: "regla", hueso: 0, par: false, dato: "alto", alto: (m) => altoMenton(m) - piv(m, 7)[2] },
	{ id: "piernas", etiqueta: "Largo de piernas", barra: "piernas_largo", vista: "regla", hueso: 0, par: false, dato: "alto", alto: (m) => piv(m, 10)[2] },
];
let caras: Record<Grupo, Uint16Array> | null = null, deQuien: Modelo | null = null;
function agrupa(m: Modelo, idMenton: number) {
	const r: Record<Grupo, number[]> = { todo: [], tronco: [], pierna: [], brazo: [], cuello: [] }, c = m.crudo, x = m.indices, B = (i: number) => c[i * 28 + 16]; menton = idMenton; coronilla = [];
	for (let t = 0; t < m.opacos; t += 3) {
		const i = x[t], mt = c[i * 28 + 6]; if (mt !== 0 && mt !== 1) continue; const T = [x[t], x[t + 1], x[t + 2]], z = m.base[i * 3 + 2];
		if (mt === 0) { if (t < m.cabeza) { if (z > 1.40 && z < 1.50) r.cuello.push(...T); if (z > 1.60) coronilla.push(i); } continue; }
		r.todo.push(...T); const b = T.map(B), brazo = b.some((h) => h === 7 || h === 8 || h === 15 || h === 16 || h === 9 || h === 17);
		if (!brazo) r.tronco.push(...T); if (b.every((h) => h === 7 || h === 8)) r.brazo.push(...T); if (b.every((h) => h >= 10 && h <= 12)) r.pierna.push(...T);
	}
	caras = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, new Uint16Array(v)])) as Record<Grupo, Uint16Array>; deQuien = m;
}
/** Borde del corte hacia `u` (en metros desde el centro) y su contorno. */
function corta(m: Modelo, q: Plano): { borde: number; contorno: number } {
	const X = caras![q.g], p = m.forma, v = cru(q.n, q.u), pt: P2[] = [], D = (i: number) => (p[i * 3] - q.c[0]) * q.n[0] + (p[i * 3 + 1] - q.c[1]) * q.n[1] + (p[i * 3 + 2] - q.c[2]) * q.n[2];
	for (let t = 0; t < X.length; t += 3) { const d = [D(X[t]), D(X[t + 1]), D(X[t + 2])]; if ((d[0] > 0) === (d[1] > 0) && (d[1] > 0) === (d[2] > 0)) continue; for (let e = 0; e < 3; e++) { const a = d[e], b = d[(e + 1) % 3]; if ((a > 0) === (b > 0)) continue; const i = X[t + e] * 3, j = X[t + ((e + 1) % 3)] * 3, k = a / (a - b), w = [0, 1, 2].map((f) => p[i + f] + (p[j + f] - p[i + f]) * k - q.c[f]); pt.push([w[0] * q.u[0] + w[1] * q.u[1] + w[2] * q.u[2], w[0] * v[0] + w[1] * v[1] + w[2] * v[2]]); } }
	if (pt.length < 3) return { borde: 0, contorno: 0 };
	pt.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const lado = (l: P2[]) => { const r: P2[] = []; for (const a of l) { while (r.length > 1) { const s = r[r.length - 2], e = r[r.length - 1]; if ((e[0] - s[0]) * (a[1] - s[1]) - (e[1] - s[1]) * (a[0] - s[0]) > 0) break; r.pop(); } r.push(a); } r.pop(); return r; };
	const h = [...lado(pt), ...lado(pt.slice().reverse())]; let s = 0; h.forEach((a, i) => { const b = h[(i + 1) % h.length]; s += Math.hypot(a[0] - b[0], a[1] - b[1]); }); return { borde: pt[pt.length - 1][0], contorno: s };
}
export type Medida = { borde: number; cm: number };
export function mide(m: Modelo, l: Linea, idMenton: number): Medida { if (deQuien !== m) agrupa(m, idMenton); if (l.alto) { const a = l.alto(m); return { borde: a, cm: a * 100 }; } const r = corta(m, l.plano!(m)); return { borde: r.borde, cm: (l.dato === "ancho" ? r.borde * 2 : r.contorno) * 100 }; }
export const estatura = (m: Modelo, idMenton: number) => { if (deQuien !== m) agrupa(m, idMenton); const z = altoCabeza(m); return { cm: z * 100, cabezas: z / Math.max(0.05, z - altoMenton(m)) }; };

// ── poses: el dedo lleva una articulación y las de arriba la siguen ──
export type Nudo = { id: string; etiqueta: string; hueso: number; punto: V3; cadena: number[]; gira: number };
const nudo = (id: string, etiqueta: string, hueso: number, cad: number[], gira = hueso, punto: V3 = [0, 0, 0]): Nudo => ({ id, etiqueta, hueso, punto, cadena: cad, gira });
export const NUDOS: Nudo[] = [
	nudo("cabeza", "Cabeza", 5, [4, 5], 5, [0, -0.02, 0.15]), nudo("pecho", "Pecho", 3, [1, 2, 3], 3, [0, 0, 0.05]), nudo("pelvis", "Cadera", 0, []),
	nudo("codoR", "Codo derecho", 8, [6, 7], 7), nudo("manoR", "Mano derecha", 9, [6, 7, 8]), nudo("codoL", "Codo izquierdo", 16, [14, 15], 15), nudo("manoL", "Mano izquierda", 17, [14, 15, 16]),
	nudo("rodillaR", "Rodilla derecha", 11, [10], 10), nudo("pieR", "Pie derecho", 12, [10, 11]), nudo("rodillaL", "Rodilla izquierda", 19, [18], 18), nudo("pieL", "Pie izquierdo", 20, [18, 19]),
];
const donde = (H: Float32Array, m: Modelo, h: number, d: V3): V3 => { const q = [m.piv[h * 3] + d[0], m.piv[h * 3 + 1] + d[1], m.piv[h * 3 + 2] + d[2]]; return [0, 4, 8].map((f) => H[h * 12 + f] * q[0] + H[h * 12 + f + 1] * q[1] + H[h * 12 + f + 2] * q[2] + H[h * 12 + f + 3]) as V3; };
export const lugarDe = (H: Float32Array, m: Modelo, n: Nudo) => donde(H, m, n.hueso, n.punto);
const FK = new Float32Array(22 * 12), COSTO = (h: number) => (h === 6 || h === 14 ? 9 : h === 4 || h === 5 ? 1 : 1);
/** Lleva el punto a `meta` moviendo lo menos posible las articulaciones de la cadena. */
function alcanza(m: Modelo, ang: Float32Array, ini: Float32Array, cad: number[], h: number, pt: V3, meta: V3) {
	const v: number[] = cad.flatMap((b) => (b === 11 || b === 19 ? [b * 3] : [b * 3, b * 3 + 1, b * 3 + 2])), n = v.length, J = v.map(() => [0, 0, 0]);
	for (let it = 0; it < 14; it++) {
		cadena(m, ang, FK); const p = donde(FK, m, h, pt), r = [0, 1, 2].map((e) => (meta[e] - p[e]) * 100), g = Math.hypot(...r); if (g < 0.05) break; const paso = Math.min(1, 9 / g); r.forEach((_, e) => { r[e] *= paso; });
		v.forEach((k, i) => { const a = ang[k]; ang[k] = a + 0.5; cadena(m, ang, FK); const q = donde(FK, m, h, pt); ang[k] = a; J[i] = [0, 1, 2].map((e) => ((q[e] - p[e]) * 100) / 0.5); });
		// mínimos cuadrados con freno: (J Jᵗ/costo + λ) y = r
		const A = [0, 1, 2].map((a) => [0, 1, 2].map((b) => J.reduce((s, j, i) => s + (j[a] * j[b]) / COSTO(Math.floor(v[i] / 3)), 0) + (a === b ? 0.12 : 0))), d = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]), D = d(A); if (Math.abs(D) < 1e-12) break;
		const y = [0, 1, 2].map((c) => d(A.map((f, i) => f.map((x, j) => (j === c ? r[i] : x)))) / D);
		for (let i = 0; i < n; i++) { const k = v[i], cambio = (J[i][0] * y[0] + J[i][1] * y[1] + J[i][2] * y[2]) / COSTO(Math.floor(k / 3)); ang[k] += Math.max(-14, Math.min(14, cambio)) + (ini[k] - ang[k]) * 0.01; } limita(ang);
	}
}
export type Arrastre = { n: Nudo; ini: Float32Array; raiz: V3; p0: V3; pies: { h: number; p: V3; R: number[] }[] };
const leeR = (h: number) => [0, 1, 2, 4, 5, 6, 8, 9, 10].map((e) => FK[h * 12 + e]);
export function empieza(m: Modelo, n: Nudo, ang: Float32Array, raiz: V3): Arrastre { const a = ang.slice(); cadena(m, a, FK); return { n, ini: a, raiz: [...raiz], p0: lugarDe(FK, m, n), pies: [12, 20].map((h) => ({ h, p: donde(FK, m, h, [0, 0, 0]), R: leeR(h) })) }; }
/** Deja el pie mirando como estaba, aunque la pierna haya girado. */
function apoya(m: Modelo, ang: Float32Array, h: number, R: number[]) { cadena(m, ang, FK); const P = leeR(h - 1), L = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => P[i] * R[j] + P[3 + i] * R[3 + j] + P[6 + i] * R[6 + j])), e = separa(L); for (let k = 0; k < 3; k++) ang[h * 3 + k] = e[k]; limita(ang); }
/** `d`: cuánto se movió el dedo, en metros y en los ejes de la figura. */
export function arrastra(m: Modelo, a: Arrastre, d: V3): { ang: Float32Array; raiz: V3 } {
	const ang = a.ini.slice(); let raiz = a.raiz;
	if (a.n.id === "pelvis") { const k: V3 = [Math.max(-0.35, Math.min(0.35, d[0])), Math.max(-0.35, Math.min(0.35, d[1])), Math.max(-0.75, Math.min(0.1, d[2]))]; raiz = [a.raiz[0] + k[0], a.raiz[1] + k[1], 0]; for (const p of a.pies) { alcanza(m, ang, a.ini, [p.h - 2, p.h - 1], p.h, [0, 0, 0], [p.p[0] - k[0], p.p[1] - k[1], p.p[2] - k[2]]); apoya(m, ang, p.h, p.R); } return { ang, raiz }; }
	alcanza(m, ang, a.ini, a.n.cadena, a.n.hueso, a.n.punto, [a.p0[0] + d[0], a.p0[1] + d[1], a.p0[2] + d[2]]); const pie = a.pies.find((p) => p.h === a.n.hueso); if (pie) apoya(m, ang, pie.h, pie.R); return { ang, raiz };
}
export const aPose = (ang: Float32Array, raiz: V3): Pose => { const r: Pose = {}; NOMBRES.forEach((n, h) => { const v = [0, 1, 2].map((e) => Math.round(ang[h * 3 + e] * 10) / 10) as V3; if (v.some((x) => x)) r[n] = v; }); if (raiz.some((x) => Math.abs(x) > 0.001)) r.raiz = raiz.map((x) => Math.round(x * 1000) / 1000) as V3; return r; };
/** Copia brazo y pierna de un lado al otro, como en un espejo. */
export function espeja(p: Pose, de: "L" | "R"): Pose { const a = de === "L" ? "R" : "L", r: Pose = { ...p }; for (const n of ["clav", "brazo", "ante", "mano", "muslo", "pierna", "pie", "dedos"]) { const v = p[n + de]; if (v) r[n + a] = [v[0], -v[1], -v[2]]; else delete r[n + a]; } return r; }
