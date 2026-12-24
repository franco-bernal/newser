/** Reconocedor de rostro propio: encuentra la cara y pone 43 puntos. Cinco pasos de regresión sobre los bordes alrededor de cada punto.
 *  Se entrena con reconocedor/ (Rust). Corre entero en el teléfono; el archivo se baja solo al usar la pestaña Foto. */
import { FRENTE, type Marcas } from "./ajuste";
import { NOMBRE } from "./malla";
const L = 43, G = 12, D = 90, NF = L * D, LO = NOMBRE.length, NP = LO * 2, W = 256, H = 320, OJOS = 56;
type Paso = { r: number; k: number; dir: Int16Array; esc: Float32Array; sesgo: Float32Array; w: Int8Array };
type Red = { media: Float32Array; pasos: Paso[] };
type Img = { d: Uint8ClampedArray; w: number; h: number };
let red: Promise<Red> | null = null;
export const traeRostro = (url: string): Promise<Red> => (red ??= (async () => {
	const r = await fetch(url); if (!r.ok || !r.body) throw Error(`${url} ${r.status}`);
	const b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), v0 = new DataView(b), K = v0.getUint32(8, true), pasos: Paso[] = []; if (v0.getUint32(0, false) !== 0x524f5332 || v0.getUint32(4, true) !== LO) throw Error("reconocedor desconocido"); let o = 12; const media = new Float32Array(b.slice(o, o + NP * 4)); o += NP * 4;
	while (o < b.byteLength) { const rad = v0.getFloat32(o, true); o += 4; const dir = new Int16Array(b.slice(o, o + K * NP * 2)); o += K * NP * 2; const v = new Float32Array(b.slice(o, o + K * 8)); o += K * 8; pasos.push({ r: rad, k: K, dir, esc: v.slice(0, K), sesgo: v.slice(K), w: new Int8Array(b, o, NF * K) }); o += NF * K; }
	return { media, pasos };
})().catch((e) => { red = null; throw e; }));

const f = new Float32Array(NF), y = new Float32Array(NP), z = new Float32Array(NP), g = new Float32Array(G * G), t = new Float32Array(G * G);
/** Centro, giro y tamaño de la forma `x` respecto de la forma media. */
function parecido(x: Float32Array, m: Float32Array): [number, number, number, number] { let cx = 0, cy = 0, a = 0, b = 0, d = 0; for (let l = 0; l < L * 2; l += 2) { cx += x[l]; cy += x[l + 1]; } cx /= L; cy /= L; for (let l = 0; l < L * 2; l += 2) { const u = x[l] - cx, v = x[l + 1] - cy; a += u * m[l] + v * m[l + 1]; b += v * m[l] - u * m[l + 1]; d += m[l] ** 2 + m[l + 1] ** 2; } return [cx, cy, a / d, b / d]; }
function avanza(im: Img, x: Float32Array, m: Float32Array, p: Paso) {
	const [, , a, b] = parecido(x, m), d = im.d, w = im.w, mx = w - 1.01, my = im.h - 1.01; f.fill(0);
	for (let l = 0; l < L; l++) {
		for (let j = 0, q = 0; j < G; j++) for (let i = 0; i < G; i++, q++) { const u = ((i - 5.5) / 6) * p.r, v = ((j - 5.5) / 6) * p.r, px = Math.max(0, Math.min(mx, x[l * 2] + a * u - b * v)), py = Math.max(0, Math.min(my, x[l * 2 + 1] + b * u + a * v)), x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, k = (y0 * w + x0) * 4, k2 = k + w * 4, e = (c: number) => (d[k + c] * (1 - fx) + d[k + 4 + c] * fx) * (1 - fy) + (d[k2 + c] * (1 - fx) + d[k2 + 4 + c] * fx) * fy, R = e(0), V = e(1); g[q] = 0.3 * R + 0.59 * V + 0.11 * e(2); t[q] = Math.max(-128, Math.min(127, R - V)); }
		const s = l * D; let n = 0, me = 0, sd = 0;
		for (let j = 0, q = 0; j < G; j++) for (let i = 0; i < G; i++, q++) { const c = s + ((j / 4) | 0) * 3 + ((i / 4) | 0), dx = i > 0 && i < G - 1 ? (g[q + 1] - g[q - 1]) / 16 : 0, dy = j > 0 && j < G - 1 ? (g[q + G] - g[q - G]) / 16 : 0, p1 = (dx + dy) * 0.7, p2 = (dx - dy) * 0.7; if (dx > 0) f[c] += dx; else f[c + 9] -= dx; if (dy > 0) f[c + 18] += dy; else f[c + 27] -= dy; if (p1 > 0) f[c + 36] += p1; else f[c + 45] -= p1; if (p2 > 0) f[c + 54] += p2; else f[c + 63] -= p2; f[c + 72] += g[q] / 16; f[c + 81] += t[q] / 640; }
		for (let k = s; k < s + 72; k++) n += f[k] * f[k]; n = Math.sqrt(n) + 2; for (let k = s; k < s + 72; k++) f[k] /= n; for (let k = s + 72; k < s + 81; k++) me += f[k] / 9; for (let k = s + 72; k < s + 81; k++) sd += (f[k] - me) ** 2 / 9; sd = Math.sqrt(sd) + 8; for (let k = s + 72; k < s + 81; k++) f[k] = ((f[k] - me) / sd) * 0.25;
	}
	const K = p.k; y.fill(0); const P = p.w; for (let i = 0, k = 0; i < NF; i++) { const v = f[i]; if (v === 0) { k += K; continue; } for (let c = 0; c < K; c++) y[c] += v * P[k++]; }
	z.fill(0); for (let c = 0, q = 0; c < K; c++) { const v = (y[c] * p.esc[c] + p.sesgo[c]) / 32000; for (let e = 0; e < NP; e++) z[e] += v * p.dir[q++]; }
	for (let c = 0; c < NP; c += 2) { const u = z[c], v = z[c + 1]; x[c] += a * u - b * v; x[c + 1] += b * u + a * v; }
}
const lienzo = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true })!; };
/** Achica de a mitades: así no aparecen dientes que confundan a los bordes. */
function nivel(o: HTMLCanvasElement, k: number): Img { let c = o, w = o.width, h = o.height; while (k * o.width < w * 0.5) { w = Math.ceil(w / 2); h = Math.ceil(h / 2); const q = lienzo(w, h); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, w, h); c = q.canvas; } const W2 = Math.max(8, Math.round(o.width * k)), H2 = Math.max(8, Math.round(o.height * k)), q = lienzo(W2, H2); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, W2, H2); return { d: q.getImageData(0, 0, W2, H2).data, w: W2, h: H2 }; }
const pose = (m: Float32Array, cx: number, cy: number, a: number, b: number) => { const x = new Float32Array(NP); for (let l = 0; l < NP; l += 2) { x[l] = cx + a * m[l] - b * m[l + 1]; x[l + 1] = cy + b * m[l] + a * m[l + 1]; } return x; };
const IL = FRENTE.indexOf("pupilaL") * 2, IR = FRENTE.indexOf("pupilaR") * 2;

/** Recorta la cara derecha, como en el entrenamiento, y afina desde esa pose. */
function afina(o: HTMLCanvasElement, r: Red, x: Float32Array): { x: Float32Array; firme: number } {
	let q = x;
	for (let v = 0; v < 2; v++) {
		const ex = q[IL] - q[IR], ey = q[IL + 1] - q[IR + 1], d = Math.hypot(ex, ey), k = OJOS / d, an = Math.atan2(ey, ex), cx = (q[IL] + q[IR]) / 2, cy = (q[IL + 1] + q[IR + 1]) / 2, z = lienzo(W, H), c = Math.cos(an), s = Math.sin(an);
		z.fillStyle = "#808080"; z.fillRect(0, 0, W, H); z.imageSmoothingQuality = "high"; let src: HTMLCanvasElement = o, kk = k; while (kk < 0.5) { const p = lienzo(Math.ceil(src.width / 2), Math.ceil(src.height / 2)); p.imageSmoothingQuality = "high"; p.drawImage(src, 0, 0, p.canvas.width, p.canvas.height); kk *= src.width / p.canvas.width; src = p.canvas; } const esc = o.width / src.width;
		z.translate(W / 2, 130); z.rotate(-an); z.scale(k * esc, k * esc); z.translate(-cx / esc, -cy / esc); z.drawImage(src, 0, 0);
		const im: Img = { d: z.getImageData(0, 0, W, H).data, w: W, h: H }, a = (p: Float32Array) => { const e = new Float32Array(NP); for (let l = 0; l < NP; l += 2) { const u = (p[l] - cx) * k, w = (p[l + 1] - cy) * k; e[l] = u * c + w * s + W / 2; e[l + 1] = -u * s + w * c + 130; } return e; }, de = (p: Float32Array) => { const e = new Float32Array(NP); for (let l = 0; l < NP; l += 2) { const u = p[l] - W / 2, w = p[l + 1] - 130; e[l] = (u * c - w * s) / k + cx; e[l + 1] = (u * s + w * c) / k + cy; } return e; };
		// varias partidas cercanas: el resultado es la mediana, y cuánto se parecen entre sí dice si de verdad hay una cara
		const [mx, my, A, B] = parecido(a(q), r.media), sal: Float32Array[] = [];
		for (const [dx, dy, e, g2] of [[0, 0, 1, 0], [5, 0, 1.04, 0.03], [-5, 0, 0.96, -0.03], [0, 5, 0.95, 0.04], [0, -5, 1.05, -0.04], [4, 4, 1, -0.06], [-4, -4, 1, 0.06]]) { const p = pose(r.media, mx + dx, my + dy, (A * Math.cos(g2) - B * Math.sin(g2)) * e, (A * Math.sin(g2) + B * Math.cos(g2)) * e); for (const s2 of r.pasos) avanza(im, p, r.media, s2); sal.push(p); }
		const me = new Float32Array(NP); for (let l = 0; l < NP; l++) me[l] = sal.map((p) => p[l]).sort((u, w) => u - w)[sal.length >> 1]; let fi = 0; for (const p of sal) for (let l = 0; l < NP; l += 2) fi += Math.hypot(p[l] - me[l], p[l + 1] - me[l + 1]) / (LO * sal.length * OJOS); q = de(me); if (v === 1) return { x: q, firme: fi };
	}
	return { x: q, firme: 9 };
}
const aMarcas = (x: Float32Array): Marcas => {
	const q: Marcas = Object.fromEntries(NOMBRE.map((n, i) => [n, [x[i * 2], x[i * 2 + 1]]]));
	// lo aprendido marca el alto de la frente, no dónde nace el pelo: se sube lo habitual y la persona lo corrige
	const e = [(q.pupilaL[0] + q.pupilaR[0]) / 2, (q.pupilaL[1] + q.pupilaR[1]) / 2], l = Math.hypot(e[0] - q.menton[0], e[1] - q.menton[1]), d = Math.hypot(q.pupilaL[0] - q.pupilaR[0], q.pupilaL[1] - q.pupilaR[1]) * 0.40; q.pelo = [q.pelo[0] + ((e[0] - q.menton[0]) / l) * d, q.pelo[1] + ((e[1] - q.menton[1]) / l) * d]; return q;
};

/** Busca la cara en toda la foto. Devuelve `null` si no hay una clara. */
export async function busca(o: HTMLCanvasElement, url: string): Promise<{ marcas: Marcas; firme: number } | null> {
	const r = await traeRostro(url), hall: { x: Float32Array; n: number; d: number }[] = [], M = Math.min(o.width, o.height);
	// desde muchos lugares y tamaños: donde hay una cara, las partidas cercanas terminan todas en el mismo sitio
	type Fin = { x: Float32Array; firme: number }; for (const e of [0.31, 0.24, 0.40, 0.185, 0.52, 0.142, 0.11]) {
		const ojos = M * e; if (ojos < 20) continue;
		const k = OJOS / ojos, im = nivel(o, k), fin: Float32Array[] = [], S = 22;
		for (let cy = 45; cy < im.h - 25; cy += S) for (let cx = 32; cx < im.w - 32; cx += S) { const x = pose(r.media, cx, cy, OJOS, 0); avanza(im, x, r.media, r.pasos[0]); const [ax, ay, a, b] = parecido(x, r.media), e = Math.hypot(a, b) / OJOS; if (e < 0.62 || e > 1.6 || Math.abs(Math.atan2(b, a)) > 0.7 || Math.hypot(ax - cx, ay - cy) > 48) continue; avanza(im, x, r.media, r.pasos[1]); fin.push(x); }
		const us = new Uint8Array(fin.length); for (let i = 0; i < fin.length; i++) { if (us[i]) continue; const gr = [i]; for (let j = 0; j < fin.length; j++) { if (j === i || us[j]) continue; let d = 0; for (let l = 0; l < NP; l += 2) d += Math.hypot(fin[i][l] - fin[j][l], fin[i][l + 1] - fin[j][l + 1]); if (d / LO < 8) gr.push(j); } if (gr.length < 3) continue; gr.forEach((j) => { us[j] = 1; }); const x = new Float32Array(NP); for (const j of gr) for (let l = 0; l < NP; l++) x[l] += fin[j][l] / gr.length / k; hall.push({ x, n: gr.length, d: ojos }); }
		// si ya hay una cara clara, no se sigue buscando
		const cl = hall.slice().sort((a, b) => b.n - a.n)[0]; if (cl && cl.n >= 7) { const z: Fin = afina(o, r, cl.x); if (z.firme < 0.022) return { marcas: aMarcas(z.x), firme: z.firme }; }
		await new Promise((s) => setTimeout(s, 0));
	}
	hall.sort((a, b) => b.n - a.n); let mejor: { x: Float32Array; firme: number; p: number } | null = null;
	for (const c of hall.slice(0, 6)) { const e = afina(o, r, c.x), p = e.firme - c.n * 0.0012; if (!mejor || p < mejor.p) mejor = { ...e, p }; }
	return mejor && mejor.firme < 0.045 ? { marcas: aMarcas(mejor.x), firme: mejor.firme } : null;
}
/** Con los dos ojos ya señalados. */
export async function desdeOjos(o: HTMLCanvasElement, url: string, a: [number, number], b: [number, number]): Promise<Marcas> { const r = await traeRostro(url), d = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]), m = r.media, mx = (m[IL] + m[IR]) / 2, my = (m[IL + 1] + m[IR + 1]) / 2, A = d * Math.cos(an), B = d * Math.sin(an); return aMarcas(afina(o, r, pose(m, (a[0] + b[0]) / 2 - (A * mx - B * my), (a[1] + b[1]) / 2 - (B * mx + A * my), A, B)).x); }
