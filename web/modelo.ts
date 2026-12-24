/** Lee ella.gz y aplica las barras. Nada de esto corre mientras el personaje solo se mira. */
export type Barra = { nombre: string; escala: number; tramos: Uint16Array; datos: Int16Array; huesos: Float32Array | null };
export type Modelo = {
	puntos: number; indices: Uint16Array; opacos: number; cabeza: number;
	/** 28 bytes por punto, tal como vienen del archivo. */ crudo: Uint8Array;
	base: Float32Array; normalBase: Float32Array; barras: Map<string, Barra>; piv0: Float32Array;
	forma: Float32Array; pos: Float32Array; normal: Int8Array; piv: Float32Array;
};
export const HUESOS = 22;
const TRI_CABEZA = 30492;

export async function trae(url: string, nombres: string[]): Promise<Modelo> {
	const r = await fetch(url);
	if (!r.ok || !r.body) throw Error(`${url} ${r.status}`);
	const d = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
	const v = new DataView(d);
	if (v.getUint32(0, false) !== 0x454c4c33) throw Error("modelo desconocido");
	const n = v.getUint32(4, true), ni = v.getUint32(8, true), opacos = v.getUint32(12, true), nb = v.getUint32(16, true);
	const crudo = new Uint8Array(d, 20, n * 28), indices = new Uint16Array(d.slice(20 + n * 28, 20 + n * 28 + ni * 2));
	let o = 20 + n * 28 + ni * 2;
	o += -o & 3;
	const barras = new Map<string, Barra>();
	for (let b = 0; b < nb; b++) {
		const escala = v.getFloat32(o, true), nt = v.getUint32(o + 4, true), nd = v.getUint32(o + 8, true), jj = v.getUint32(o + 12, true);
		o += 16;
		const tramos = new Uint16Array(d.slice(o, o + nt * 4));
		o += nt * 4;
		const datos = new Int16Array(nd * 3), by = new Uint8Array(d, o, nd * 6);
		for (let e = 0; e < 3; e++) for (let i = 0, a = 0, h = e * 2 * nd; i < nd; i++) { a += (by[h + i] << 8) | by[h + nd + i]; datos[i * 3 + e] = a; }
		o += nd * 6;
		o += -o & 3;
		const huesos = jj ? new Float32Array(d.slice(o, o + HUESOS * 12)) : null;
		if (jj) o += HUESOS * 12;
		barras.set(nombres[b], { nombre: nombres[b], escala, tramos, datos, huesos });
	}
	const piv0 = new Float32Array(d.slice(o, o + HUESOS * 12));
	const base = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) base[i * 3 + e] = v.getInt16(20 + i * 28 + e * 2, true) / 14000;
	const m: Modelo = { puntos: n, indices, opacos, cabeza: TRI_CABEZA * 3, crudo, base, normalBase: new Float32Array(n * 3), barras, piv0, forma: base.slice(), pos: base.slice(), normal: new Int8Array(n * 4), piv: piv0.slice() };
	normales(m, base, opacos, m.normalBase);
	return m;
}

function suma(b: Barra, k: number, a: Float32Array) {
	const e = b.escala * k, t = b.tramos, d = b.datos;
	let q = 0;
	for (let i = 0; i < t.length; i += 2) {
		let p = t[i] * 3;
		const fin = p + t[i + 1] * 3;
		while (p < fin) a[p++] += d[q++] * e;
	}
}

/** Normales por área de los primeros `ni` índices. */
function normales(m: Modelo, p: Float32Array, ni: number, s: Float32Array) {
	const x = m.indices;
	s.fill(0);
	for (let t = 0; t < ni; t += 3) {
		const a = x[t] * 3, b = x[t + 1] * 3, c = x[t + 2] * 3;
		const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
		const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
		s[a] += nx; s[a + 1] += ny; s[a + 2] += nz; s[b] += nx; s[b + 1] += ny; s[b + 2] += nz; s[c] += nx; s[c + 1] += ny; s[c + 2] += nz;
	}
	for (let i = 0; i < s.length; i += 3) {
		const l = Math.hypot(s[i], s[i + 1], s[i + 2]);
		if (l > 0) { s[i] /= l; s[i + 1] /= l; s[i + 2] /= l; }
	}
}

const tmp: { n?: Float32Array } = {};
/** La normal guardada, más lo que cambió al mover la forma. */
function sombrea(m: Modelo, ni: number) {
	const t = (tmp.n ??= new Float32Array(m.puntos * 3));
	normales(m, m.pos, ni, t);
	const g = new Int8Array(m.crudo.buffer, m.crudo.byteOffset, m.crudo.length);
	for (let i = 0; i < m.puntos; i++) {
		const q = i * 3;
		if (ni !== m.opacos && t[q] === 0 && t[q + 1] === 0 && t[q + 2] === 0) continue;
		let x = g[i * 28 + 8] / 127 + t[q] - m.normalBase[q], y = g[i * 28 + 9] / 127 + t[q + 1] - m.normalBase[q + 1], z = g[i * 28 + 10] / 127 + t[q + 2] - m.normalBase[q + 2];
		const l = 127 / (Math.hypot(x, y, z) || 1);
		m.normal[i * 4] = x * l; m.normal[i * 4 + 1] = y * l; m.normal[i * 4 + 2] = z * l; m.normal[i * 4 + 3] = g[i * 28 + 11];
	}
}

/** Barras de forma (de -1 a 1). Se llama solo cuando se mueve una. */
export function moldea(m: Modelo, v: Record<string, number>, malla?: Float32Array | null) {
	m.forma.set(m.base);
	m.piv.set(m.piv0);
	for (const [n, k] of Object.entries(v)) {
		const b = m.barras.get(n);
		if (!b || !k) continue;
		suma(b, k, m.forma);
		if (b.huesos) for (let i = 0; i < m.piv.length; i++) m.piv[i] += b.huesos[i] * k;
	}
	if (malla) for (let i = 0; i < malla.length; i++) m.forma[i] += malla[i];
	// los pies quedan siempre en el piso
	const sube = m.piv0[12 * 3 + 2] - m.piv[12 * 3 + 2];
	if (Math.abs(sube) > 1e-5) {
		for (let i = 2; i < m.forma.length; i += 3) m.forma[i] += sube;
		for (let i = 2; i < m.piv.length; i += 3) m.piv[i] += sube;
	}
}

/** Gestos (de 0 a 1) sobre la forma ya moldeada. `todo` recalcula también el cuerpo. */
export function gesticula(m: Modelo, g: Record<string, number>, todo: boolean) {
	m.pos.set(m.forma);
	for (const [n, k] of Object.entries(g)) { const b = m.barras.get(n); if (b && k) suma(b, k, m.pos); }
	sombrea(m, todo ? m.opacos : m.cabeza);
}
