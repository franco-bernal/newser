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
/** Barras que una foto de frente puede decir, y cuánto puede moverse cada una desde la partida (1 = 100). El resto no se toca. */
const LIBRES: Record<string, number> = { cara_ancho: 1.8, cara_largo: 1.8, mandibula: 1.6, menton_ancho: 1.3, menton_largo: 1.2, pomulo_ancho: 0.8, mejilla_lado: 0.8, sienes: 0.8, frente_alto: 0.8, ojo_tamano: 1.1, ojo_largo: 0.9, ojo_apertura: 0.8, ojo_inclinacion: 1.4, ojo_separacion: 1.5, ojo_altura: 1.0, ceja_altura: 1.6, ceja_inclinacion: 1.4, ceja_arco: 1.2, ceja_separacion: 1.2, ceja_largo: 1.0, nariz_ancho: 1.6, nariz_puente_ancho: 0.6, nariz_largo: 1.4, nariz_altura: 0.8, boca_ancho: 1.7, boca_altura: 1.2, labio_sup: 1.4, labio_inf: 1.4, comisuras: 0.9, cupido: 0.7, cupido_ancho: 0.7 };
/** Las que solo se ven de perfil. */
const HONDO: Record<string, number> = { nariz_saliente: 1.8, nariz_puente: 1.4, nariz_punta: 1.4, giba_alta: 1.0, giba_baja: 1.0, menton_adelante: 1.8, frente: 1.2, frente_plana: 1.0, ceja_hueso: 1.0, boca_adelante: 1.4, menton_surco: 0.8, papada: 1.0, saliente: 1.0, entrecejo: 0.7 };
const desplaza = (b: Barra, i: number): [number, number, number] => {
	const t = b.tramos; let q = 0;
	for (let k = 0; k < t.length; k += 2) { if (i < t[k]) break; if (i < t[k] + t[k + 1]) { const o = (q + i - t[k]) * 3; return [b.datos[o] * b.escala, b.datos[o + 1] * b.escala, b.datos[o + 2] * b.escala]; } q += t[k + 1]; }
	return [0, 0, 0];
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

/** Pone derechos los puntos de frente, en distancias entre ojos, y promedia los dos lados: así un giro leve de la cabeza no deforma. */
export function endereza(q: Marcas): Marcas {
	const a = q.pupilaR, b = q.pupilaL, d = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / d, s = (b[1] - a[1]) / d, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, r: Marcas = {}, t: Marcas = {};
	for (const [n, p] of Object.entries(q)) { const x = (p[0] - cx) / d, y = (p[1] - cy) / d; r[n] = [x * c + y * s, y * c - x * s]; }
	// el eje de la cara: de los ojos al mentón
	const eje = r.menton[0] / r.menton[1]; for (const n in r) r[n] = [r[n][0] - r[n][1] * eje, r[n][1]];
	for (const [n, p] of Object.entries(r)) { const l = n.slice(-1), o = l === "L" ? r[`${n.slice(0, -1)}R`] : l === "R" ? r[`${n.slice(0, -1)}L`] : null; t[n] = o ? [(p[0] - o[0]) / 2, (p[1] + o[1]) / 2] : [0, p[1]]; }
	return t;
}
/** Cuántos triángulos de la cara quedarían dados vuelta con estos valores. */
function dobles(m: Modelo, v: Record<string, number>, ref: Float32Array): number {
	const p = m.base.slice(), n = m.cabeza; for (const [k, x] of Object.entries(v)) { const b = m.barras.get(k); if (!b || !x) continue; const e = b.escala * x; let q = 0; for (let i = 0; i < b.tramos.length; i += 2) { let o = b.tramos[i] * 3; const f = o + b.tramos[i + 1] * 3; while (o < f) p[o++] += b.datos[q++] * e; } }
	let mal = 0; const X = m.indices; for (let t = 0; t < n; t += 3) { const a = X[t] * 3, b = X[t + 1] * 3, c = X[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], q = X[t] * 3; if ((uy * vz - uz * vy) * ref[q] + (uz * vx - ux * vz) * ref[q + 1] + (ux * vy - uy * vx) * ref[q + 2] < 0) mal++; }
	return mal;
}
/** `parte`: la cara de la que se sale (1 = 100). `media`: la cara humana promedio, con los mismos 43 puntos.
 *  No se persiguen los puntos: se mira en qué se distingue esta cara del promedio y esa diferencia se le da a la nuestra. */
export function calza(m: Modelo, idx: Record<string, number>, tomas: Toma[], parte: Record<string, number>, piso: Record<string, number>, techo: Record<string, number>, media: Marcas): { valores: Record<string, number>; error: number } {
	const fr = tomas.find((t) => !t.perfil)!, pe = tomas.find((t) => t.perfil), rango: Record<string, number> = pe ? { ...LIBRES, ...HONDO } : LIBRES, nom = Object.keys(rango).filter((k) => m.barras.has(k)), n = nom.length, N = n + 1;
	const x0 = nom.map((k) => parte[k] ?? 0), Q = endereza(fr.marcas), R = endereza(media), P = (k: string) => lugar(m, idx[k], {}), pl = P("pupilaL"), pr = P("pupilaR"), mm = (pl[0] - pr[0]) * 1000, oz = (pl[2] + pr[2]) / 2;
	type Fila = { w: number; r: number; j: Float64Array }; const filas: Fila[] = [];
	for (const k of FRENTE) {
		if (!Q[k] || k.startsWith("pupila")) continue; const b = P(k), contorno = /^b\d/.test(k), d = nom.map((e) => desplaza(m.barras.get(e)!, idx[k])), dif: P2 = [Q[k][0] - R[k][0], Q[k][1] - R[k][1]];
		// contorno: solo cuánto se abre; mentón, pelo y línea media: solo la altura
		for (const e of contorno ? [0] : /[LR]$/.test(k) ? [0, 1] : [1]) { const base = e ? -(b[2] - oz) * 1000 : b[0] * 1000, meta = base + dif[e] * mm, j = new Float64Array(N); for (let i = 0; i < n; i++) j[i] = (e ? -d[i][2] : d[i][0]) * 1000; j[n] = -meta; filas.push({ w: peso(k), r: meta - base, j }); }
	}
	// los ojos definen la escala: si las barras los separan o los suben, también cuenta
	for (const k of ["pupilaL", "pupilaR"]) { const d = nom.map((e) => desplaza(m.barras.get(e)!, idx[k])), b = P(k), jx = new Float64Array(N), jz = new Float64Array(N); for (let i = 0; i < n; i++) { jx[i] = d[i][0] * 1000; jz[i] = -d[i][2] * 1000; } jx[n] = -b[0] * 1000; filas.push({ w: 2, r: 0, j: jx }, { w: 2, r: 0, j: jz }); }
	const x = new Float64Array(N); x0.forEach((v, i) => { x[i] = v; }); let error = 0;
	for (let v = 0; v < (pe ? 8 : 4); v++) {
		const todas = filas.slice();
		if (pe) {
			// perfil: se alinea con la forma actual (giro, tamaño y lugar) y manda solo la profundidad
			const vals = Object.fromEntries(nom.map((k, i) => [k, x[i]])), q = pe.marcas, izq = q.punta[0] < q.oido[0] ? 1 : -1, A: P2[] = [], B: P2[] = []; for (const k of PERFIL) { const p = lugar(m, idx[k], vals); A.push([q[k][0] * izq, q[k][1]]); B.push([p[1] * 1000, -p[2] * 1000]); }
			const c = (l: P2[]): P2 => [l.reduce((s, y) => s + y[0], 0) / l.length, l.reduce((s, y) => s + y[1], 0) / l.length], ca = c(A), cb = c(B); let p1 = 0, p2 = 0, p3 = 0; A.forEach((u, i) => { const ux = u[0] - ca[0], uy = u[1] - ca[1], vx = B[i][0] - cb[0], vy = B[i][1] - cb[1]; p1 += ux * vx + uy * vy; p2 += ux * vy - uy * vx; p3 += ux * ux + uy * uy; }); const g = p1 / p3, h = p2 / p3;
			PERFIL.forEach((k, i) => { if (k === "oido" || k === "gon" || k === "garganta") return; const ux = A[i][0] - ca[0], uy = A[i][1] - ca[1], Y = cb[0] + g * ux - h * uy, d = nom.map((e) => desplaza(m.barras.get(e)!, idx[k])), j = new Float64Array(N); let r = Y - B[i][0]; for (let e = 0; e < n; e++) { j[e] = d[e][1] * 1000; r += j[e] * x[e]; } todas.push({ w: 1.1 * (PESO[k] ?? 1), r, j }); });
		}
		// mínimos cuadrados con freno hacia la partida y topes por barra
		const libre = new Array(N).fill(true); for (let z = 0; z < 6; z++) {
			const A = new Float64Array(N * N), b = new Float64Array(N); for (const f of todas) { let r = f.r; for (let i = 0; i < N; i++) if (!libre[i]) r -= f.j[i] * x[i]; for (let i = 0; i < N; i++) { if (!libre[i] || !f.j[i]) continue; b[i] += f.w * f.j[i] * r; for (let k = 0; k <= i; k++) if (libre[k]) A[i * N + k] += f.w * f.j[i] * f.j[k]; } }
			for (let i = 0; i < N; i++) { for (let k = 0; k < i; k++) A[k * N + i] = A[i * N + k]; if (!libre[i]) { A[i * N + i] = 1; b[i] = x[i]; continue; } const l = i === n ? 9000 : 6 / rango[nom[i]] ** 2; A[i * N + i] += l; if (i < n) b[i] += l * x0[i]; }
			const s = resuelve(A, b, N); let cambio = false; for (let i = 0; i < N; i++) { if (!libre[i]) continue; if (i === n) { x[i] = s[i]; continue; } const lo = Math.max(piso[nom[i]] / 100, x0[i] - rango[nom[i]]), hi = Math.min(techo[nom[i]] / 100, x0[i] + rango[nom[i]]); if (s[i] < lo || s[i] > hi) { x[i] = Math.max(lo, Math.min(hi, s[i])); libre[i] = false; cambio = true; } else x[i] = s[i]; }
			if (!cambio) break;
		}
		error = Math.sqrt(todas.reduce((s, f) => s + (f.r - f.j.reduce((a, j, i) => a + j * x[i], 0)) ** 2, 0) / todas.length); if (!pe) break;
	}
	// seguro: si la piel se dobla más que en la partida, se vuelve atrás hasta que no
	const vals = (k: number) => ({ ...parte, ...Object.fromEntries(nom.map((e, i) => [e, x0[i] + (x[i] - x0[i]) * k])) }), tope = dobles(m, parte, m.normalBase) + 25; let k = 1; while (k > 0.3 && dobles(m, vals(k), m.normalBase) > tope) k -= 0.1;
	return { valores: Object.fromEntries(nom.map((e, i) => [e, x0[i] + (x[i] - x0[i]) * k])), error };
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
