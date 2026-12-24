/** Escultura: una red de puntos de control sobre el cuerpo. El pincel mueve esos puntos y la piel, la ropa y el pelo cercanos los siguen. */
import type { Modelo } from "./modelo";
export type Pincel = "empujar" | "inflar" | "hundir" | "suavizar" | "borrar";
export const PINCELES: [Pincel, string][] = [["empujar", "Empujar"], ["inflar", "Inflar"], ["hundir", "Hundir"], ["suavizar", "Suavizar"], ["borrar", "Borrar"]];
/** Barras cuyo máximo también vale para el pincel. */
const CON_TOPE = ["busto", "cadera", "gluteos"];
type Red = {
	n: number; vert: Int32Array; pos: Float32Array; nor: Float32Array; radio: Float32Array; espejo: Int32Array; hueso: Uint8Array;
	/** Vecinos de cada control (para suavizar) y controles de cada vértice con su peso. */ vIni: Int32Array; vec: Int32Array; pIni: Int32Array; pQuien: Int32Array; pPeso: Float32Array;
};
const cache = new WeakMap<Modelo, Red>();
/** Rejilla para buscar puntos cercanos sin recorrerlos todos. */
function rejilla(p: Float32Array, n: number, c: number) {
	const m = new Map<number, number[]>(), k = (x: number, y: number, z: number) => (Math.floor(x / c) + 500) * 1e6 + (Math.floor(y / c) + 500) * 1e3 + Math.floor(z / c) + 100, pon = (i: number) => { const q = k(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), l = m.get(q); if (l) l.push(i); else m.set(q, [i]); };
	for (let i = 0; i < n; i++) pon(i);
	return { pon, cerca: (x: number, y: number, z: number, f: (i: number) => void) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) m.get(k(x + a * c, y + b * c, z + d * c))?.forEach(f); } };
}
export function red(m: Modelo): Red {
	const ya = cache.get(m); if (ya) return ya;
	const b = m.base, nb = m.normalBase, c = m.crudo, mat = (i: number) => c[i * 28 + 6], hue = (i: number) => c[i * 28 + 16], ds = (i: number, p: Float32Array, j: number) => Math.hypot(b[i * 3] - p[j * 3], b[i * 3 + 1] - p[j * 3 + 1], b[i * 3 + 2] - p[j * 3 + 2]);
	// separación entre controles: fina en la cara y las manos, amplia en el cuerpo
	const paso = (i: number) => { const h = hue(i); return h === 5 && b[i * 3 + 1] < -0.03 ? 0.0065 : h === 5 || h === 4 ? 0.013 : h === 9 || h === 17 ? 0.010 : 0.019; };
	const vert: number[] = [], pos = new Float32Array(5000 * 3), R = rejilla(pos, 0, 0.019), rad: number[] = [];
	for (let i = 0; i < m.puntos && vert.length < 5000; i++) {
		const t = mat(i); if (t !== 0 && t !== 1 && t !== 4) continue; const s = paso(i); let libre = true;
		R.cerca(b[i * 3], b[i * 3 + 1], b[i * 3 + 2], (j) => { if (libre && ds(i, pos, j) < Math.min(s, rad[j]) && nb[i * 3] * nb[vert[j] * 3] + nb[i * 3 + 1] * nb[vert[j] * 3 + 1] + nb[i * 3 + 2] * nb[vert[j] * 3 + 2] > -0.2) libre = false; });
		if (!libre) continue; const j = vert.length; vert.push(i); rad.push(s); for (let e = 0; e < 3; e++) pos[j * 3 + e] = b[i * 3 + e]; R.pon(j);
	}
	const n = vert.length, P = pos.slice(0, n * 3), nor = new Float32Array(n * 3), radio = Float32Array.from(rad, (r) => r * 2.4), G = rejilla(P, n, 0.047); vert.forEach((i, j) => { for (let e = 0; e < 3; e++) nor[j * 3 + e] = nb[i * 3 + e]; });
	const espejo = new Int32Array(n), vIni = new Int32Array(n + 1), vec: number[] = [];
	for (let j = 0; j < n; j++) {
		let d0 = 9, q = j; G.cerca(-P[j * 3], P[j * 3 + 1], P[j * 3 + 2], (k) => { const d = Math.hypot(P[k * 3] + P[j * 3], P[k * 3 + 1] - P[j * 3 + 1], P[k * 3 + 2] - P[j * 3 + 2]); if (d < d0) { d0 = d; q = k; } }); espejo[j] = q;
		G.cerca(P[j * 3], P[j * 3 + 1], P[j * 3 + 2], (k) => { if (k !== j && Math.hypot(P[k * 3] - P[j * 3], P[k * 3 + 1] - P[j * 3 + 1], P[k * 3 + 2] - P[j * 3 + 2]) < radio[j] * 0.85 && nor[k * 3] * nor[j * 3] + nor[k * 3 + 1] * nor[j * 3 + 1] + nor[k * 3 + 2] * nor[j * 3 + 2] > 0) vec.push(k); }); vIni[j + 1] = vec.length;
	}
	const pIni = new Int32Array(m.puntos + 1), quien: number[] = [], peso: number[] = [];
	for (let i = 0; i < m.puntos; i++) {
		const t = mat(i), a = quien.length; let s = 0;
		if (t !== 7) G.cerca(b[i * 3], b[i * 3 + 1], b[i * 3 + 2], (j) => { const d = ds(i, P, j) / radio[j]; if (d >= 1 || (t <= 1 && nb[i * 3] * nor[j * 3] + nb[i * 3 + 1] * nor[j * 3 + 1] + nb[i * 3 + 2] * nor[j * 3 + 2] < -0.2)) return; const w = (1 - d * d) ** 2; quien.push(j); peso.push(w); s += w; });
		// la piel sigue del todo; pelo y falda, menos mientras más lejos están
		const f = t <= 1 || t === 4 ? 1 / (s || 1) : 1 / Math.max(1, s); for (let k = a; k < peso.length; k++) peso[k] *= f; pIni[i + 1] = quien.length;
	}
	const r: Red = { n, vert: Int32Array.from(vert), pos: P, nor, radio, espejo, hueso: Uint8Array.from(vert, hue), vIni, vec: Int32Array.from(vec), pIni, pQuien: Int32Array.from(quien), pPeso: Float32Array.from(peso) }; cache.set(m, r); return r;
}
/** Ningún punto pasa su tope: 15 mm en la cabeza, 60 en el resto, y en pecho y cadera el máximo de sus barras. */
export function acota(m: Modelo, d: Float32Array, valor: Record<string, number>, techo: Record<string, number>) {
	const r = red(m), arriba = new Float32Array(r.n * 3), falta = new Float32Array(r.n * 3);
	for (const b of CON_TOPE) { const q = m.barras.get(b); if (!q) continue; const t = techo[b] / 100, f = t - (valor[b] ?? 0) / 100, e = q.escala; for (let j = 0; j < r.n; j++) { const v = r.vert[j]; let o = 0; for (let i = 0; i < q.tramos.length; i += 2) { const a = q.tramos[i], l = q.tramos[i + 1]; if (v < a) break; if (v < a + l) { const k = (o + v - a) * 3; for (let c = 0; c < 3; c++) { arriba[j * 3 + c] += q.datos[k + c] * e * t; falta[j * 3 + c] += q.datos[k + c] * e * f; } break; } o += l; } } }
	for (let j = 0; j < r.n; j++) {
		const o = j * 3, max = r.hueso[j] === 5 ? 0.015 : 0.06, l = Math.hypot(d[o], d[o + 1], d[o + 2]); if (l > max) for (let e = 0; e < 3; e++) d[o + e] *= max / l;
		const s0 = Math.min(1, Math.max(0, (Math.hypot(arriba[o], arriba[o + 1], arriba[o + 2]) - 0.002) / 0.006)); if (!s0) continue;
		const N = r.nor, tope = Math.max(0, falta[o] * N[o] + falta[o + 1] * N[o + 1] + falta[o + 2] * N[o + 2]) + (1 - s0) * 0.06, sale = d[o] * N[o] + d[o + 1] * N[o + 1] + d[o + 2] * N[o + 2]; if (sale > tope) for (let e = 0; e < 3; e++) d[o + e] -= N[o + e] * (sale - tope);
	}
}
/** Suma la escultura a la forma: `desde` es la forma sin esculpir. */
export function aplica(m: Modelo, d: Float32Array, desde: Float32Array) {
	const { pIni, pQuien, pPeso } = red(m), f = m.forma; f.set(desde);
	for (let i = 0; i < m.puntos; i++) for (let k = pIni[i]; k < pIni[i + 1]; k++) { const j = pQuien[k] * 3, w = pPeso[k]; f[i * 3] += d[j] * w; f[i * 3 + 1] += d[j + 1] * w; f[i * 3 + 2] += d[j + 2] * w; }
}
/** Una pasada del pincel en `c` (cuerpo en reposo, ya moldeado). `mov`: lo que se corrió el dedo. */
export function pasa(m: Modelo, d: Float32Array, p: Pincel, c: number[], n: number[], mov: number[], tam: number, fuerza: number, ambos: boolean) {
	const r = red(m), F = m.forma, cambio = new Float32Array(r.n * 3), lado = (s: number) => {
		for (let j = 0; j < r.n; j++) {
			const o = j * 3, v = r.vert[j] * 3, x = Math.hypot(F[v] - c[0] * s, F[v + 1] - c[1], F[v + 2] - c[2]) / tam; if (x >= 1 || r.nor[o] * n[0] * s + r.nor[o + 1] * n[1] + r.nor[o + 2] * n[2] < -0.1) continue; const w = (1 - x * x) ** 2;
			if (p === "empujar") { cambio[o] += mov[0] * s * w; cambio[o + 1] += mov[1] * w; cambio[o + 2] += mov[2] * w; }
			else if (p === "inflar" || p === "hundir") { const k = (p === "inflar" ? 1 : -1) * w * fuerza * tam * 0.05; for (let e = 0; e < 3; e++) cambio[o + e] += r.nor[o + e] * k; }
			else if (p === "borrar") for (let e = 0; e < 3; e++) cambio[o + e] -= d[o + e] * Math.min(1, w * fuerza * 0.35);
			else { const a = r.vIni[j], b = r.vIni[j + 1]; if (b > a) for (let e = 0; e < 3; e++) { let t = 0; for (let k = a; k < b; k++) t += d[r.vec[k] * 3 + e] * 0.6 + (F[r.vert[r.vec[k]] * 3 + e] - F[v + e]) * 0.4; cambio[o + e] += (t / (b - a) - d[o + e] * 0.6) * w * fuerza * 0.5; } }
		}
	};
	lado(1); if (ambos && Math.abs(c[0]) > 0.002) lado(-1);
	if (ambos) for (let j = 0; j < r.n; j++) if (r.espejo[j] === j) cambio[j * 3] = 0;
	for (let i = 0; i < d.length; i++) d[i] += cambio[i];
}
/** Para el JSON: solo los puntos movidos, [lugar en mm, movimiento en décimas de mm]. */
export function empaca(m: Modelo, d: Float32Array): number[] | undefined { const r = red(m), s: number[] = []; for (let j = 0; j < r.n; j++) { const q = [0, 1, 2].map((e) => Math.round(d[j * 3 + e] * 1e4)); if (q.some((x) => x)) s.push(...[0, 1, 2].map((e) => Math.round(r.pos[j * 3 + e] * 1000)), ...q); } return s.length ? s : undefined; }
export function abre(m: Modelo, l: number[] | undefined): Float32Array { const r = red(m), d = new Float32Array(r.n * 3); if (!l) return d; const G = rejilla(r.pos, r.n, 0.02); for (let i = 0; i < l.length; i += 6) { const p = [l[i] / 1000, l[i + 1] / 1000, l[i + 2] / 1000]; let q = -1, d0 = 0.006; G.cerca(p[0], p[1], p[2], (j) => { const x = Math.hypot(r.pos[j * 3] - p[0], r.pos[j * 3 + 1] - p[1], r.pos[j * 3 + 2] - p[2]); if (x < d0) { d0 = x; q = j; } }); if (q >= 0) for (let e = 0; e < 3; e++) d[q * 3 + e] = l[i + 3 + e] / 1e4; } return d; }
export const limpiaTalla = (l: unknown): number[] | undefined => (Array.isArray(l) && l.length % 6 === 0 && l.length > 0 && l.length <= 30000 && l.every((x) => Number.isFinite(x)) ? l.map((x) => Math.round(Math.max(-2500, Math.min(2500, x)))) : undefined);
