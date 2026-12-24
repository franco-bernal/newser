/** Poses en grados por hueso [x, y, z], en ejes del mundo: x su izquierda, y atrás, z arriba. */
import { HUESOS, type Modelo } from "./modelo";
export type Mat = Float32Array;
const PADRE = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 12, 3, 14, 15, 16, 0, 18, 19, 20];
export const NOMBRES = ["pelvis", "lumbar", "torax", "pecho", "cuello", "cabeza", ...["R", "L"].flatMap((s) => ["clav", "brazo", "ante", "mano", "muslo", "pierna", "pie", "dedos"].map((x) => x + s))];
const ID: Record<string, number> = Object.fromEntries(NOMBRES.map((n, i) => [n, i]));
type Pose = Record<string, [number, number, number]>;
/** Espalda arqueada, pecho arriba, hombros atrás y abajo, mentón en alto. */
const ERGUIDA: Pose = { pelvis: [6, 0, 0], lumbar: [-6, 0, 0], torax: [-6, 0, 0], pecho: [-3, 0, 0], cuello: [7, 0, 0], cabeza: [-2, 0, 0], clavL: [0, 5, 10], clavR: [0, -5, -10] };
const QUIETA: Pose = { pelvis: [0, 3, 3], lumbar: [-1, -3, -1], torax: [-1, -3, -1], pecho: [0, 0, -1], cuello: [2, 1.5, 0], cabeza: [0, 1.5, 0], brazoL: [2, 13, 0], brazoR: [2, -13, 0], anteL: [-7, 0, 0], anteR: [-7, 0, 0], muslosR: [0, 0, 0], musloR: [0, -4, 0], musloL: [-7, -5, 9], piernaL: [11, 2, 0], pieL: [-4, 0, 3] };
export const POSES: { id: string; etiqueta: string; pose: Pose; mueve?: (t: number, p: Pose) => void }[] = [
	{ id: "orgullosa", etiqueta: "Orgullosa", pose: { ...ERGUIDA, pelvis: [6, 3.5, 4], lumbar: [-6, -3.5, -1], torax: [-6, -2.5, -2], pecho: [-3, 0, -1], cabeza: [-3, 1.5, -3], musloR: [-7, -5, -9], piernaR: [1, 0, 0], musloL: [-11, -12, 14], piernaL: [9, 2, 0], pieL: [-4, 6, 0], pieR: [0, 2, 0], brazoL: [12, 8, 0], anteL: [-16, 0, 0], brazoR: [12, -8, 0], anteR: [-16, 0, 0] } },
	{ id: "modelo", etiqueta: "Modelo", pose: { ...ERGUIDA, pelvis: [6, 7, 12], lumbar: [-6, -7, -5], torax: [-6, -4, -5], pecho: [-3, 1, -2], cuello: [7, 1, 0], cabeza: [-3, 4, -6], musloR: [-6, -7, -14], piernaR: [0, 0, 0], musloL: [-20, 3, 4], piernaL: [18, 0, 0], pieL: [-3, 0, 0], clavL: [0, 2, 8], brazoL: [24, -20, 0], anteL: [-30, 74, 0], manoL: [0, 20, 0], brazoR: [8, -7, 0], anteR: [-10, 0, 0] } },
	{ id: "quieta", etiqueta: "Descanso", pose: QUIETA },
	{ id: "firme", etiqueta: "Firme", pose: { brazoL: [0, 13, 0], brazoR: [0, -13, 0], anteL: [-4, 0, 0], anteR: [-4, 0, 0] } },
	{ id: "camina", etiqueta: "Caminar", pose: {}, mueve: (t, p) => {
		const f = t * 5.6, s = Math.sin(f), c = Math.cos(f), rod = (x: number) => 6 + 52 * Math.max(0, x) ** 1.4;
		Object.assign(p, { ...ERGUIDA, pelvis: [5, 4 * s, 7 * s], lumbar: [-4, -4 * s, -5 * s], torax: [-5, -2 * s, -6 * s], pecho: [-2, 0, -4 * s], cabeza: [-2, 0, 5 * s], musloL: [-22 * s - 10, -2 - 4 * s, -7 * s], musloR: [22 * s - 10, 2 - 4 * s, -7 * s], piernaL: [rod(c), 0, 0], piernaR: [rod(-c), 0, 0], pieL: [-8 * c, 0, 0], pieR: [8 * c, 0, 0], brazoL: [20 * s, 12, 0], brazoR: [-20 * s, -12, 0], anteL: [-16 + 8 * s, 0, 0], anteR: [-16 - 8 * s, 0, 0] });
	} },
	{ id: "cadera", etiqueta: "Mano en la cadera", pose: { ...QUIETA, pelvis: [0, 5, 6], lumbar: [-1, -5, -3], brazoL: [12, -18, 0], anteL: [-26, 72, 0], manoL: [0, 20, 0] } },
	{ id: "saluda", etiqueta: "Saludar", pose: { ...QUIETA, clavR: [0, 6, 0], brazoR: [-14, 62, 0], anteR: [-20, 92, 0], cabeza: [0, -5, 4] }, mueve: (t, p) => { p.manoR = [0, 14 * Math.sin(t * 7), 0]; p.anteR = [-20, 92 + 9 * Math.sin(t * 7 - 0.6), 0]; } },
	{ id: "guardia", etiqueta: "En guardia", pose: { pelvis: [6, 0, 24], lumbar: [4, 0, -4], torax: [3, 0, -4], cuello: [-3, 0, -6], cabeza: [-5, 0, -9], musloL: [-32, -5, 6], piernaL: [27, 0, 0], pieL: [-1, 0, 0], musloR: [9, 7, -12], piernaR: [10, 0, 0], pieR: [-19, 0, 0], brazoR: [-34, -4, 20], anteR: [-62, 0, 20], brazoL: [-26, 6, -14], anteL: [-74, 0, -20] } },
	{ id: "espada", etiqueta: "Sacar la espada", pose: { ...QUIETA, pecho: [-3, 0, -8], clavR: [0, 12, 0], brazoR: [28, 118, 0], anteR: [70, 120, 20], cabeza: [2, 0, 8] } },
];
function giro([x, y, z]: number[]): number[] {
	const r = Math.PI / 180, a = Math.sin(x * r), A = Math.cos(x * r), b = Math.sin(y * r), B = Math.cos(y * r), c = Math.sin(z * r), C = Math.cos(z * r);
	return [C * B, C * b * a - c * A, C * b * A + c * a, c * B, c * b * a + C * A, c * b * A - C * a, -b, B * a, B * A];
}
const actual = new Float32Array(HUESOS * 3);

// ── los brazos no atraviesan el cuerpo ni la falda ──
const ALTOS = 48, VUELTA = 32, Z0 = 0.55, Z1 = 1.40, borde = new Float32Array(ALTOS * VUELTA), abre = [0, 0], puntos: number[][] = [[], []];
/** Mide el contorno del cuerpo (con o sin falda) y elige puntos de cada antebrazo y mano para vigilarlos. */
export function contorno(m: Modelo, falda: boolean) {
	const p = m.forma, c = m.crudo, cx = m.piv[0], cy = m.piv[1], sube = m.piv[2] - m.piv0[2];
	borde.fill(0); puntos[0].length = puntos[1].length = 0;
	for (let i = 0; i < m.puntos; i++) {
		const o = i * 28, mt = c[o + 6], h = c[o + 16];
		if (mt === 9 || mt === 7 || mt === 8 || mt === 10) continue;
		const lado = h === 8 || h === 9 ? 0 : h === 16 || h === 17 ? 1 : -1;
		if (lado >= 0) { if (i % (mt === 0 ? 17 : 7) === 0) puntos[lado].push(i); continue; }
		if (h === 7 || h === 15 || h === 6 || h === 14 || h === 5 || h === 4 || ((mt === 3 || mt === 11) && !falda)) continue;
		const f = ((p[i * 3 + 2] - sube - Z0) / (Z1 - Z0)) * ALTOS; if (f < 0 || f >= ALTOS) continue;
		const dx = p[i * 3] - cx, dy = p[i * 3 + 1] - cy, r = Math.hypot(dx, dy), a = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * VUELTA) % VUELTA;
		for (let z = -1; z <= 1; z++) for (let g = -1; g <= 1; g++) { const y = Math.floor(f) + z; if (y < 0 || y >= ALTOS) continue; const q = y * VUELTA + ((a + g + VUELTA) % VUELTA); if (r > borde[q]) borde[q] = r; }
	}
}
/** Cuánto le falta al brazo para salir del cuerpo, en radianes. */
function mete(m: Modelo, lado: number, H: Float32Array): number {
	const p = m.forma, c = m.crudo, sube = m.piv[2] - m.piv0[2], hb = lado ? 15 : 7; let peor = 0;
	const sx = H[hb * 12] * m.piv[hb * 3] + H[hb * 12 + 1] * m.piv[hb * 3 + 1] + H[hb * 12 + 2] * m.piv[hb * 3 + 2] + H[hb * 12 + 3], sz = H[hb * 12 + 8] * m.piv[hb * 3] + H[hb * 12 + 9] * m.piv[hb * 3 + 1] + H[hb * 12 + 10] * m.piv[hb * 3 + 2] + H[hb * 12 + 11];
	for (const i of puntos[lado]) {
		const o = c[i * 28 + 16] * 12, x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], w = [0, 4, 8].map((f) => H[o + f] * x + H[o + f + 1] * y + H[o + f + 2] * z + H[o + f + 3]);
		// de vuelta al espacio de la pelvis en reposo
		const a = w[0] - H[3], b = w[1] - H[7], d = w[2] - H[11], qx = H[0] * a + H[4] * b + H[8] * d - m.piv[0], qy = H[1] * a + H[5] * b + H[9] * d - m.piv[1], qz = H[2] * a + H[6] * b + H[10] * d - sube, f = Math.floor(((qz - Z0) / (Z1 - Z0)) * ALTOS); if (f < 0 || f >= ALTOS) continue;
		const g = Math.floor(((Math.atan2(qy, qx) + Math.PI) / (2 * Math.PI)) * VUELTA) % VUELTA, falta = borde[f * VUELTA + g] + 0.008 - Math.hypot(qx, qy); if (falta > 0) peor = Math.max(peor, falta / Math.max(0.22, Math.hypot(w[0] - sx, w[2] - sz)));
	}
	return peor;
}

/** Escribe 22 matrices de 3×4 (por filas) en `sal`. Va suavemente hacia la pose pedida. */
export function arma(m: Modelo, i: number, t: number, dt: number, sal: Float32Array) {
	const piv = m.piv;
	const P = POSES[i], p: Pose = { ...P.pose };
	P.mueve?.(t, p);
	const res = Math.sin(t * 1.35), k = 1 - Math.exp(-dt * (P.id === "camina" ? 14 : 7));
	for (let h = 0; h < HUESOS; h++) { const a = p[NOMBRES[h]] ?? [0, 0, 0]; for (let e = 0; e < 3; e++) actual[h * 3 + e] += (a[e] + (e === 0 && h === ID.torax ? 0.6 * res : 0) - actual[h * 3 + e]) * k; }
	const pon = () => {
		for (let h = 0; h < HUESOS; h++) {
			const r = giro([actual[h * 3], actual[h * 3 + 1] + (h === 7 ? abre[0] : h === 15 ? -abre[1] : h === 9 ? -abre[0] * 0.85 : h === 17 ? abre[1] * 0.85 : 0), actual[h * 3 + 2]]), q = [piv[h * 3], piv[h * 3 + 1], piv[h * 3 + 2]], l = [0, 1, 2].map((f) => q[f] - r[f * 3] * q[0] - r[f * 3 + 1] * q[1] - r[f * 3 + 2] * q[2]);
			const n = [r[0], r[1], r[2], l[0], r[3], r[4], r[5], l[1], r[6], r[7], r[8], l[2]], g = PADRE[h];
			if (g < 0) sal.set(n, 0);
			else for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) sal[h * 12 + f * 4 + c] = sal[g * 12 + f * 4] * n[c] + sal[g * 12 + f * 4 + 1] * n[4 + c] + sal[g * 12 + f * 4 + 2] * n[8 + c] + (c === 3 ? sal[g * 12 + f * 4 + 3] : 0);
		}
	};
	abre[0] = Math.max(0, abre[0] - dt * 14); abre[1] = Math.max(0, abre[1] - dt * 14);
	for (let v = 0; v < 4; v++) { pon(); const a = mete(m, 0, sal), b = mete(m, 1, sal); if (a < 0.004 && b < 0.004) break; abre[0] = Math.min(75, abre[0] + a * 52); abre[1] = Math.min(75, abre[1] + b * 52); if (v === 3) pon(); }
	// el pie más bajo toca el piso
	let baja = 9;
	for (const h of [13, 21]) baja = Math.min(baja, sal[h * 12 + 8] * piv[h * 3] + sal[h * 12 + 9] * piv[h * 3 + 1] + sal[h * 12 + 10] * piv[h * 3 + 2] + sal[h * 12 + 11] - piv[h * 3 + 2]);
	for (const h of [12, 20]) baja = Math.min(baja, sal[h * 12 + 8] * piv[h * 3] + sal[h * 12 + 9] * piv[h * 3 + 1] + sal[h * 12 + 10] * piv[h * 3 + 2] + sal[h * 12 + 11] - piv[h * 3 + 2]);
	for (let h = 0; h < HUESOS; h++) sal[h * 12 + 11] -= baja;
}
/** Líneas del esqueleto ya puesto en la pose. */
export function lineas(piv: Float32Array, m: Float32Array): Float32Array {
	const p = (h: number) => [0, 1, 2].map((f) => m[h * 12 + f * 4] * piv[h * 3] + m[h * 12 + f * 4 + 1] * piv[h * 3 + 1] + m[h * 12 + f * 4 + 2] * piv[h * 3 + 2] + m[h * 12 + f * 4 + 3]), r: number[] = [];
	for (let h = 0; h < HUESOS; h++) {
		if (PADRE[h] < 0) continue;
		const a = p(PADRE[h]), b = p(h), d = b.map((x, e) => x - a[e]), l = Math.hypot(...d) || 1, u = Math.abs(d[2] / l) > 0.9 ? [1, 0, 0] : [0, 0, 1], c = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], cl = Math.hypot(...c) || 1, e1 = c.map((x) => (x / cl) * l * 0.08), e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]].map((x) => x / l), o = a.map((x, e) => x + d[e] * 0.16);
		const v = [e1, e2, e1.map((x) => -x), e2.map((x) => -x)].map((w) => o.map((x, e) => x + w[e]));
		for (let i = 0; i < 4; i++) r.push(...a, ...v[i], ...v[i], ...b, ...v[i], ...v[(i + 1) % 4]);
	}
	return new Float32Array(r);
}
