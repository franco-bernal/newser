/** Las tres herramientas de mano: Proporciones, Posar y Esculpir. Comparten el lienzo de encima y el manejo del dedo. */
import { pasa, PINCELES, red, type Pincel } from "./escultura";
import type { Modelo } from "./modelo";
import { ahora, NOMBRES, topeDe, type Pose, type Postura } from "./poses";
import { aPose, arrastra, empieza, espeja, estatura, LINEAS, lugarDe, mide, NUDOS, type Arrastre, type Linea, type Medida, type Nudo, type P2 } from "./taller";
type V3 = [number, number, number];
export type Camara = { vp: number[]; ancho: number; alto: number; foco: number; x: V3; y: V3 };
/** Lo que la pantalla principal le presta al estudio. */
export type Mesa = {
	zona: HTMLElement; marco: HTMLElement; H: Float32Array; menton: number; piso: Record<string, number>; techo: Record<string, number>;
	modelo(): Modelo | null; camara(): Camara; barras(): Record<string, number>; pose(): Pose | undefined; ponPose(p: Pose | undefined): void; talla(): Float32Array;
	/** Moldea solo las barras, sin dibujar: sirve para medir. */ prueba(b: Record<string, number>): void;
	cambio(que: "barras" | "talla"): void; guarda(): void; di(t: string): void; gira(g: number | null): number; encuadra(k: "cara" | "medio" | "entero" | "medir"): void; falda(ver: boolean | null): void;
};
export const HOJAS = ["Proporciones", "Posar", "Esculpir"] as const;
type Modo = (typeof HOJAS)[number];
const boton = (dato: string, v: string, t: string, on?: boolean) => `<button data-${dato}="${v}"${on === undefined ? "" : ` aria-pressed="${on}"`}>${t}</button>`, barra = (dato: string, t: string, min: number, max: number, v: number) => `<label class="nw-fila"><span>${t}</span><output>${v}</output><input type="range" min="${min}" max="${max}" step="1" value="${v}" data-${dato}="1"></label>`;
export const PANEL: Record<Modo, string> = {
	Proporciones: `<div class="nw-botones">${boton("lado", "frente", "De frente", true)}${boton("lado", "costado", "De costado", false)}</div><p class="nw-nota nw-alto"></p>${["estatura", ...LINEAS.map((l) => l.id)].map((id) => `<label class="nw-fila nw-cm"><span>${id === "estatura" ? "Estatura" : LINEAS.find((l) => l.id === id)!.etiqueta}</span><span><input type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" data-cm="${id}"> cm</span></label>`).join("")}`,
	Posar: `<div class="nw-botones">${boton("pose", "R", "Copiar derecha a izquierda")}${boton("pose", "L", "Copiar izquierda a derecha")}${boton("pose", "cero", "Enderezar")}</div><p class="nw-nota nw-nudo">Toca un punto y arrástralo. Fuera de los puntos, el dedo gira a la mujer.</p><div class="nw-giros" hidden>${["Adelante y atrás", "Hacia el lado", "Giro"].map((t, e) => barra(`eje${e}`, t, -180, 180, 0)).join("")}</div><form class="nw-guardar"><input type="text" maxlength="30" placeholder="Nombre de la pose" aria-label="Nombre de la pose" autocomplete="off"><button class="nw-fuerte">Guardar</button></form>`,
	Esculpir: `<div class="nw-botones">${PINCELES.map(([p, t], i) => boton("pincel", p, t, i === 0)).join("")}</div>${barra("tam", "Tamaño", 5, 100, 35)}${barra("fuerza", "Fuerza", 5, 100, 45)}<div class="nw-botones">${boton("talla", "ambos", "Igual en ambos lados", true)}${boton("talla", "girar", "Mover la vista", false)}${boton("talla", "limpia", "Quitar lo esculpido")}</div><div class="nw-botones">${boton("ver", "cara", "Cara")}${boton("ver", "medio", "Torso")}${boton("ver", "entero", "Entera")}</div>`,
};
const TOQUE = 30;

export function estudio(s: Mesa) {
	const lienzo = document.createElement("canvas"); lienzo.className = "nw-encima"; lienzo.hidden = true; s.marco.querySelector("header")!.before(lienzo); const g = lienzo.getContext("2d")!, de = <T extends HTMLElement>(q: string) => s.zona.querySelector<T>(q)!;
	let modo: Modo | null = null, W = 0, H = 0;
	const punto = (p: number[]): [number, number, number] => { const c = s.camara(), v = c.vp, q = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / q / 2 + 0.5) * c.ancho, (0.5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / q / 2) * c.alto, q]; };
	const porPx = (q: number) => { const c = s.camara(); return (2 * q) / (c.alto * c.foco); };
	/** Lo que se corrió el dedo, en metros y en el mundo, a la distancia `q`. */
	const enMundo = (dx: number, dy: number, q: number): V3 => { const c = s.camara(), k = porPx(q); return [0, 1, 2].map((e) => (c.x[e] * dx - c.y[e] * dy) * k) as V3; };
	const enFigura = (v: V3): V3 => { const a = s.gira(null), c = Math.cos(a), n = Math.sin(a); return [c * v[0] + n * v[1], c * v[1] - n * v[0], v[2]]; };
	const conHueso = (h: number, p: number[]): V3 => [0, 4, 8].map((f) => s.H[h * 12 + f] * p[0] + s.H[h * 12 + f + 1] * p[1] + s.H[h * 12 + f + 2] * p[2] + s.H[h * 12 + f + 3]) as V3, sinHueso = (h: number, w: number[], punto = true): V3 => { const M = s.H, o = h * 12, d = [0, 1, 2].map((f) => w[f] - (punto ? M[o + f * 4 + 3] : 0)); return [0, 1, 2].map((c) => M[o + c] * d[0] + M[o + 4 + c] * d[1] + M[o + 8 + c] * d[2]) as V3; };
	const circulo = (x: number, y: number, r: number, lleno: string, linea = "rgba(0,0,0,.65)") => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = lleno; g.fill(); g.strokeStyle = linea; g.lineWidth = 1.5; g.stroke(); };
	const texto = (t: string, x: number, y: number, al: CanvasTextAlign = "left") => { g.textAlign = al; g.textBaseline = "middle"; g.lineWidth = 3; g.strokeStyle = "rgba(23,25,30,.85)"; g.strokeText(t, x, y); g.fillStyle = "#eceae4"; g.fillText(t, x, y); };
	const cm = (x: number) => x.toFixed(x < 100 ? 1 : 0).replace(".", ",");

	// ── proporciones ──
	const ESTATURA: Linea = { id: "estatura", etiqueta: "Estatura", barra: "piernas_largo", vista: "regla", hueso: 0, par: false, dato: "alto", alto: (m) => estatura(m, s.menton).cm / 100 };
	let costado = false, medidas = new Map<string, Medida>(), viejas = true, agarre: { l: Linea; dir: P2; v0: number; pend: number } | null = null;
	const visibles = () => LINEAS.filter((l) => l.vista === "regla" || l.vista === (costado ? "costado" : "frente"));
	/** Dónde está cada manija y cuántos píxeles corre por metro hacia afuera. */
	type Manija = { p: V3; dir: P2 };
	const manija = (w: (k: number) => number[], x?: number): Manija => { const a = punto(w(0)), b = punto(w(0.05)); return { p: x === undefined ? a : [x, a[1], a[2]], dir: [x === undefined ? (b[0] - a[0]) * 20 : 0, (b[1] - a[1]) * 20] }; };
	const dondeLinea = (m: Modelo, l: Linea): Manija[] => {
		if (l.vista === "regla") { const z = l.id === "cabeza" ? estatura(m, s.menton).cm / 100 : l.id === "cuello_l" ? m.forma[s.menton * 3 + 2] : l.alto!(m); return [manija((k) => [0, 0, z + k + s.H[11]], 30)]; }
		const q = l.plano!(m), b = medidas.get(l.id)!.borde, r = (k: number, esp: number): V3 => [(q.c[0] + q.u[0] * (b + k)) * esp, q.c[1] + q.u[1] * (b + k), q.c[2] + q.u[2] * (b + k)], h = l.hueso;
		return [manija((k) => conHueso(h, r(k, 1))), ...(l.par ? [manija((k) => conHueso(h >= 6 ? h + 8 : h, r(k, -1)))] : [])];
	};
	/** Cuánto cambia la medida por cada punto de la barra, sin contar lo esculpido. */
	const pendiente = (m: Modelo, l: Linea, dato: "borde" | "cm") => { const b = s.barras(), v = b[l.barra], d = v + 15 > s.techo[l.barra] ? -15 : 15, M = (x: number) => { s.prueba({ ...b, [l.barra]: x }); return mide(m, l, s.menton)[dato]; }, a = M(v); return (M(v + d) - a) / d; };
	const ajusta = (l: Linea, v: number) => { const x = Math.max(s.piso[l.barra], Math.min(s.techo[l.barra], Math.round(v))); if (x !== s.barras()[l.barra]) { s.barras()[l.barra] = x; s.cambio("barras"); viejas = true; } return x; };
	const enCm = (l: Linea, quiero: number) => { const m = s.modelo(); if (!m) return; const b = s.barras(), v0 = b[l.barra], hoy = mide(m, l, s.menton).cm, M = (x: number) => { s.prueba({ ...b, [l.barra]: x }); return mide(m, l, s.menton).cm; }, dif = hoy - M(v0); let v = v0; for (let i = 0; i < 6; i++) { const a = M(v) + dif, p = (M(v + 10) + dif - a) / 10; if (Math.abs(p) < 1e-5 || Math.abs(quiero - a) < 0.05) break; v = Math.max(s.piso[l.barra], Math.min(s.techo[l.barra], v + (quiero - a) / p)); } const fin = M(Math.round(v)) + dif; s.cambio("barras"); viejas = true; ajusta(l, v); if (Math.abs(fin - quiero) > 0.6) s.di(`${l.etiqueta}: esa barra llega hasta ${cm(fin)} cm`); s.guarda(); };
	const pintaCm = (m: Modelo) => { const e = estatura(m, s.menton); medidas = new Map(LINEAS.map((l) => [l.id, mide(m, l, s.menton)])); s.zona.querySelectorAll<HTMLInputElement>("[data-cm]").forEach((i) => { if (i !== document.activeElement) i.value = cm(i.dataset.cm === "estatura" ? e.cm : medidas.get(i.dataset.cm!)!.cm); }); de(".nw-alto").textContent = `Mide ${cm(e.cabezas)} cabezas. Arrastra las líneas o escribe la medida.`; };

	// ── posar ──
	let sel: Nudo | null = null, mano: { a: Arrastre; ini: P2; q: number } | null = null;
	const angulos = () => { const a = new Float32Array(NOMBRES.length * 3), p = s.pose() ?? {}; NOMBRES.forEach((n, h) => { if (p[n]) a.set(p[n], h * 3); }); return a; }, corrida = (): V3 => s.pose()?.raiz ?? [0, 0, 0];
	const pintaGiros = () => { const c = de(".nw-giros"); c.hidden = !sel; if (!sel) return; de(".nw-nudo").textContent = `${sel.etiqueta}: arrástrala o gírala con las barras.`; const a = angulos(); for (let e = 0; e < 3; e++) { const i = de<HTMLInputElement>(`[data-eje${e}]`), [x, y] = topeDe(sel.gira, e); i.min = String(x); i.max = String(y); i.value = String(a[sel.gira * 3 + e]); i.style.setProperty("--v", `${((+i.value - x) / (y - x || 1)) * 100}%`); (i.previousElementSibling as HTMLOutputElement).value = `${Math.round(+i.value)}°`; } };

	// ── esculpir ──
	let pincel: Pincel = "empujar", tam = 0.35, fuerza = 0.45, ambos = true, soloVista = false, trazo: { c: V3; n: V3; q: number; h: number; ini: P2; ult: P2; base: Float32Array } | null = null, dedo: P2 | null = null;
	const radio = () => 0.012 + 0.11 * tam ** 1.6;
	/** El punto del cuerpo que está bajo el dedo. */
	const bajoDedo = (m: Modelo, p: P2) => { const r = red(m), c = s.camara(), z: V3 = [c.x[1] * c.y[2] - c.x[2] * c.y[1], c.x[2] * c.y[0] - c.x[0] * c.y[2], c.x[0] * c.y[1] - c.x[1] * c.y[0]]; let mejor: { j: number; q: number; v: number } | null = null; for (let j = 0; j < r.n; j++) { const h = r.hueso[j], o = r.vert[j] * 3, w = conHueso(h, [m.forma[o], m.forma[o + 1], m.forma[o + 2]]), n = [0, 4, 8].map((f) => s.H[h * 12 + f] * r.nor[j * 3] + s.H[h * 12 + f + 1] * r.nor[j * 3 + 1] + s.H[h * 12 + f + 2] * r.nor[j * 3 + 2]); if (n[0] * z[0] + n[1] * z[1] + n[2] * z[2] < 0.05) continue; const a = punto(w), d = Math.hypot(a[0] - p[0], a[1] - p[1]) * porPx(a[2]); if (d > r.radio[j] * 0.75) continue; const v = a[2] + d * 0.8; if (!mejor || v < mejor.v) mejor = { j, q: a[2], v }; } if (!mejor) return null; const j = mejor.j, h = r.hueso[j], o = r.vert[j] * 3, w = conHueso(h, [m.forma[o], m.forma[o + 1], m.forma[o + 2]]), a = punto(w), d = enMundo(p[0] - a[0], p[1] - a[1], a[2]), k = sinHueso(h, d, false); return { c: [m.forma[o] + k[0], m.forma[o + 1] + k[1], m.forma[o + 2] + k[2]] as V3, n: [r.nor[j * 3], r.nor[j * 3 + 1], r.nor[j * 3 + 2]] as V3, q: a[2], h }; };

	// ── el dedo: devuelve true si la herramienta lo tomó ──
	const baja = (p: P2): boolean => {
		const m = s.modelo(); if (!m || !modo) return false;
		if (modo === "Proporciones") { let d0 = TOQUE; agarre = null; for (const l of visibles()) for (const { p: q, dir } of dondeLinea(m, l)) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < d0) { d0 = d; agarre = { l, dir, v0: s.barras()[l.barra], pend: 0 }; } } if (agarre) { agarre.pend = pendiente(m, agarre.l, "borde"); s.cambio("barras"); } return true; }
		if (modo === "Posar") { let d0 = TOQUE, n: Nudo | null = null; for (const x of NUDOS) { const q = punto(lugarDe(s.H, m, x)), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < d0) { d0 = d; n = x; } } if (!n) return false; sel = n; if (!s.pose()) s.ponPose(aPose(ahora(), [0, 0, 0])); mano = { a: empieza(m, n, angulos(), corrida()), ini: p, q: punto(lugarDe(s.H, m, n))[2] }; pintaGiros(); return true; }
		if (soloVista) return false; const b = bajoDedo(m, p); if (!b) return false; trazo = { ...b, ini: p, ult: p, base: s.talla().slice() }; dedo = p; if (pincel !== "empujar") pinta1(m, p); return true;
	};
	const pinta1 = (m: Modelo, p: P2) => { if (!trazo) return; const b = bajoDedo(m, p); if (b) { trazo.c = b.c; trazo.n = b.n; } pasa(m, s.talla(), pincel, trazo.c, trazo.n, [0, 0, 0], radio(), fuerza, ambos); s.cambio("talla"); };
	const mueve = (p: P2) => {
		const m = s.modelo(); if (!m) return; dedo = p;
		if (agarre) { const { l, dir, v0, pend } = agarre, d = ((p[0] - ini0[0]) * dir[0] + (p[1] - ini0[1]) * dir[1]) / (dir[0] ** 2 + dir[1] ** 2); if (Math.abs(pend) > 1e-7) { const v = v0 + d / pend; if (Math.abs(ajusta(l, v) - v) > 1) s.di(`${l.etiqueta}: hasta ahí llega`); } }
		else if (mano) { const r = arrastra(m, mano.a, enFigura(enMundo(p[0] - mano.ini[0], p[1] - mano.ini[1], mano.q))); s.ponPose(aPose(r.ang, r.raiz)); pintaGiros(); }
		else if (trazo) { if (pincel === "empujar") { const k = sinHueso(trazo.h, enMundo(p[0] - trazo.ini[0], p[1] - trazo.ini[1], trazo.q), false), d = s.talla(), f = 0.3 + fuerza * 0.9; d.set(trazo.base); s.cambio("talla"); empuja(m, k.map((x) => x * f)); } else if (Math.hypot(p[0] - trazo.ult[0], p[1] - trazo.ult[1]) * porPx(trazo.q) > radio() * 0.22) { trazo.ult = p; pinta1(m, p); } }
	};
	/** Empujar siempre parte de cómo estaba al tocar: así volver el dedo deshace. */
	const empuja = (m: Modelo, k: number[]) => { if (!trazo || !previa) return; const f = m.forma; m.forma = previa; pasa(m, s.talla(), "empujar", trazo.c, trazo.n, k, radio(), 1, ambos); m.forma = f; };
	let ini0: P2 = [0, 0], previa: Float32Array | null = null;
	const sube = () => { const hubo = agarre || mano || trazo; agarre = null; mano = null; trazo = null; dedo = null; if (hubo) s.guarda(); };

	// ── lo que se dibuja encima ──
	const dibuja = () => {
		const m = s.modelo(); if (!modo || !m) return; const c = s.camara(), dpr = Math.min(3, window.devicePixelRatio || 1); if (W !== c.ancho || H !== c.alto || lienzo.width !== Math.round(W * dpr)) { W = c.ancho; H = c.alto; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.font = `500 13px ${getComputedStyle(s.zona).fontFamily}`;
		if (modo === "Proporciones") {
			if (viejas) { pintaCm(m); viejas = false; } const e = estatura(m, s.menton), alto = e.cm / 100 / e.cabezas, y0 = s.H[11]; g.lineWidth = 1; for (let i = 0; i <= Math.floor(e.cabezas); i++) { const y = punto([0, 0, e.cm / 100 - i * alto + y0])[1]; g.strokeStyle = "rgba(236,234,228,.13)"; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); if (i) { g.fillStyle = "rgba(236,234,228,.45)"; g.textAlign = "right"; g.textBaseline = "bottom"; g.fillText(String(i), W - 6, y - 2); } }
			let ult = -99; const L = visibles().map((l) => ({ l, q: dondeLinea(m, l) })).sort((a, b) => a.q[0].p[1] - b.q[0].p[1]);
			for (const { l, q } of L) { const on = agarre?.l === l, r = l.vista === "regla", col = on ? "#fff" : r ? "#8fc7e8" : "#f2c66b"; if (r) { g.strokeStyle = "rgba(143,199,232,.5)"; g.beginPath(); g.moveTo(q[0].p[0], q[0].p[1]); g.lineTo(W * 0.36, q[0].p[1]); g.stroke(); circulo(q[0].p[0], q[0].p[1], on ? 9 : 7, col); texto(on ? `${l.etiqueta} ${cm(medidas.get(l.id)!.cm)}` : l.etiqueta, 44, q[0].p[1] - 9); continue; } const de_ = q[0].p[0] > (q[1]?.p[0] ?? -1) ? q[0].p : q[1].p; g.strokeStyle = on ? "#fff" : "rgba(242,198,107,.7)"; if (q[1]) { g.beginPath(); g.moveTo(q[0].p[0], q[0].p[1]); g.lineTo(q[1].p[0], q[1].p[1]); g.stroke(); } const x = Math.min(W - 112, W * 0.70), y = Math.max(ult + 16, de_[1]); ult = y; g.strokeStyle = "rgba(242,198,107,.35)"; g.beginPath(); g.moveTo(de_[0], de_[1]); g.lineTo(x - 4, y); g.stroke(); q.forEach((z) => circulo(z.p[0], z.p[1], on ? 9 : 7, col)); texto(`${l.etiqueta} ${cm(medidas.get(l.id)!.cm)}`, x, y); }
		} else if (modo === "Posar") for (const n of NUDOS) { const q = punto(lugarDe(s.H, m, n)); circulo(q[0], q[1], n === sel ? 11 : 8, n === sel ? "#fff" : "#f2c66b"); }
		else if (dedo && trazo) { g.beginPath(); g.arc(dedo[0], dedo[1], radio() / porPx(trazo.q), 0, 7); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.5; g.stroke(); }
	};

	// ── panel ──
	const marca = (b: HTMLElement, sel_: string) => s.zona.querySelectorAll(sel_).forEach((x) => x.setAttribute("aria-pressed", String(x === b))), alterna = (b: HTMLElement, v: boolean) => b.setAttribute("aria-pressed", String(v));
	s.zona.addEventListener("click", (e) => {
		const b = (e.target as HTMLElement).closest<HTMLElement>("button"), d = b?.dataset; if (!b || !d) return;
		if (d.lado) { costado = d.lado === "costado"; marca(b, "[data-lado]"); s.gira(costado ? Math.PI / 2 : 0); }
		else if (d.pose) { const p = s.pose() ?? aPose(ahora(), [0, 0, 0]); s.ponPose(d.pose === "cero" ? {} : espeja(p, d.pose as "L" | "R")); pintaGiros(); s.guarda(); }
		else if (d.pincel) { pincel = d.pincel as Pincel; marca(b, "[data-pincel]"); }
		else if (d.talla === "ambos") alterna(b, (ambos = !ambos)); else if (d.talla === "girar") alterna(b, (soloVista = !soloVista)); else if (d.talla === "limpia") { s.talla().fill(0); s.cambio("talla"); s.guarda(); s.di("Listo. Puedes deshacerlo."); }
		else if (d.ver) s.encuadra(d.ver as "cara");
	});
	s.zona.addEventListener("input", (e) => {
		const i = e.target as HTMLInputElement, d = i.dataset, eje = [0, 1, 2].find((k) => `eje${k}` in d); if (d.tam === undefined && d.fuerza === undefined && eje === undefined) return;
		if (d.tam) tam = +i.value / 100; else if (d.fuerza) fuerza = +i.value / 100; else if (eje !== undefined && sel) { const a = angulos(); a[sel.gira * 3 + eje] = +i.value; s.ponPose(aPose(a, corrida())); pintaGiros(); return; }
		i.style.setProperty("--v", `${((+i.value - +i.min) / (+i.max - +i.min)) * 100}%`); (i.previousElementSibling as HTMLOutputElement).value = i.value;
	});
	s.zona.addEventListener("change", (e) => { const i = e.target as HTMLInputElement, id = i.dataset.cm; if (!id) return; const x = parseFloat(i.value.replace(",", ".")), l = id === "estatura" ? ESTATURA : LINEAS.find((q) => q.id === id)!; if (Number.isFinite(x) && x > 0) enCm(l, x); else viejas = true; });
	s.zona.querySelectorAll<HTMLInputElement>("[data-tam],[data-fuerza]").forEach((i) => i.style.setProperty("--v", `${((+i.value - +i.min) / (+i.max - +i.min)) * 100}%`));
	const FIRME: Postura = { id: "medir", firme: true, pose: { brazoL: [0, 13, 0], brazoR: [0, -13, 0] } };
	return {
		dibuja, mueve, sube, cambia: () => { viejas = true; }, activo: () => modo,
		baja: (p: P2) => { ini0 = p; const m = s.modelo(); previa = modo === "Esculpir" && m ? m.forma.slice() : null; return baja(p); },
		ocupado: () => !!(agarre || mano || trazo),
		/** Dónde está cada manija en pantalla; lo usan las pruebas. */ manijas: () => { const m = s.modelo()!; return modo === "Posar" ? NUDOS.map((n) => ({ id: n.id, p: punto(lugarDe(s.H, m, n)) })) : visibles().map((l) => ({ id: l.id, p: dondeLinea(m, l)[0].p })); },
		/** La postura que manda mientras se usa la herramienta. */ postura: (p: Postura): Postura => (modo === "Proporciones" ? FIRME : modo ? { ...p, mueve: modo === "Esculpir" ? undefined : p.mueve, firme: true } : p),
		abre: (h: string) => { const antes = modo; modo = (HOJAS as readonly string[]).includes(h) ? (h as Modo) : null; lienzo.hidden = !modo; sube(); if (modo !== "Posar") { sel = null; pintaGiros(); } if (modo === "Proporciones") { s.falda(false); s.gira(costado ? Math.PI / 2 : 0); s.encuadra("medir"); viejas = true; } else if (antes === "Proporciones") s.falda(null); if (modo === "Posar") s.encuadra("entero"); return !!modo; },
	};
}
