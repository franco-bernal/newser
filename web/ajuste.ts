/** De una foto a las barras: puntos marcados → cámara → la combinación de barras que mejor calza. Todo ocurre en el teléfono. */
import type { Barra, Modelo } from "./modelo";
export type P2 = [number, number];
export type Marcas = Record<string, P2>;
export type Toma = { marcas: Marcas; perfil: boolean };
/** Puntos de cada foto, cuánto pesan y qué líneas los unen. */
export const FRENTE = ["pelo", "c1L", "c2L", "c3L", "c1R", "c2R", "c3R", "oiL", "oeL", "osL", "obL", "oiR", "oeR", "osR", "obR", "pupilaL", "pupilaR", "puenteL", "puenteR", "punta", "alaL", "alaR", "base", "ls", "cupL", "cupR", "boca", "comL", "comR", "li", "menton", "b1L", "b2L", "b3L", "b4L", "b5L", "b6L", "b1R", "b2R", "b3R", "b4R", "b5R", "b6R"];
export const PERFIL = ["frente", "glabela", "nasion", "puentem", "punta", "base", "ls", "boca", "li", "surco", "mentonf", "bajo", "garganta", "oeL", "gon", "oido"];
export const TRAZOS: [boolean, string[]][] = [[false, ["b1L", "b2L", "b3L", "b4L", "b5L", "b6L", "menton", "b6R", "b5R", "b4R", "b3R", "b2R", "b1R"]], [false, ["c1L", "c2L", "c3L"]], [false, ["c1R", "c2R", "c3R"]], [false, ["oiL", "osL", "oeL", "obL", "oiL"]], [false, ["oiR", "osR", "oeR", "obR", "oiR"]], [false, ["puenteL", "alaL", "base", "alaR", "puenteR"]], [false, ["comR", "cupR", "ls", "cupL", "comL", "li", "comR"]], [false, ["comR", "boca", "comL"]], [true, ["frente", "glabela", "nasion", "puentem", "punta", "base", "ls", "boca", "li", "surco", "mentonf", "bajo", "garganta"]], [true, ["bajo", "gon", "oido"]]];
const PESO: Record<string, number> = { pelo: 0.15, punta: 1, menton: 1.2, frente: 0.5, garganta: 0.3, gon: 0.5, oido: 0.5, bajo: 0.7 };
const peso = (n: string) => PESO[n] ?? (/^(o|pup)/.test(n) ? 1.7 : /^(ala|com|ls|li|cup|boca|base)/.test(n) ? 1.4 : /^b\d/.test(n) ? 0.8 : 1);
/** Lo que una foto no dice, o lo que no es de la cara. */
const FUERA = /^(a_|g_|cabeza|craneo|oreja|madurez|hoyuelos|surco_nasal|menton_partido|doble_parpado|pliegue|ojera|epicanto|parpado|cuello|hombros|torso|busto|cintura|cadera|gluteos|brazos|manos|piernas|muslos|pantorrillas|pies|ceja_grosor|comisura_fondo|fosa_tamano)/;
const D = 0.9; // la cámara, a unos 90 cm

const desplaza = (b: Barra, i: number): [number, number, number] => {
	const t = b.tramos; let q = 0;
	for (let k = 0; k < t.length; k += 2) { if (i < t[k]) break; if (i < t[k] + t[k + 1]) { const o = (q + i - t[k]) * 3; return [b.datos[o] * b.escala, b.datos[o + 1] * b.escala, b.datos[o + 2] * b.escala]; } q += t[k + 1]; }
	return [0, 0, 0];
};
type Cam = number[]; // giro, cabeceo, ladeo, ln escala, tx, ty
const mira = (p: number[], c: Cam, lado: number): P2 => {
	const g = c[0] + lado * (Math.PI / 2), cg = Math.cos(g), sg = Math.sin(g), x = p[0] * cg - p[1] * sg, y0 = p[0] * sg + p[1] * cg, cp = Math.cos(c[1]), sp = Math.sin(c[1]), y = y0 * cp - p[2] * sp, z = y0 * sp + p[2] * cp, f = Math.exp(c[3]) / (1 + y / D), cr = Math.cos(c[2]), sr = Math.sin(c[2]), u = x * f, v = z * f;
	return [c[4] + u * cr + v * sr, c[5] - (v * cr - u * sr)];
};
/** Resuelve A·x = b (A simétrica y positiva). */
function resuelve(A: Float64Array, b: Float64Array, n: number): Float64Array {
	const L = A.slice(), x = b.slice();
	for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = L[i * n + j]; for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k]; L[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * n + j]; }
	for (let i = 0; i < n; i++) { let s = x[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * x[k]; x[i] = s / L[i * n + i]; }
	for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
	return x;
}
export const lugar = (m: Modelo, i: number, v: Record<string, number>): number[] => { const p = [m.base[i * 3], m.base[i * 3 + 1], m.base[i * 3 + 2]]; for (const [n, k] of Object.entries(v)) { const b = m.barras.get(n); if (b && k) { const d = desplaza(b, i); p[0] += d[0] * k; p[1] += d[1] * k; p[2] += d[2] * k; } } return p; };

/** `parte`: valores de los que se sale (de -1 a 1 = -100 a 100). Devuelve los nuevos y el error medio en milímetros. */
export function calza(m: Modelo, idx: Record<string, number>, tomas: Toma[], parte: Record<string, number>, piso: Record<string, number>, techo: Record<string, number>): { valores: Record<string, number>; error: number; camaras: Cam[] } {
	const nom = [...m.barras.keys()].filter((n) => !FUERA.test(n)), n = nom.length, x0 = nom.map((k) => parte[k] ?? 0), x = x0.slice(), fijo: Record<string, number> = {};
	for (const [k, v] of Object.entries(parte)) if (!nom.includes(k)) fijo[k] = v;
	const centro = [0, -0.05, lugar(m, idx.nasion, fijo)[2] - 0.02];
	const obs = tomas.map((t) => { const lado = t.perfil ? (t.marcas.punta[0] < t.marcas.oido[0] ? -1 : 1) : 0; return { lado, p: Object.entries(t.marcas).filter(([k]) => k in idx).map(([k, q]) => { const s = t.perfil && lado > 0 ? -1 : 1, b = lugar(m, idx[k], fijo); return { q, w: peso(k), b: [(b[0] - centro[0]) * s, b[1] - centro[1], b[2] - centro[2]], j: nom.map((e) => { const d = desplaza(m.barras.get(e)!, idx[k]); return [d[0] * s, d[1], d[2]]; }) }; }) }; });
	const en = (o: (typeof obs)[0]["p"][0], v: number[]) => { const r = o.b.slice(); for (let k = 0; k < n; k++) if (v[k]) { r[0] += o.j[k][0] * v[k]; r[1] += o.j[k][1] * v[k]; r[2] += o.j[k][2] * v[k]; } return r; };
	const cams: Cam[] = obs.map((o) => { const P = o.p.map((q) => mira(en(q, x), [0, 0, 0, 0, 0, 0], o.lado)), mx = (a: number[]) => a.reduce((s, y) => s + y, 0) / a.length, ax = mx(P.map((q) => q[0])), ay = mx(P.map((q) => q[1])), bx = mx(o.p.map((q) => q.q[0])), by = mx(o.p.map((q) => q.q[1])), s = Math.sqrt(o.p.reduce((a, q) => a + (q.q[0] - bx) ** 2 + (q.q[1] - by) ** 2, 0) / P.reduce((a, q) => a + (q[0] - ax) ** 2 + (q[1] - ay) ** 2, 0)); return [0, 0, 0, Math.log(s), bx - ax * s, by - ay * s]; });
	const ajustaCam = (o: (typeof obs)[0], c: Cam) => {
		for (let it = 0; it < 6; it++) {
			const A = new Float64Array(36), b = new Float64Array(6), s = Math.exp(c[3]) / 1000, h = [1e-4, 1e-4, 1e-4, 1e-4, 0.1, 0.1];
			for (const q of o.p) { const X = en(q, x), u = mira(X, c, o.lado), J = h.map((e, k) => { const d = c.slice(); d[k] += e; const y = mira(X, d, o.lado); return [(y[0] - u[0]) / e / s, (y[1] - u[1]) / e / s]; }); for (let e = 0; e < 2; e++) { const r = (q.q[e] - u[e]) / s; for (let i = 0; i < 6; i++) { b[i] += q.w * J[i][e] * r; for (let k = 0; k < 6; k++) A[i * 6 + k] += q.w * J[i][e] * J[k][e]; } } }
			// casi de frente (o casi de perfil): girar mucho cuesta
			for (const [i, w] of [[0, 900], [1, 900]]) { A[i * 7] += w; b[i] -= w * c[i]; } for (let i = 0; i < 6; i++) A[i * 7] *= 1.0001;
			const d = resuelve(A, b, 6); for (let i = 0; i < 6; i++) c[i] += d[i]; c[0] = Math.max(-0.5, Math.min(0.5, c[0])); c[1] = Math.max(-0.45, Math.min(0.45, c[1]));
		}
	};
	const LAM = 0.9; let error = 0;
	for (let v = 0; v < 12; v++) {
		obs.forEach((o, i) => ajustaCam(o, cams[i]));
		const A = new Float64Array(n * n), b = new Float64Array(n); error = 0; let nn = 0;
		obs.forEach((o, i) => { const c = cams[i], s = Math.exp(c[3]) / 1000; for (const q of o.p) { const X = en(q, x), u = mira(X, c, o.lado), G = [0, 1, 2].map((e) => { const Y = X.slice(); Y[e] += 1e-4; const y = mira(Y, c, o.lado); return [(y[0] - u[0]) / 1e-4 / s, (y[1] - u[1]) / 1e-4 / s]; }); for (let e = 0; e < 2; e++) { const r = (q.q[e] - u[e]) / s, J = q.j.map((d) => d[0] * G[0][e] + d[1] * G[1][e] + d[2] * G[2][e]); error += r * r; nn++; for (let a = 0; a < n; a++) { if (!J[a]) continue; b[a] += q.w * J[a] * r; for (let k = 0; k <= a; k++) A[a * n + k] += q.w * J[a] * J[k]; } } } });
		error = Math.sqrt(error / nn);
		for (let a = 0; a < n; a++) { for (let k = 0; k < a; k++) A[k * n + a] = A[a * n + k]; const l = LAM * (/^(cara_|mandibula|ojo_(sep|alt|tam|largo|incl)|nariz_(largo|ancho|altura)|boca_(ancho|altura)|ceja_(altura|incl))/.test(nom[a]) ? 0.25 : /^(menton_(punta|tamano|surco|largo)|mand_|mejilla_|hund|labio_(sup|inf)_|cupido|filtrum|giba|punta_|fosa|tabique|comisura|mordida|boca_menton|rasgos|inclina|saliente)/.test(nom[a]) ? 3.5 : 1); A[a * n + a] += l; b[a] -= l * (x[a] - x0[a]); }
		const d = resuelve(A, b, n); let mov = 0; for (let a = 0; a < n; a++) { const y = Math.max(Math.max(-3.5, piso[nom[a]] / 100), Math.min(Math.min(3.5, techo[nom[a]] / 100), x[a] + d[a] * 0.9)); mov = Math.max(mov, Math.abs(y - x[a])); x[a] = y; }
		if (mov < 0.004) break;
	}
	return { valores: Object.fromEntries(nom.map((k, i) => [k, x[i]])), error, camaras: cams };
}

/** Reparte todos los puntos a partir de cuatro toques. */
export function reparte(m: Modelo, idx: Record<string, number>, v: Record<string, number>, perfil: boolean, toques: P2[]): Marcas {
	const r: Marcas = {};
	if (!perfil) {
		// toques: ojo de la izquierda de la foto (su derecho), el otro ojo, centro de la boca, mentón
		const [a, b, c, d] = toques, P = (n: string) => lugar(m, idx[n], v), pr = P("pupilaR"), pl = P("pupilaL"), pz = (pr[2] + pl[2]) / 2, bo = P("boca")[2], me = P("menton")[2], ex = [b[0] - a[0], b[1] - a[1]], s = Math.hypot(ex[0], ex[1]) / (pl[0] - pr[0]), ux = [ex[0] / Math.hypot(...ex), ex[1] / Math.hypot(...ex)], uy = [-ux[1], ux[0]], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, baja = (q: P2) => (q[0] - cx) * uy[0] + (q[1] - cy) * uy[1], lado = (q: P2) => (q[0] - cx) * ux[0] + (q[1] - cy) * ux[1], hb = baja(c), hm = baja(d);
		for (const n of FRENTE) { const p = P(n), z = pz - p[2], h = z < 0 ? z * (hb / (pz - bo)) : z < pz - bo ? (z / (pz - bo)) * hb : hb + ((z - (pz - bo)) / (bo - me)) * (hm - hb), k = Math.max(0, Math.min(1, h / hm)), w = p[0] * s + (k * (lado(d) * k + lado(c) * (1 - k))); r[n] = [cx + ux[0] * w + uy[0] * h, cy + ux[1] * w + uy[1] * h]; }
		return r;
	}
	// perfil: rabillo del ojo, punta de la nariz, mentón, oído → transformación afín
	const T = ["oeL", "punta", "mentonf", "oido"].map((n) => { const p = lugar(m, idx[n], v); return [p[1], p[2], 1]; }), A = new Float64Array(9), B = [new Float64Array(3), new Float64Array(3)];
	T.forEach((t, i) => { for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) A[a * 3 + c] += t[a] * t[c]; for (let e = 0; e < 2; e++) B[e][a] += t[a] * toques[i][e]; } });
	for (let i = 0; i < 3; i++) A[i * 4] += 1e-9; const X = resuelve(A, B[0], 3), Y = resuelve(A, B[1], 3);
	for (const n of PERFIL) { const p = lugar(m, idx[n], v); r[n] = [X[0] * p[1] + X[1] * p[2] + X[2], Y[0] * p[1] + Y[1] * p[2] + Y[2]]; }
	["oeL", "punta", "mentonf", "oido"].forEach((n, i) => { r[n] = toques[i]; }); return r;
}

/** Colores de la foto de frente, tomados con medianas para que un brillo o un lunar no manden. */
export function colores(foto: HTMLCanvasElement, q: Marcas): Record<string, string> {
	const g = foto.getContext("2d", { willReadFrequently: true })!, W = foto.width, H = foto.height, img = g.getImageData(0, 0, W, H).data, L = Math.hypot(q.pupilaL[0] - q.pupilaR[0], q.pupilaL[1] - q.pupilaR[1]);
	type C = [number, number, number]; const luz = (c: C) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], pix = (x: number, y: number): C | null => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4; return [img[i], img[i + 1], img[i + 2]]; };
	const zona = (x: number, y: number, r: number, r0 = 0, filtro?: (dx: number, dy: number) => boolean): C[] => { const o: C[] = [], p = Math.max(1, r / 12); for (let dy = -r; dy <= r; dy += p) for (let dx = -r; dx <= r; dx += p) { const d = Math.hypot(dx, dy); if (d > r || d < r0 || (filtro && !filtro(dx, dy))) continue; const c = pix(x + dx, y + dy); if (c) o.push(c); } return o; };
	const medio = (l: C[], a = 0, b = 1): C => { const s = l.slice().sort((x, y) => luz(x) - luz(y)).slice(Math.floor(l.length * a), Math.max(1, Math.ceil(l.length * b))); if (!s.length) return [128, 128, 128]; return [0, 1, 2].map((e) => { const v = s.map((c) => c[e]).sort((x, y) => x - y); return v[v.length >> 1]; }) as C; };
	const mz = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], hex = (c: C) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`, dif = (a: C, b: C) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
	const ceja: P2 = mz(q.c1L, q.c1R, 0.5), piel = [mz(q.obL, q.comL, 0.55), mz(q.obR, q.comR, 0.55), mz(ceja, q.pelo, 0.45), mz(q.li, q.menton, 0.6)].map((p) => medio(zona(p[0], p[1], L * 0.09), 0.2, 0.9)).sort((a, b) => luz(b) - luz(a)), pi = [0, 1, 2].map((e) => (piel[0][e] + piel[1][e] + piel[2][e]) / 3) as C;
	const la = [...zona(...mz(q.boca, q.li, 0.55), L * 0.07), ...zona(...mz(mz(q.boca, q.li, 0.5), mz(q.comL, q.boca, 0.45), 0.4), L * 0.04), ...zona(...mz(mz(q.boca, q.li, 0.5), mz(q.comR, q.boca, 0.45), 0.4), L * 0.04)];
	const ir = ["L", "R"].flatMap((s) => zona(...q[`pupila${s}`], L * 0.078, L * 0.042, (_, dy) => dy > -L * 0.035)), ce = ["L", "R"].flatMap((s) => [...zona(...q[`c2${s}`], L * 0.045), ...zona(...mz(q[`c1${s}`], q[`c2${s}`], 0.5), L * 0.04)]);
	const ar: P2 = [ceja[0] - q.menton[0], ceja[1] - q.menton[1]], al = Math.hypot(...ar), up: P2 = [ar[0] / al, ar[1] / al], cand: P2[] = [[0, 0.10], [0, 0.20], [0.25, 0.14], [-0.25, 0.14]].map(([x, y]): P2 => [q.pelo[0] + up[0] * L * y - up[1] * L * x, q.pelo[1] + up[1] * L * y + up[0] * L * x]); for (const [n, s] of [["b1L", -1], ["b1R", 1], ["b2L", -1], ["b2R", 1]] as const) for (const [f, a] of [[0.14, 0.10], [0.22, 0.25]]) cand.push([q[n][0] + up[1] * L * f * s + up[0] * L * a, q[n][1] - up[0] * L * f * s + up[1] * L * a]);
	// el pelo es el color que más se repite alrededor de la cara y no es piel; el fondo queda en minoría
	const pel = cand.map((p) => medio(zona(p[0], p[1], L * 0.06), 0.15, 0.85)).filter((c) => dif(c, pi) > 40), votos = pel.map((c) => pel.filter((o) => dif(o, c) < 55).length), gana = votos.indexOf(Math.max(...votos)), pe = pel.filter((o) => dif(o, pel[gana]) < 55).sort((a, b) => luz(a) - luz(b));
	const baja = (c: C, f: number) => c.map((v) => v * f) as C; const r: Record<string, string> = { piel: hex(baja(pi, 0.86)), labio: hex(baja(medio(la, 0.2, 0.8), 0.76)), ojo: hex(baja(medio(ir, 0.25, 0.8), 0.92)), ceja: hex(baja(medio(ce, 0.05, 0.45), 0.66)) }; if (pe.length) r.pelo = hex(baja(pe[pe.length >> 1], 1.05)); return r;
}
