/** Poses en grados por hueso [x, y, z], en ejes del mundo: x su izquierda, y atrás, z arriba. */
import { HUESOS } from "./modelo";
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
/** Escribe 22 matrices de 3×4 (por filas) en `sal`. Va suavemente hacia la pose pedida. */
export function arma(piv: Float32Array, i: number, t: number, dt: number, sal: Float32Array) {
	const P = POSES[i], p: Pose = { ...P.pose };
	P.mueve?.(t, p);
	const res = Math.sin(t * 1.35), k = 1 - Math.exp(-dt * (P.id === "camina" ? 14 : 7));
	for (let h = 0; h < HUESOS; h++) { const a = p[NOMBRES[h]] ?? [0, 0, 0]; for (let e = 0; e < 3; e++) actual[h * 3 + e] += (a[e] + (e === 0 && h === ID.torax ? 0.6 * res : 0) - actual[h * 3 + e]) * k; }
	for (let h = 0; h < HUESOS; h++) {
		const r = giro([actual[h * 3], actual[h * 3 + 1], actual[h * 3 + 2]]), q = [piv[h * 3], piv[h * 3 + 1], piv[h * 3 + 2]], l = [0, 1, 2].map((f) => q[f] - r[f * 3] * q[0] - r[f * 3 + 1] * q[1] - r[f * 3 + 2] * q[2]);
		const m = [r[0], r[1], r[2], l[0], r[3], r[4], r[5], l[1], r[6], r[7], r[8], l[2]], g = PADRE[h];
		if (g < 0) sal.set(m, 0);
		else for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) sal[h * 12 + f * 4 + c] = sal[g * 12 + f * 4] * m[c] + sal[g * 12 + f * 4 + 1] * m[4 + c] + sal[g * 12 + f * 4 + 2] * m[8 + c] + (c === 3 ? sal[g * 12 + f * 4 + 3] : 0);
	}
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
