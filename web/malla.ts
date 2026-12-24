/** La malla de la foto: 187 puntos que deforman la nuestra de forma pareja, encima de lo que hacen las barras. */
import DATOS from "./malla.json";
import { FRENTE, lugar, type Marcas, type P2 } from "./ajuste";
import type { Modelo } from "./modelo";
export const VERTICES = DATOS.vertices as number[], PAREJA = DATOS.pareja as number[], GRUPOS_M = DATOS.grupos as Record<string, number[]>, TOTAL = VERTICES.length;
export const NOMBRE = Array.from({ length: TOTAL }, (_, i) => (i < FRENTE.length ? FRENTE[i] : `m${i}`));
/** Nuestra cara base, marcada por el mismo reconocedor de referencia. */
export const BASE: Marcas = Object.fromEntries((DATOS.base as P2[]).map((p, i) => [NOMBRE[i], p]));
const parte = (g: string) => { const [a, b] = GRUPOS_M[g]; return NOMBRE.slice(a, b); };
const ceja = (g: string) => { const l = parte(g); return [...l.slice(0, 5), ...l.slice(5).reverse()]; };
/** Líneas que se dibujan sobre la foto: [cerrada, puntos]. */
export const LAZOS: [boolean, string[]][] = [[true, parte("labio")], [true, parte("dentro")], [true, parte("ojoR")], [true, parte("ojoL")], [true, ceja("cejaR")], [true, ceja("cejaL")], [false, parte("contorno")]];

/** Pone derechos los puntos, en distancias entre ojos, y promedia los dos lados: un giro leve de la cabeza no deforma. */
export function derechos(q: Marcas): P2[] {
	const a = q.pupilaR, b = q.pupilaL, d = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / d, s = (b[1] - a[1]) / d, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
	const r = NOMBRE.map((n): P2 => { const x = (q[n][0] - cx) / d, y = (q[n][1] - cy) / d; return [x * c + y * s, y * c - x * s]; }), m = r[FRENTE.indexOf("menton")], eje = m[0] / m[1], t = r.map((p): P2 => [p[0] - p[1] * eje, p[1]]);
	return t.map((p, i): P2 => { const o = t[PAREJA[i]]; return PAREJA[i] === i ? [0, p[1]] : [(p[0] - o[0]) / 2, (p[1] + o[1]) / 2]; });
}
/** Lo que a la forma dada por las barras le falta para calzar con la foto, en centésimas de milímetro: [x, z] por punto. */
export function falta(m: Modelo, q: Marcas, v: Record<string, number>): number[] {
	const Q = derechos(q), R = derechos(BASE), P0 = VERTICES.map((i) => lugar(m, i, {})), P1 = VERTICES.map((i) => lugar(m, i, v)), l = FRENTE.indexOf("pupilaL"), r = FRENTE.indexOf("pupilaR"), mm = (P0[l][0] - P0[r][0]) * 1000, sal: number[] = [];
	const D = Q.map((p, i): P2 => [P0[i][0] * 1000 + (p[0] - R[i][0]) * mm - P1[i][0] * 1000, -(P0[i][2] - P0[l][2]) * 1000 + (p[1] - R[i][1]) * mm + (P1[i][2] - P0[l][2]) * 1000]);
	// labios por dentro: la boca queda cerrada aunque en la foto esté abierta
	const [a] = GRUPOS_M.dentro; for (let k = 1; k < 10; k++) { const u = a + k, w = a + 20 - k, z = (D[u][1] + D[w][1]) / 2; D[u] = [D[u][0], z]; D[w] = [D[w][0], z]; }
	// contorno: solo cuenta lo que se aleja o acerca, no lo que resbala por el borde
	const [c0, c1] = GRUPOS_M.contorno; for (let i = c0; i < c1; i++) { const p = R[Math.max(c0, i - 1)], s = R[Math.min(c1 - 1, i + 1)], tx = s[0] - p[0], ty = s[1] - p[1], g = Math.hypot(tx, ty) || 1, n: P2 = [ty / g, -tx / g], k = Math.max(-5, Math.min(5, (D[i][0] * n[0] + D[i][1] * n[1]) * 0.8)); D[i] = [n[0] * k, n[1] * k]; }
	D.forEach((d, i) => { const n = NOMBRE[i], fuera = /^(pupila|pelo|b\d|punta$|puente)/.test(n), t = Math.hypot(d[0], d[1]), k = fuera ? 0 : t > 9 ? 9 / t : 1; sal.push(Math.round(d[0] * k * 100), Math.round(d[1] * k * 100)); }); return sal;
}
let cache: { m: Modelo; anclas: number[]; L: Float64Array; n: number; quien: Int32Array; nudo: Int32Array; nn: number } | null = null;
const FI = (a: number, b: number, c: number) => Math.sqrt(a * a + b * b + c * c);
/** Reparte ese faltante por toda la cara con una superficie suave; nuca, coronilla y cuello no se mueven. */
export function extiende(m: Modelo, f: number[]): Float32Array {
	const p = m.base, sal = new Float32Array(m.puntos * 3), mm = (i: number) => [p[i * 3] * 1000, p[i * 3 + 1] * 1000, p[i * 3 + 2] * 1000];
	if (!cache || cache.m !== m) {
		const cab = m.cabeza, alto = p[VERTICES[FRENTE.indexOf("pupilaL")] * 3 + 2], an: number[] = [], q: number[] = [], visto = new Uint8Array(m.puntos); for (let t = 0; t < cab; t++) visto[m.indices[t]] = 1;
		for (let i = 0, k = 0; i < m.puntos; i++) { const mt = m.crudo[i * 28 + 6], y = p[i * 3 + 1], z = p[i * 3 + 2] - alto; if (mt === 0 && visto[i]) { q.push(i); if ((y > 0.0 || z > 0.085 || z < -0.150) && k++ % 70 === 0) an.push(i); } else if (mt === 8 || mt === 10) q.push(i); }
		// marcas que caen casi en el mismo lugar se juntan en un nudo: si no, tiran en sentidos distintos y la piel rebota
		const nudo = new Int32Array(TOTAL).fill(-1), rep: number[] = [], usa = (i: number) => !/^(pupila|pelo|b\d|punta$|puente|c\d)/.test(NOMBRE[i]); for (let i = 0; i < TOTAL; i++) { if (!usa(i)) continue; const a = mm(VERTICES[i]); let k = rep.findIndex((r) => { const b = mm(r); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.6; }); if (k < 0) { k = rep.length; rep.push(VERTICES[i]); } nudo[i] = k; }
		const nn = rep.length, C = [...rep, ...an].map(mm), n = C.length, N = n + 4, A = new Float64Array(N * N); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i * N + j] = FI(C[i][0] - C[j][0], C[i][1] - C[j][1], C[i][2] - C[j][2]); A[i * N + i] -= i < nn ? 1.2 : 0.2; for (let e = 0; e < 4; e++) A[i * N + n + e] = A[(n + e) * N + i] = e ? C[i][e - 1] : 1; }
		// inversa por Gauss con pivote: se hace una sola vez
		const B = new Float64Array(N * N); for (let i = 0; i < N; i++) B[i * N + i] = 1; for (let c = 0; c < N; c++) { let b = c; for (let i = c + 1; i < N; i++) if (Math.abs(A[i * N + c]) > Math.abs(A[b * N + c])) b = i; if (b !== c) for (let k = 0; k < N; k++) { let t = A[c * N + k]; A[c * N + k] = A[b * N + k]; A[b * N + k] = t; t = B[c * N + k]; B[c * N + k] = B[b * N + k]; B[b * N + k] = t; } const g = 1 / A[c * N + c]; for (let k = 0; k < N; k++) { A[c * N + k] *= g; B[c * N + k] *= g; } for (let i = 0; i < N; i++) { if (i === c) continue; const h = A[i * N + c]; if (!h) continue; for (let k = 0; k < N; k++) { A[i * N + k] -= h * A[c * N + k]; B[i * N + k] -= h * B[c * N + k]; } } }
		cache = { m, anclas: [...rep, ...an], L: B, n, quien: Int32Array.from(q), nudo, nn };
	}
	const { L, n, anclas, quien, nudo, nn } = cache, zm = mm(VERTICES[FRENTE.indexOf("menton")])[2], N = n + 4, C = anclas.map(mm), W = [0, 1].map((e) => { const w = new Float64Array(N), d = new Float64Array(nn), c = new Float64Array(nn); for (let j = 0; j < TOTAL; j++) if (nudo[j] >= 0) { d[nudo[j]] += f[j * 2 + e] / 100; c[nudo[j]]++; } for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < nn; j++) s += L[i * N + j] * d[j] / c[j]; w[i] = s; } return w; });
	for (const i of quien) { const [x, y, z] = mm(i); let a = W[0][n] + W[0][n + 1] * x + W[0][n + 2] * y + W[0][n + 3] * z, b = W[1][n] + W[1][n + 1] * x + W[1][n + 2] * y + W[1][n + 3] * z; for (let j = 0; j < n; j++) { const k = FI(x - C[j][0], y - C[j][1], z - C[j][2]); a += W[0][j] * k; b += W[1][j] * k; } const ap = Math.max(0, Math.min(1, (-y - 5) / 45)) * Math.max(0, Math.min(1, (z - zm + 32) / 28)); sal[i * 3] = (a / 1000) * ap; sal[i * 3 + 2] = (-b / 1000) * ap; }
	return sal;
}
/** El párpado nunca queda por dentro del ojo. */
export function saca(m: Modelo, p: Float32Array) {
	for (const lado of ["pupilaL", "pupilaR"]) { const f = VERTICES[FRENTE.indexOf(lado)] * 3; let x = 0, y = 0, z = 0, n = 0, R = 0; const mate = m.crudo; let a = f / 3; while (a > 0 && mate[(a - 1) * 28 + 6] === 7 && Math.sign(p[(a - 1) * 3]) === Math.sign(p[f])) a--; let b = f / 3; while (b < m.puntos && mate[b * 28 + 6] === 7 && Math.sign(p[b * 3] || p[f]) === Math.sign(p[f])) b++; const at = p[f + 1]; let hi = -9; for (let i = a; i < b; i++) { x += p[i * 3]; z += p[i * 3 + 2]; n++; } x /= n; z /= n; for (let i = a; i < b; i++) hi = Math.max(hi, Math.hypot(p[i * 3] - x, p[i * 3 + 2] - z)); R = hi; y = at + R; const R2 = R + 0.0003; for (const i of cache!.quien) { const o = i * 3, dx = p[o] - x, dy = p[o + 1] - y, dz = p[o + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < R2 && dy < 0.002 && d > 1e-5) { const k = R2 / d; p[o] = x + dx * k; p[o + 1] = y + dy * k; p[o + 2] = z + dz * k; } } }
}
