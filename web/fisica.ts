/** Pelo y falda con física: partículas que recuerdan su lugar (Verlet), largos fijos y choque con el cuerpo. */
import type { Modelo } from "./modelo";
import type { Mat } from "./poses";
export const GRUPOS = 48, NUDOS = 10;
const FILAS = 11, PU = 18, MECHON = PU * 2;
/** Tramos del cuerpo contra los que se choca: hueso, desde, hasta. */
const TRAMOS = [[10, 10, 11], [18, 18, 19], [0, 0, 1], [1, 1, 2], [2, 2, 3], [3, 3, 4], [4, 4, 5], [7, 7, 8], [15, 15, 16]];
type Capsula = { h: number; a: number[]; b: number[]; r: number[] };

export class Fisica {
	private m: Modelo; private caps: Capsula[] = []; private W = new Float32Array(0);
	// falda
	ini = 0; n = 0; private col = 0; private fx: Float32Array; private fv: Float32Array; private meta: Float32Array; private lv = new Float32Array(0); private lh = new Float32Array(0); private ld = new Float32Array(0); private lb = new Float32Array(0); private l2 = new Float32Array(0); private radio = new Float32Array(0); normal: Int8Array; private aire: Float32Array;
	// pelo
	private pi = 0; private np = 0; private rep: Float32Array; private pp: Float32Array; private px: Float32Array; private pv: Float32Array; private pm: Float32Array; private lar: Float32Array; readonly corre = new Float32Array(GRUPOS * NUDOS * 4); private fijo: Float32Array; private margen: Float32Array; private nueva = true;
	constructor(m: Modelo) {
		this.m = m;
		const mat = (i: number) => m.crudo[i * 28 + 6]; let i = 0;
		while (mat(i) !== 3) i++; this.ini = i; while (mat(i) === 3) i++; this.n = i - this.ini; this.col = this.n / FILAS;
		while (i < m.puntos && mat(i) !== 9) i++; this.pi = i; this.np = m.puntos - i;
		this.fx = new Float32Array(this.n * 3); this.fv = new Float32Array(this.n * 3); this.meta = new Float32Array(this.n * 3); this.normal = new Int8Array(this.n * 4); this.aire = new Float32Array(this.n * 3);
		const q = GRUPOS * NUDOS; this.rep = new Float32Array(q * 3); this.pp = new Float32Array(q); this.px = new Float32Array(q * 3); this.pv = new Float32Array(q * 3); this.pm = new Float32Array(q * 3); this.lar = new Float32Array(q); this.fijo = new Float32Array(q); this.margen = new Float32Array(q * TRAMOS.length);
	}
	/** Después de moldear: largos de la tela, grosor del cuerpo y lugar de cada mechón. */
	prepara() {
		const { m, col } = this, p = m.forma, c = m.crudo, at = (i: number) => (this.ini + i) * 3, d = (a: number, b: number) => Math.hypot(p[at(a)] - p[at(b)], p[at(a) + 1] - p[at(b) + 1], p[at(a) + 2] - p[at(b) + 2]), id = (f: number, k: number) => f * col + (k % (col - 1));
		const C = col - 1, mk = () => new Float32Array(FILAS * C); this.lv = mk(); this.lh = mk(); this.ld = mk(); this.lb = mk(); this.l2 = mk();
		for (let f = 0; f < FILAS; f++) for (let k = 0; k < C; k++) { const q = f * C + k; if (f + 1 < FILAS) { this.lv[q] = d(id(f, k), id(f + 1, k)); this.ld[q] = d(id(f, k), id(f + 1, k + 1)); } this.lh[q] = d(id(f, k), id(f, k + 1)); this.l2[q] = d(id(f, k), id(f, k + 4)); if (f + 2 < FILAS) this.lb[q] = d(id(f, k), id(f + 2, k)); }
		// grosor de cada tramo, en 5 partes, medido en el propio cuerpo
		this.caps = TRAMOS.map(([h, a, b]) => ({ h, a: [...m.piv.subarray(a * 3, a * 3 + 3)], b: [...m.piv.subarray(b * 3, b * 3 + 3)], r: [0, 0, 0, 0, 0] }));
		const li: number[][][] = this.caps.map(() => [[], [], [], [], []]);
		for (let i = 0; i < this.ini; i++) {
			const o = i * 28, t = c[o + 6]; if (t !== 1 && t !== 0) continue; const h = c[o + 16];
			this.caps.forEach((q, z) => { if (q.h !== h) return; const v = [0, 1, 2].map((e) => q.b[e] - q.a[e]), w = [0, 1, 2].map((e) => p[i * 3 + e] - q.a[e]), l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, s = Math.max(0, Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / l)); li[z][Math.min(4, Math.floor(s * 5))].push(Math.hypot(...[0, 1, 2].map((e) => w[e] - v[e] * s))); });
		}
		this.caps.forEach((q, z) => { q.r = li[z].map((x) => { x.sort((a, b) => a - b); return x.length ? x[Math.floor(x.length * 0.82)] : 0; }); for (let k = 1; k < 5; k++) if (!q.r[k]) q.r[k] = q.r[k - 1]; for (let k = 3; k >= 0; k--) if (!q.r[k]) q.r[k] = q.r[k + 1]; });
		// mechones madre: promedio de sus cintas
		this.rep.fill(0); this.pp.fill(0); const n = new Float32Array(GRUPOS * NUDOS);
		for (let i = 0; i < this.np; i += MECHON) {
			const g = c[(this.pi + i) * 28 + 18];
			for (let k = 0; k < NUDOS; k++) { const t = k / (NUDOS - 1), u = Math.pow(t, 1 / 1.3) * (PU - 1), a = Math.min(PU - 2, Math.floor(u)), f = u - a, q = g * NUDOS + k; n[q]++; for (let e = 0; e < 3; e++) { const z = (j: number) => (p[(this.pi + i + j * 2) * 3 + e] + p[(this.pi + i + j * 2 + 1) * 3 + e]) / 2; this.rep[q * 3 + e] += z(a) * (1 - f) + z(a + 1) * f; } const y = (j: number) => { const o = (this.pi + i + j * 2) * 28; return (c[o + 16] === 5 ? c[o + 20] : 0) + (c[o + 17] === 5 ? c[o + 21] : 0); }; this.pp[q] += (y(a) * (1 - f) + y(a + 1) * f) / 255; }
		}
		for (let q = 0; q < n.length; q++) if (n[q]) { for (let e = 0; e < 3; e++) this.rep[q * 3 + e] /= n[q]; this.pp[q] /= n[q]; }
		const oj = m.piv[17] + 0.03;
		for (let g = 0; g < GRUPOS; g++) for (let k = 0; k < NUDOS; k++) { const q = g * NUDOS + k; this.lar[q] = k ? Math.hypot(...[0, 1, 2].map((e) => this.rep[q * 3 + e] - this.rep[(q - 1) * 3 + e])) : 0; const baja = Math.max(0, Math.min(1, (oj - this.rep[q * 3 + 2]) / 0.30)); this.fijo[q] = k === 0 || baja <= 0 ? 1 : 0.26 * (1 - baja) ** 2 + 0.006; this.caps.forEach((x, z) => { this.margen[q * TRAMOS.length + z] = Math.max(0, this.fuera(x, this.rep, q, x.a, x.b)); }); }
		this.radio = new Float32Array(this.n * 2); for (let i = 0; i < this.n; i++) for (let z = 0; z < 2; z++) this.radio[i * 2 + z] = Math.min(0.006, this.fuera(this.caps[z], p, this.ini + i, this.caps[z].a, this.caps[z].b));
		this.nueva = true;
	}
	private fuera(q: Capsula, p: Float32Array, i: number, a: number[], b: number[]) { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], wx = p[i * 3] - a[0], wy = p[i * 3 + 1] - a[1], wz = p[i * 3 + 2] - a[2], s = Math.max(0, Math.min(1, (vx * wx + vy * wy + vz * wz) / (vx * vx + vy * vy + vz * vz))), k = s * 4, j = Math.min(3, Math.floor(k)); return Math.hypot(wx - vx * s, wy - vy * s, wz - vz * s) - (q.r[j] + (q.r[j + 1] - q.r[j]) * (k - j)); }
	private empuja(x: Float32Array, i: number, q: Capsula, a: Float32Array, z: number, margen: number, roce: number, v: Float32Array) {
		const o = z * 6, vx = a[o + 3] - a[o], vy = a[o + 4] - a[o + 1], vz = a[o + 5] - a[o + 2], wx = x[i] - a[o], wy = x[i + 1] - a[o + 1], wz = x[i + 2] - a[o + 2], s = Math.max(0, Math.min(1, (vx * wx + vy * wy + vz * wz) / (vx * vx + vy * vy + vz * vz))), k = s * 4, j = k > 3 ? 3 : k | 0, r = q.r[j] + (q.r[j + 1] - q.r[j]) * (k - j) + margen, dx = wx - vx * s, dy = wy - vy * s, dz = wz - vz * s, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
		if (l < r && l > 1e-5) { const f = (r - l) / l; x[i] += dx * f; x[i + 1] += dy * f; x[i + 2] += dz * f; v[i] += (x[i] - v[i]) * roce; v[i + 1] += (x[i + 1] - v[i + 1]) * roce; v[i + 2] += (x[i + 2] - v[i + 2]) * roce; }
	}
	/** `H`: matrices del cuadro; `viento`: metros por segundo. */
	paso(dt: number, t: number, H: Mat, viento: number) {
		const { m, col } = this, C = col - 1, c = m.crudo, p = m.pos;
		if (this.W.length !== this.caps.length * 6) this.W = new Float32Array(this.caps.length * 6);
		const lleva = (h: number, a: number[], o: number) => { for (let f = 0; f < 3; f++) this.W[o + f] = H[h * 12 + f * 4] * a[0] + H[h * 12 + f * 4 + 1] * a[1] + H[h * 12 + f * 4 + 2] * a[2] + H[h * 12 + f * 4 + 3]; };
		this.caps.forEach((q, z) => { lleva(q.h, q.a, z * 6); lleva(q.h, q.b, z * 6 + 3); });
		// adónde iría cada punto si fuera rígido
		for (let i = 0; i < this.n; i++) { const o = (this.ini + i) * 28, s = (this.ini + i) * 3; for (let f = 0; f < 3; f++) { let r = 0; for (let k = 0; k < 4; k++) { const w = c[o + 20 + k]; if (w) { const b = c[o + 16 + k] * 12 + f * 4; r += (w / 255) * (H[b] * p[s] + H[b + 1] * p[s + 1] + H[b + 2] * p[s + 2] + H[b + 3]); } } this.meta[i * 3 + f] = r; } }
		for (let q = 0; q < this.pp.length; q++) for (let f = 0; f < 3; f++) { const r = this.rep, z = (h: number) => H[h * 12 + f * 4] * r[q * 3] + H[h * 12 + f * 4 + 1] * r[q * 3 + 1] + H[h * 12 + f * 4 + 2] * r[q * 3 + 2] + H[h * 12 + f * 4 + 3]; this.pm[q * 3 + f] = z(5) * this.pp[q] + z(3) * (1 - this.pp[q]); }
		if (this.nueva) { this.fx.set(this.meta); this.fv.set(this.meta); this.px.set(this.pm); this.pv.set(this.pm); this.nueva = false; }
		const N = 2, h = Math.min(dt, 1 / 30) / N, ra = 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1), vx = viento * (0.55 + 0.75 * ra), vy = viento * 0.35 * Math.sin(t * 0.6);
		for (let s = 0; s < N; s++) {
			// ── falda ──
			const x = this.fx, v = this.fv, fre = Math.exp(-1.6 * h);
			for (let f = 0; f < FILAS; f++) { const a = f / (FILAS - 1), k = f < 2 ? 1 : 1 - Math.exp(-(0.9 + 46 * (1 - a) ** 2.4) * h * 1.6); for (let j = 0; j < C; j++) { const i = (f * col + j) * 3; for (let e = 0; e < 3; e++) { const y = x[i + e]; let q = y + (y - v[i + e]) * fre + (e === 2 ? -9.8 * h * h * a * 0.55 : ((e ? vy : vx) + 0.5 * viento * Math.sin(t * 5 + j * 0.35 + f * 0.5)) * h * h * 13 * a); q += (this.meta[i + e] - q) * k; v[i + e] = y; x[i + e] = q; } } }
			const lig = (a: number, b: number, l: number, r: number, wa: number, wb: number) => { a *= 3; b *= 3; const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = ((d - l) / d) * r / (wa + wb || 1); x[a] += dx * f * wa; x[a + 1] += dy * f * wa; x[a + 2] += dz * f * wa; x[b] -= dx * f * wb; x[b + 1] -= dy * f * wb; x[b + 2] -= dz * f * wb; };
			for (let it = 0; it < 3; it++) {
				for (let f = 1; f < FILAS; f++) for (let j = 0; j < C; j++) { const q = f * C + j, i = f * col + j, w = f < 2 ? 0 : 1, wb = 1; if (f + 1 < FILAS) { lig(i, i + col, this.lv[q], 1, w, wb); lig(i, (f + 1) * col + ((j + 1) % C), this.ld[q], 0.35, w, wb); if (f + 2 < FILAS) lig(i, i + 2 * col, this.lb[q], 0.25, w, wb); } if (w) { lig(i, f * col + ((j + 1) % C), this.lh[q], 0.9, 1, 1); lig(i, f * col + ((j + 4) % C), this.l2[q], 0.45, 1, 1); } }
				for (let f = 2; f < FILAS; f++) for (let j = 0; j < C; j++) { const i = f * col + j; for (let z = 0; z < 2; z++) this.empuja(x, i * 3, this.caps[z], this.W, z, this.radio[i * 2 + z], 0.12, v); }
			}
			// ── pelo ──
			const y = this.px, u = this.pv, fr = Math.exp(-2.4 * h);
			for (let g = 0; g < GRUPOS; g++) for (let k = 0; k < NUDOS; k++) { const q = g * NUDOS + k, i = q * 3, fi = this.fijo[q], j = fi >= 1 ? 1 : 1 - Math.pow(1 - fi, h * 120); for (let e = 0; e < 3; e++) { const a = y[i + e]; let b = a + (a - u[i + e]) * fr + (e === 2 ? -9.8 * h * h * 0.12 : ((e ? vy : vx) + 0.6 * viento * Math.sin(t * 3.7 + g * 1.7 + k * 0.6)) * h * h * (9 + 16 * k / NUDOS)); b += (this.pm[i + e] - b) * j; u[i + e] = a; y[i + e] = b; } }
			for (let it = 0; it < 3; it++) for (let g = 0; g < GRUPOS; g++) for (let k = 1; k < NUDOS; k++) {
				const q = g * NUDOS + k, i = q * 3, o = i - 3; if (this.fijo[q] >= 1) continue;
				const dx = y[i] - y[o], dy = y[i + 1] - y[o + 1], dz = y[i + 2] - y[o + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - this.lar[q]) / d, w = this.fijo[q - 1] >= 1 ? 0 : 0.35; y[i] -= dx * f * (1 - w); y[i + 1] -= dy * f * (1 - w); y[i + 2] -= dz * f * (1 - w); y[o] += dx * f * w; y[o + 1] += dy * f * w; y[o + 2] += dz * f * w;
				for (let z = 2; z < this.caps.length; z++) this.empuja(y, i, this.caps[z], this.W, z, Math.min(0.012, this.margen[q * TRAMOS.length + z]), 0.10, u);
			}
		}
		for (let q = 0; q < this.pp.length; q++) for (let e = 0; e < 3; e++) this.corre[q * 4 + e] = this.px[q * 3 + e] - this.pm[q * 3 + e];
		// ── normales de la falda y costura ──
		const x = this.fx, a = this.aire; a.fill(0); for (let f = 0; f < FILAS; f++) for (let e = 0; e < 3; e++) x[(f * col + C) * 3 + e] = x[f * col * 3 + e];
		for (let f = 0; f + 1 < FILAS; f++) for (let j = 0; j < C; j++) { const i = (f * col + j) * 3, r = i + 3, b = i + col * 3, d = b + 3, ux = x[d] - x[i], uy = x[d + 1] - x[i + 1], uz = x[d + 2] - x[i + 2], wx = x[r] - x[b], wy = x[r + 1] - x[b + 1], wz = x[r + 2] - x[b + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [i, r, b, d]) { a[q] += nx; a[q + 1] += ny; a[q + 2] += nz; } }
		const cx = H[3] + H[0] * m.piv[0] + H[1] * m.piv[1] + H[2] * m.piv[2], cy = H[7] + H[4] * m.piv[0] + H[5] * m.piv[1] + H[6] * m.piv[2];
		for (let f = 0; f < FILAS; f++) { const A = f * col * 3, B = A + C * 3; for (let e = 0; e < 3; e++) { const s = a[A + e] + a[B + e]; a[A + e] = s; a[B + e] = s; } }
		for (let i = 0; i < this.n; i++) { const q = i * 3; let l = Math.hypot(a[q], a[q + 1], a[q + 2]) || 1; const rx = x[q] - cx, ry = x[q + 1] - cy, rl = Math.hypot(rx, ry) || 1; if (a[q] * rx + a[q + 1] * ry < 0) l = -l; const nx = (a[q] / l) * 0.72 + (rx / rl) * 0.28, ny = (a[q + 1] / l) * 0.72 + (ry / rl) * 0.28, nz = (a[q + 2] / l) * 0.72 + 0.05, k = 127 / Math.hypot(nx, ny, nz); this.normal[i * 4] = nx * k; this.normal[i * 4 + 1] = ny * k; this.normal[i * 4 + 2] = nz * k; this.normal[i * 4 + 3] = m.normal[(this.ini + i) * 4 + 3]; }
	}
	get falda() { return this.fx; }
}
