import FABRICA from "./barras.json";
import { calza, colores as coloresDe, type Toma } from "./ajuste";
import { abreArchivo, marca as marcaFoto, type Foto } from "./foto";
import { busca, mediaHumana } from "./rostro";
import { Fisica, GRUPOS, NUDOS } from "./fisica";
import { gesticula, HUESOS, moldea, trae, type Modelo } from "./modelo";
import { arma, contorno, lineas, POSES } from "./poses";
import { F_FIGURA, F_LINEA, F_MALLA, F_PISO, V_FIGURA, V_LINEA, V_PISO } from "./sombra";

type Estado = { barras: Record<string, number>; colores: Record<string, string> };
type Guardado = { programa: "newser"; version: 1; personaje: "ella" } & Estado;
const BARRAS = FABRICA.barras as [string, string, string, number, number][], ASPECTO = FABRICA.aspecto as [string, string, number][], GESTOS = FABRICA.gestos as [string, string][];
const COLORES: [string, string, string[]][] = [["piel", "Piel", ["#e6b69c", "#f1cdb8", "#d39b7c", "#b07858", "#7d4f38"]], ["labio", "Labios", ["#8e3440", "#c9686a", "#b34a52", "#d98a80", "#a8655c"]], ["ojo", "Ojos", ["#6f9a6a", "#4a90b4", "#2f6a9c", "#7a5433", "#8a8f99"]], ["ceja", "Cejas", ["#6b5548", "#3a2b25", "#8c7a6c", "#b5aca2", "#1c1716"]], ["pelo", "Pelo", ["#1f1b1c", "#f1e9dc", "#e4e2de", "#c9b48a", "#6a4632"]], ["traje", "Traje", ["#2b2f38", "#4a3f3a", "#1c2a3a", "#5a2f35", "#d8d4cc"]], ["falda", "Falda", ["#54504a", "#24262c", "#3a2529", "#1f2f3f", "#2c3a30"]], ["bota", "Botas", ["#6b5a48", "#2a2523", "#4a3324", "#15161a", "#3a3f48"]]];
/** Todas las filas de la pantalla: las que mueven la forma y las que solo cambian el aspecto (de 0 a 100). */
const FILAS: [string, string, string, number, number][] = BARRAS.flatMap((b, i) => (b[1] === "Cuerpo" && BARRAS[i - 1][1] !== "Cuerpo" ? [...ASPECTO.map(([n, e]): [string, string, string, number, number] => [n, "Piel y maquillaje", e, 0, 1]), b] : [b]));
const PISO: Record<string, number> = Object.fromEntries(FILAS.map((b) => [b[0], Math.round(b[3] * 100)])), TECHO: Record<string, number> = Object.fromEntries(FILAS.map((b) => [b[0], Math.round(b[4] * 100)]));
const CURVA = 1.9, aValor = (n: string, p: number) => Math.round(p < 0 ? PISO[n] * (-p / 1000) ** CURVA : TECHO[n] * (p / 1000) ** CURVA), aLugar = (n: string, v: number) => Math.round(v < 0 ? -1000 * (v / PISO[n]) ** (1 / CURVA) : 1000 * (v / TECHO[n]) ** (1 / CURVA));
const deFabrica = (): Estado => ({ barras: Object.fromEntries(FILAS.map(([n]) => [n, Math.round(((FABRICA.fabrica as Record<string, number>)[n] ?? ASPECTO.find((a) => a[0] === n)?.[2] ?? 0) * 100)])), colores: { ...Object.fromEntries(COLORES.map(([n, , v]) => [n, v[0]])), ...((FABRICA as { colores?: Record<string, string> }).colores ?? {}) } });
const CLAVE = "newser-ella-2", ANTES = "newser-ella-1", MODELOS = "newser-modelos-1";
const limpia = (d: unknown): Estado => {
	const r = deFabrica(), q = d as Partial<Guardado> | null;
	if (!q || typeof q !== "object" || typeof q.barras !== "object" || !q.barras) throw Error("no es un personaje de Newser");
	for (const n of Object.keys(r.barras)) { const x = Number((q.barras as Record<string, unknown>)[n]); if (Number.isFinite(x)) r.barras[n] = Math.max(PISO[n], Math.min(TECHO[n], Math.round(x))); }
	for (const n of Object.keys(r.colores)) { const c = (q.colores as Record<string, unknown> | undefined)?.[n]; if (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)) r.colores[n] = c.toLowerCase(); }
	return r;
};
const lineal = (c: string) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);

export function iniciar(zona: HTMLElement, op: { salir: () => void; prueba?: (x: Record<string, unknown>) => void }): () => void {
	const grupos = [...new Set(FILAS.map((b) => b[1]))], hojas = [...grupos, "Colores", "Gestos", "Poses", "Vista", "Foto", "Modelos"];
	zona.innerHTML = `
	<div class="nw-vista"><canvas></canvas><header><button data-a="salir" aria-label="Volver">Newser</button><div><button data-a="deshacer" disabled>Deshacer</button><button data-a="solo">Solo ver</button></div></header><button class="nw-mini" aria-label="Corregir puntos de la foto" hidden><canvas width="180" height="220"></canvas></button><div class="nw-quita"><button data-q="1" aria-pressed="true">Falda</button><button data-q="2" aria-pressed="true">Pelo</button></div><p class="nw-aviso" role="status">Cargando el modelo…</p></div>
	<section class="nw-panel" aria-label="Controles"><nav role="tablist">${hojas.map((h, i) => `<button role="tab" data-h="${i}" aria-selected="${i === 0}">${h}</button>`).join("")}</nav><div class="nw-hojas">
	${grupos.map((g, i) => `<div data-hoja="${i}"${i ? " hidden" : ""}>${FILAS.filter((b) => b[1] === g).map(([n, , e]) => `<label class="nw-fila"><span>${e}</span><output></output><input type="range" min="${PISO[n] < 0 ? -1000 : 0}" max="1000" step="1" data-b="${n}"></label>`).join("")}</div>`).join("")}
	<div data-hoja="${grupos.length}" hidden>${COLORES.map(([n, e, v]) => `<div class="nw-fila nw-color"><span>${e}</span><div>${v.map((c) => `<button data-c="${n}" data-v="${c}" style="--c:${c}" aria-label="${e} ${c}"></button>`).join("")}<input type="color" data-ci="${n}" aria-label="${e}, otro color"></div></div>`).join("")}</div>
	<div data-hoja="${grupos.length + 1}" hidden>${GESTOS.map(([n, e]) => `<label class="nw-fila"><span>${e}</span><output></output><input type="range" min="0" max="100" step="1" data-g="${n}"></label>`).join("")}<div class="nw-botones"><button data-a="ronda" aria-pressed="false">Mostrar todos seguidos</button><button data-a="sin-gesto">Cara tranquila</button></div></div>
	<div data-hoja="${grupos.length + 2}" hidden><div class="nw-botones">${POSES.map((p, i) => `<button data-p="${i}" aria-pressed="${i === 0}">${p.etiqueta}</button>`).join("")}</div><label class="nw-fila"><span>Viento</span><output>0</output><input type="range" min="0" max="100" step="1" value="0" style="--v:0%" data-w="1"></label></div>
	<div data-hoja="${grupos.length + 3}" hidden><div class="nw-botones">${["Color", "Gris", "Malla", "Huesos"].map((e, i) => `<button data-v3="${i}" aria-pressed="${i === 0}">${e}</button>`).join("")}</div><div class="nw-botones">${[["cara", "Ver la cara"], ["medio", "Ver el torso"], ["entero", "Ver entera"]].map(([k, e]) => `<button data-e="${k}">${e}</button>`).join("")}</div></div>
	<div data-hoja="${grupos.length + 4}" hidden><div class="nw-subir"><p>Sube una foto de frente, con la cara descubierta, sin sonreír y con luz pareja. Newser reconoce la cara, busca las barras que más se acercan y copia los colores.</p><label class="nw-permiso"><input type="checkbox"><span>Es mi foto, o la de una persona adulta que me dio permiso</span></label><div class="nw-botones"><button data-s="frente" disabled>Foto de frente</button><button data-s="perfil" disabled>Foto de perfil (opcional)</button></div><div class="nw-hecho" hidden><div class="nw-botones"><button data-s="corrige">Corregir puntos</button><button data-s="corrige-p" hidden>Corregir perfil</button><button data-s="borra">Quitar la foto</button></div><p>Copiar un color de la foto:</p><div class="nw-botones">${COLORES.slice(0, 5).map(([n, e]) => `<button data-gota="${n}">${e}</button>`).join("")}</div></div><p class="nw-nota">La foto no sale de este aparato ni se guarda.</p><input type="file" accept="image/*" hidden></div></div>
	<div data-hoja="${grupos.length + 5}" hidden><form class="nw-guardar"><input type="text" maxlength="40" placeholder="Nombre del personaje" aria-label="Nombre del personaje" autocomplete="off"><button class="nw-fuerte">Guardar</button></form><ul class="nw-modelos"></ul></div>
	</div><footer><button data-a="fabrica">Volver a fábrica</button><button data-a="pegar">Pegar JSON</button><button data-a="copiar" class="nw-fuerte">Copiar JSON</button></footer></section>
	<dialog class="nw-json"><form method="dialog"><h2></h2><textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea><p role="alert"></p><div><button value="no">Cerrar</button><button value="si" class="nw-fuerte">Usar este JSON</button></div></form></dialog>`;
	const de = <T extends HTMLElement>(s: string) => zona.querySelector<T>(s)!, aviso = de(".nw-aviso"), lienzo = de<HTMLCanvasElement>("canvas"), marco = de(".nw-vista");
	const gl = lienzo.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
	if (!gl) { aviso.textContent = "Este navegador no tiene WebGL 2, que Newser necesita."; return () => {}; }
	let est = deFabrica();
	// lo que tenía en la versión anterior no se pierde: pasa a Modelos
	try { const v = localStorage.getItem(ANTES); if (v) { const l = JSON.parse(localStorage.getItem(MODELOS) ?? "[]"); l.unshift({ nombre: "Mi versión anterior", fecha: Date.now(), est: limpia(JSON.parse(v)) }); localStorage.setItem(MODELOS, JSON.stringify(l)); localStorage.removeItem(ANTES); } } catch { /* no había nada que pasar */ }
	try { const g = localStorage.getItem(CLAVE); if (g) est = limpia(JSON.parse(g)); } catch { /* se parte de fábrica */ }
	const pasado: string[] = []; let ultimo = JSON.stringify(est);
	const gesto: Record<string, number> = Object.fromEntries(GESTOS.map(([n]) => [n, 0])), vaG: Record<string, number> = { ...gesto, orgullo: 0.7 };
	let sin = 0; let m: Modelo | null = null, fis: Fisica | null = null, viento = 0, giro = 0.45, impulso = 0, calidad = 1, sucio = true, pose = 0, vista = 0, ronda = -1, vivo = true, cuadro = 0, parp = 2.5, parpK = 0;

	// ── cámara ──
	const cam = { g: 0, a: 0.04, d: 0.90, z: 1.55, x: 0 }, va = { ...cam }, ENC = { cara: { d: 0.88, z: 1.55 }, medio: { d: 1.95, z: 1.25 }, entero: { d: 3.9, z: 0.86 } } as const;
	const encuadra = (k: keyof typeof ENC) => { va.d = ENC[k].d; va.z = ENC[k].z + (m ? m.piv[17] - m.piv0[17] : 0) * (k === "entero" ? 0.5 : 1); };
	const dedos = new Map<number, [number, number]>(); let sep = 0, tMovio = 0;
	const baja = (e: PointerEvent) => { if ((e.target as HTMLElement).closest("button")) return; marco.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); sep = 0; };
	const mueve = (e: PointerEvent) => {
		const p = dedos.get(e.pointerId); if (!p) return;
		tMovio = performance.now(); const dx = e.clientX - p[0], dy = e.clientY - p[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
		if (dedos.size === 1 && !e.shiftKey && e.buttons !== 2) { giro += dx * 0.0085; impulso = impulso * 0.6 + (dx * 0.0085) * 60 * 0.4; va.a = cam.a = Math.max(-0.5, Math.min(1.2, cam.a + dy * 0.006)); }
		else { const h = marco.clientHeight; va.z = cam.z = Math.max(0.05, Math.min(1.8, cam.z + (dy / h) * cam.d * 0.6 * (dedos.size > 1 ? 0.5 : 1))); if (dedos.size > 1) { const [a, b] = [...dedos.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (sep) va.d = cam.d = Math.max(0.28, Math.min(6, (cam.d * sep) / s)); sep = s; } }
	};
	const sube = (e: PointerEvent) => { if (performance.now() - tMovio > 70) impulso = 0; dedos.delete(e.pointerId); sep = 0; };
	const rueda = (e: WheelEvent) => { e.preventDefault(); va.d = Math.max(0.28, Math.min(6, va.d * Math.exp(e.deltaY * 0.0012))); };
	marco.addEventListener("pointerdown", baja); marco.addEventListener("pointermove", mueve); marco.addEventListener("pointerup", sube); marco.addEventListener("pointercancel", sube); marco.addEventListener("wheel", rueda, { passive: false }); marco.addEventListener("contextmenu", (e) => e.preventDefault());

	// ── controles ──
	const llena = (i: HTMLInputElement) => ((+i.value - +i.min) / (+i.max - +i.min)) * 100;
	const pinta = () => {
		zona.querySelectorAll<HTMLInputElement>("input[data-b]").forEach((i) => { const n = i.dataset.b!, v = est.barras[n]; i.value = String(aLugar(n, v)); i.style.setProperty("--v", `${llena(i)}%`); (i.previousElementSibling as HTMLOutputElement).value = String(v); });
		zona.querySelectorAll<HTMLInputElement>("input[data-ci]").forEach((i) => { i.value = est.colores[i.dataset.ci!]; });
		zona.querySelectorAll<HTMLElement>("button[data-c]").forEach((b) => b.setAttribute("aria-pressed", String(est.colores[b.dataset.c!] === b.dataset.v)));
	};
	const pintaG = () => zona.querySelectorAll<HTMLInputElement>("input[data-g]").forEach((i) => { const v = Math.round(vaG[i.dataset.g!] * 100); i.value = String(v); i.style.setProperty("--v", `${v}%`); (i.previousElementSibling as HTMLOutputElement).value = String(v); });
	const guarda = () => { const s = JSON.stringify(est); if (s === ultimo) return; pasado.push(ultimo); if (pasado.length > 60) pasado.shift(); ultimo = s; de<HTMLButtonElement>("[data-a=deshacer]").disabled = false; try { localStorage.setItem(CLAVE, s); } catch { /* sin espacio */ } };
	const pon = (e: Estado) => { est = e; sucio = true; pinta(); guarda(); };
	let dicho = 0; const di = (t: string) => { aviso.textContent = t; clearTimeout(dicho); dicho = window.setTimeout(() => { aviso.textContent = ""; }, 2600); };
	const json = () => JSON.stringify({ programa: "newser", version: 1, personaje: "ella", ...est } satisfies Guardado);
	const dlg = de<HTMLDialogElement>("dialog"), caja = dlg.querySelector("textarea")!, mal = dlg.querySelector("p")!, usar = dlg.querySelector<HTMLButtonElement>("[value=si]")!;
	const abre = (t: string, v: string, pega: boolean) => { dlg.querySelector("h2")!.textContent = t; caja.value = v; caja.readOnly = !pega; usar.hidden = !pega; mal.textContent = ""; dlg.showModal(); if (!pega) caja.select(); };
	usar.addEventListener("click", (e) => { try { pon(limpia(JSON.parse(caja.value))); di("Personaje cargado"); } catch { e.preventDefault(); mal.textContent = "Ese texto no es un personaje de Newser. Copia el JSON completo, desde { hasta }."; } });
	// ── modelos guardados en este aparato ──
	type Ficha = { nombre: string; fecha: number; est: Estado };
	const leeM = (): Ficha[] => { try { const l = JSON.parse(localStorage.getItem(MODELOS) ?? "[]"); return Array.isArray(l) ? l.flatMap((f) => { try { return [{ nombre: String(f.nombre).slice(0, 40), fecha: Number(f.fecha) || 0, est: limpia(f.est) }]; } catch { return []; } }) : []; } catch { return []; } };
	const ponM = (l: Ficha[]) => { try { localStorage.setItem(MODELOS, JSON.stringify(l)); } catch { di("No queda espacio para guardar. Copia el JSON."); } listaM(); };
	const listaM = () => {
		const u = de(".nw-modelos"), l = leeM(); u.replaceChildren();
		if (!l.length) { const p = document.createElement("li"); p.className = "nw-vacio"; p.textContent = "Todavía no guardas ninguno. Ponle nombre al que tienes en pantalla y toca Guardar."; u.append(p); return; }
		l.forEach((f, i) => { const li = document.createElement("li"), a = document.createElement("button"), c = document.createElement("small"), b = document.createElement("button"); a.textContent = f.nombre; c.textContent = new Date(f.fecha).toLocaleDateString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); a.append(c); a.dataset.abre = String(i); b.textContent = "Borrar"; b.dataset.borra = String(i); b.setAttribute("aria-label", `Borrar ${f.nombre}`); li.append(a, b); u.append(li); });
	};
	let borrado: { i: number; t: number } | null = null; const nombre = de<HTMLInputElement>(".nw-guardar input");
	de(".nw-guardar").addEventListener("submit", (e) => { e.preventDefault(); const n = nombre.value.trim(); if (!n) { nombre.focus(); di("Escribe un nombre para guardarlo"); return; } const l = leeM(), i = l.findIndex((f) => f.nombre.toLowerCase() === n.toLowerCase()), f = { nombre: n, fecha: Date.now(), est: structuredClone(est) }; if (i >= 0) l[i] = f; else l.unshift(f); ponM(l); nombre.blur(); di(i >= 0 ? `${n} actualizado` : `${n} guardado`); });
	// ── de una foto a las barras ──
	const PUNTOS = FABRICA.puntos as Record<string, number>, fotos: { frente: Foto | null; perfil: Foto | null } = { frente: null, perfil: null }, archivo = de<HTMLInputElement>(".nw-subir input[type=file]"), permiso = de<HTMLInputElement>(".nw-permiso input"), mini = de<HTMLButtonElement>(".nw-mini"); let cual: "frente" | "perfil" = "frente";
	const partida = () => Object.fromEntries(Object.entries({ ...est.barras, ...Object.fromEntries(Object.entries(deFabrica().barras).filter(([n]) => !n.startsWith("a_"))) }).map(([n, v]) => [n, v / 100]));
	const pintaF = () => { zona.querySelectorAll<HTMLButtonElement>("[data-s=frente],[data-s=perfil]").forEach((b) => { b.disabled = !permiso.checked || (b.dataset.s === "perfil" && !fotos.frente?.marcas); }); de(".nw-hecho").hidden = !fotos.frente?.marcas; de("[data-s=corrige-p]").hidden = !fotos.perfil?.marcas; mini.hidden = !fotos.frente?.marcas; const f = fotos.frente; if (f?.marcas) { const q = f.marcas, x = (q.b2L[0] + q.b2R[0]) / 2, h = (q.menton[1] - q.pelo[1]) * 1.45, y = (q.menton[1] + q.pelo[1]) / 2 - h * 0.04, w = (h * 180) / 220, c = mini.firstElementChild as HTMLCanvasElement; c.getContext("2d")!.drawImage(f.img, x - w / 2, y - h / 2, w, h, 0, 0, 180, 220); } };
	let media: Awaited<ReturnType<typeof mediaHumana>> | null = null;
	const aplicaFoto = async (conColor: boolean) => { try { media ??= await mediaHumana(RED); } catch { di("No se pudo cargar el reconocedor. Revisa la conexión."); return; } if (!m || !fotos.frente?.marcas) return; const t: Toma[] = [{ marcas: fotos.frente.marcas, perfil: false }]; if (fotos.perfil?.marcas) t.push({ marcas: fotos.perfil.marcas, perfil: true }); const r = calza(m, PUNTOS, t, partida(), PISO, TECHO, media); if (op.prueba) console.log(`error ${r.error.toFixed(2)} mm`); const e: Estado = { barras: { ...est.barras }, colores: { ...est.colores } }; for (const [n, v] of Object.entries(r.valores)) e.barras[n] = Math.max(PISO[n], Math.min(TECHO[n], Math.round(v * 100))); if (conColor) { Object.assign(e.colores, coloresDe(fotos.frente.img, fotos.frente.marcas)); e.barras.a_labial = 85; e.barras.a_rubor = 25; e.barras.a_sombra = 15; } pon(e); encuadra("cara"); giro = 0; impulso = 0; di(r.error < 3.2 ? "Cara lista. Retócala con las barras." : "Cara lista, pero algunos puntos no calzan. Corrígelos si no se parece."); return r.error; };
	const RED = "/newser/rostro.nws?v=cc9e7003";
	const edita = async (k: "frente" | "perfil", nueva: boolean) => { const f = fotos[k]; if (!m || !f) return; if (k === "frente" && nueva && !f.marcas) { const e = document.createElement("div"); e.className = "nw-foto nw-espera"; e.innerHTML = '<p role="status">Buscando la cara…</p>'; zona.append(e); await new Promise((r) => setTimeout(r, 40)); try { f.marcas = (await busca(f.img, RED))?.marcas ?? null; } catch (x) { console.error(x); } e.remove(); } const q = await marcaFoto(zona, m, PUNTOS, partida(), f, k === "perfil", RED); if (q) f.marcas = q; else if (nueva) fotos[k] = null; pintaF(); if (q) { di("Buscando la cara…"); setTimeout(() => aplicaFoto(k === "frente" && nueva), 60); } };
	permiso.addEventListener("change", pintaF); mini.addEventListener("click", () => edita("frente", false));
	archivo.addEventListener("change", async () => { const f = archivo.files?.[0]; archivo.value = ""; if (!f) return; try { fotos[cual] = { img: await abreArchivo(f), marcas: null }; } catch { di("No se pudo abrir esa imagen. Prueba con otra."); return; } await edita(cual, true); });
	const marca = (s: string, b: HTMLElement) => zona.querySelectorAll(s).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
	const deja = () => { ronda = -1; de("[data-a=ronda]").setAttribute("aria-pressed", "false"); };
	const toca = (e: MouseEvent) => {
		const b = (e.target as HTMLElement).closest<HTMLElement>("button"); if (!b || b.closest(".nw-foto")) return; const d = b.dataset;
		if (d.h) { const h = +d.h; zona.querySelectorAll("[role=tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); zona.querySelectorAll<HTMLElement>("[data-hoja]").forEach((x) => { x.hidden = +x.dataset.hoja! !== h; }); de(".nw-hojas").scrollTop = 0; b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); const g = hojas[h]; if (g === "Cuerpo") encuadra("medio"); else if (g === "Brazos y piernas" || g === "Poses" || g === "Modelos") encuadra("entero"); else if (g === "Gestos" || (h < grupos.length && g !== "Vista")) encuadra("cara"); }
		else if (d.q) { sin ^= +d.q; if (m) contorno(m, !(sin & 1)); b.setAttribute("aria-pressed", String(!(sin & +d.q))); }
		else if (d.s === "frente" || d.s === "perfil") { cual = d.s; archivo.click(); }
		else if (d.s === "corrige") edita("frente", false);
		else if (d.s === "corrige-p") edita("perfil", false);
		else if (d.s === "borra") { fotos.frente = fotos.perfil = null; pintaF(); di("Foto quitada. La cara queda como está."); }
		else if (d.gota) { const f = fotos.frente; if (m && f) marcaFoto(zona, m, PUNTOS, {}, f, false, RED, (c) => { est.colores[d.gota!] = `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * ({ piel: 0.86, labio: 0.76, ceja: 0.66 }[d.gota!] ?? 0.9)).toString(16).padStart(2, "0")).join("")}`; pinta(); guarda(); }); }
		else if (d.abre) { const f = leeM()[+d.abre]; if (f) { pon(structuredClone(f.est)); nombre.value = f.nombre; di(`${f.nombre} abierto`); } }
		else if (d.borra) { const i = +d.borra; if (borrado?.i === i && Date.now() - borrado.t < 4000) { const l = leeM(); l.splice(i, 1); borrado = null; ponM(l); } else { borrado = { i, t: Date.now() }; b.textContent = "¿Borrar?"; setTimeout(() => { if (b.isConnected) b.textContent = "Borrar"; }, 4000); } }
		else if (d.c) { est.colores[d.c] = d.v!; pinta(); guarda(); }
		else if (d.p) { pose = +d.p; marca("[data-p]", b); }
		else if (d.v3) { vista = +d.v3; marca("[data-v3]", b); }
		else if (d.e) encuadra(d.e as keyof typeof ENC);
		else if (d.a === "salir") op.salir();
		else if (d.a === "deshacer") { const s = pasado.pop(); if (s) { est = limpia(JSON.parse(s)); ultimo = s; sucio = true; pinta(); try { localStorage.setItem(CLAVE, s); } catch { /* sin espacio */ } } (b as HTMLButtonElement).disabled = !pasado.length; }
		else if (d.a === "solo") { const s = zona.toggleAttribute("data-solo"); b.textContent = s ? "Volver a editar" : "Solo ver"; }
		else if (d.a === "ronda") { if (ronda >= 0) deja(); else ronda = 0; b.setAttribute("aria-pressed", String(ronda >= 0)); }
		else if (d.a === "sin-gesto") { deja(); for (const n in vaG) vaG[n] = 0; pintaG(); }
		else if (d.a === "fabrica") { pon(deFabrica()); di("De vuelta a fábrica. Puedes deshacerlo."); }
		else if (d.a === "pegar") abre("Pegar un personaje", "", true);
		else if (d.a === "copiar") { const s = json(); if (navigator.clipboard) navigator.clipboard.writeText(s).then(() => di("JSON copiado"), () => abre("Copia este texto", s, false)); else abre("Copia este texto", s, false); }
	};
	const vuelve = (e: Event) => { const o = e.target as HTMLElement, i = o.nextElementSibling as HTMLInputElement | null; if (o.tagName !== "OUTPUT" || !i?.dataset.b) return; e.preventDefault(); est.barras[i.dataset.b] = deFabrica().barras[i.dataset.b]; sucio = true; pinta(); guarda(); };
	zona.addEventListener("click", vuelve);
	const escribe = (e: Event) => { const i = e.target as HTMLInputElement, d = i.dataset; if (d.b) { const v = aValor(d.b, +i.value); est.barras[d.b] = v; i.style.setProperty("--v", `${llena(i)}%`); (i.previousElementSibling as HTMLOutputElement).value = String(v); if (!d.b.startsWith("a_")) sucio = true; } else if (d.w) { viento = +i.value / 100 * 5; i.style.setProperty("--v", `${i.value}%`); (i.previousElementSibling as HTMLOutputElement).value = i.value; } else if (d.g) { deja(); vaG[d.g] = +i.value / 100; pintaG(); } else if (d.ci) { est.colores[d.ci] = i.value; pinta(); } };
	zona.addEventListener("click", toca); zona.addEventListener("input", escribe); zona.addEventListener("change", guarda); pinta(); pintaG(); listaM();

	// ── dibujo ──
	const prog = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) ?? "sombreador"); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) ?? "programa"); const u: Record<string, WebGLUniformLocation> = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i)!.name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, k)!; } return { p, u }; };
	const pF = prog(V_FIGURA, F_FIGURA), pP = prog(V_PISO, F_PISO), pL = prog(V_LINEA, F_LINEA), pM = prog(V_FIGURA, F_MALLA), TS = 2048;
	const ts = gl.createTexture()!, fs = gl.createFramebuffer()!; gl.bindTexture(gl.TEXTURE_2D, ts); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TS, TS); for (const [k, x] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
	gl.bindFramebuffer(gl.FRAMEBUFFER, fs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, ts, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	const tPelo = gl.createTexture()!; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tPelo); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, NUDOS, GRUPOS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.activeTexture(gl.TEXTURE0);
	const vF = gl.createVertexArray()!, vP = gl.createVertexArray()!, vL = gl.createVertexArray()!, bPos = gl.createBuffer()!, bNor = gl.createBuffer()!, bIdx = gl.createBuffer()!, bLin = gl.createBuffer()!, bMal = gl.createBuffer()!; let nMal = 0;
	gl.bindVertexArray(vP); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.bindVertexArray(vL); gl.bindBuffer(gl.ARRAY_BUFFER, bLin); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
	const monta = (o: Modelo) => {
		gl.bindVertexArray(vF); gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferData(gl.ARRAY_BUFFER, o.pos, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bNor); gl.bufferData(gl.ARRAY_BUFFER, o.normal, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, true, 0, 0);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, o.crudo, gl.STATIC_DRAW); for (const k of [1, 3, 4, 5, 6]) gl.enableVertexAttribArray(k); gl.vertexAttribIPointer(1, 2, gl.UNSIGNED_BYTE, 28, 6); gl.vertexAttribPointer(3, 2, gl.SHORT, true, 28, 12); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, 28, 16); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, 28, 20); gl.vertexAttribPointer(6, 4, gl.UNSIGNED_BYTE, true, 28, 24);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, o.indices, gl.STATIC_DRAW); gl.bindVertexArray(null);
	};
	const malla = (o: Modelo) => { if (nMal) return; const v = new Set<number>(), x = o.indices; for (let t = 0; t < x.length; t += 3) for (let k = 0; k < 3; k++) { const a = x[t + k], b = x[t + ((k + 1) % 3)]; v.add(Math.min(a, b) * 65536 + Math.max(a, b)); } const l = new Uint16Array(v.size * 2); let i = 0; for (const q of v) { l[i++] = Math.floor(q / 65536); l[i++] = q % 65536; } nMal = l.length; gl.bindVertexArray(vF); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bMal); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, l, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); };
	const mul = (a: number[], b: number[]) => { const r = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) for (let k = 0; k < 4; k++) r[c * 4 + f] += a[k * 4 + f] * b[c * 4 + k]; return r; };
	const mira = (o: number[], t: number[]) => { const z = o.map((x, i) => x - t[i]), lz = Math.hypot(...z); z.forEach((_, i) => { z[i] /= lz; }); const x = [-z[1], z[0], 0], lx = Math.hypot(...x) || 1; x.forEach((_, i) => { x[i] /= lx; }); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], p = (a: number[]) => -(a[0] * o[0] + a[1] * o[1] + a[2] * o[2]); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, p(x), p(y), p(z), 1]; };
	const H = new Float32Array(HUESOS * 12), FONDO = [0.030, 0.034, 0.042];
	const luz = (o: Modelo) => { const cz = va.d < 1.3 ? o.piv[17] + 0.02 : 0.88, e = va.d < 1.3 ? 0.42 : 1.02, V = mira([-0.42 * 3, -3, cz + 0.62 * 3], [0, 0, cz]); return mul([1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -2 / 5, 0, 0, 0, -1.2, 1], V); };
	let t0 = 0, reloj = 0, subidas = 0, medido: number[] = [];
	const avanza = (dt: number) => {
		if (!m) return; reloj += dt; const s = 1 - Math.exp(-dt * 9); cam.d += (va.d - cam.d) * s; cam.z += (va.z - cam.z) * s;
		if (ronda >= 0) { ronda += dt; const i = Math.floor(ronda / 2.2) % GESTOS.length, f = (ronda / 2.2) % 1; GESTOS.forEach(([n], k) => { vaG[n] = k === i && f < 0.72 ? 1 : 0; }); pintaG(); }
		parp -= dt; if (parp < 0) { parpK += dt / 0.20; if (parpK >= 1) { parpK = 0; parp = 2 + Math.random() * 3.5; } }
		let mov = sucio; for (const n in gesto) { const d = vaG[n] - gesto[n]; if (Math.abs(d) > 0.002) { gesto[n] += d * (1 - Math.exp(-dt * 11)); mov = true; } else if (d) { gesto[n] = vaG[n]; mov = true; } }
		const cierra = Math.max(gesto.cierra, parpK > 0 ? Math.sin(parpK * Math.PI) : 0); if (cierra !== antes) { mov = true; antes = cierra; }
		if (mov) { if (sucio) moldea(m, Object.fromEntries(Object.entries(est.barras).map(([n, v]) => [n, v / 100]))); const g: Record<string, number> = {}; for (const n in gesto) g[`g_${n}`] = n === "cierra" ? cierra * (1 + 0.0022 * est.barras.ojo_tamano) * (1 + 0.0032 * est.barras.ojo_apertura) * 1.14 : gesto[n]; gesticula(m, g, sucio); if (sucio) { fis?.prepara(); contorno(m, !(sin & 1)); } sucio = false; gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.pos); gl.bindBuffer(gl.ARRAY_BUFFER, bNor); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.normal); }
		if (!dedos.size) { giro += impulso * dt; impulso *= Math.exp(-dt * 2.6); }
		arma(m, pose, reloj, dt, H); const cg = Math.cos(giro), sg = Math.sin(giro);
		for (let h = 0; h < HUESOS; h++) for (let c = 0; c < 4; c++) { const a = H[h * 12 + c], b = H[h * 12 + 4 + c]; H[h * 12 + c] = cg * a - sg * b; H[h * 12 + 4 + c] = sg * a + cg * b; }
		if (fis) { fis.paso(dt, reloj, H, viento); gl.bindBuffer(gl.ARRAY_BUFFER, bPos); gl.bufferSubData(gl.ARRAY_BUFFER, fis.ini * 12, fis.falda); gl.bindBuffer(gl.ARRAY_BUFFER, bNor); gl.bufferSubData(gl.ARRAY_BUFFER, fis.ini * 4, fis.normal); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tPelo); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NUDOS, GRUPOS, gl.RGBA, gl.FLOAT, fis.corre); }
	};
	let antes = 0, vista3: number[] = [];
	const dibuja = () => {
		if (!m) return; const dpr = Math.max(1, Math.min(Math.max(window.devicePixelRatio || 1, 2), Math.sqrt(4.2e6 / Math.max(1, marco.clientWidth * marco.clientHeight))) * calidad), w = Math.round(marco.clientWidth * dpr), h = Math.round(marco.clientHeight * dpr); if (!w || !h) return; if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
		const lz = luz(m), fov = 0.50, f = 1 / Math.tan(fov / 2) * Math.min(1, w / h < 0.62 ? (w / h) / 0.62 : 1), N = 0.05, F = 12, x = H[5 * 12] * m.piv[15] + H[5 * 12 + 1] * m.piv[16] + H[5 * 12 + 2] * m.piv[17] + H[5 * 12 + 3], cerca = Math.max(0, Math.min(1, (2.4 - cam.d) / 1.2)), y = H[5 * 12 + 4] * m.piv[15] + H[5 * 12 + 5] * m.piv[16] + H[5 * 12 + 6] * m.piv[17] + H[5 * 12 + 7];
		const ob = [x * cerca, (y - 0.02) * cerca, cam.z + (H[5 * 12 + 11] + H[5 * 12 + 8] * m.piv[15] + H[5 * 12 + 9] * m.piv[16] + H[5 * 12 + 10] * m.piv[17] - m.piv[17]) * cerca], o = [ob[0] + Math.sin(cam.g) * Math.cos(cam.a) * cam.d, ob[1] - Math.cos(cam.g) * Math.cos(cam.a) * cam.d, Math.max(0.03, ob[2] + Math.sin(cam.a) * cam.d)], vp = mul([f / (w / h), 0, 0, 0, 0, f, 0, 0, 0, 0, -(F + N) / (F - N), -1, 0, 0, (-2 * F * N) / (F - N), 0], mira(o, ob));
		if (op.prueba) vista3 = vp;
		const col = (u: Record<string, WebGLUniformLocation>) => { for (const [k] of COLORES) { const n = `u${k[0].toUpperCase()}${k.slice(1)}`; if (u[n]) gl.uniform3fv(u[n], lineal(est.colores[k])); } if (u.uFondo) gl.uniform3fv(u.uFondo, FONDO); if (u.uA) gl.uniform1fv(u.uA, ASPECTO.map(([n]) => est.barras[n] / 100)); };
		gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(pF.p); const u = pF.u; gl.uniform4fv(u.uH, H); gl.uniformMatrix4fv(u.uLuz, false, lz); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform3fv(u.uCam, o); gl.uniform1i(u.uPelo2, 1); gl.uniform1f(u.uSuave, va.d < 1.3 ? 0.0060 : 0.0030); gl.uniform1i(u.uVista, vista); gl.uniform1i(u.uSin, sin); gl.uniform1i(u.uSombra, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tPelo); col(u); gl.bindVertexArray(vF); gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fs); gl.viewport(0, 0, TS, TS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.uniform1i(u.uPaso, 1); gl.drawElements(gl.TRIANGLES, m.indices.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.POLYGON_OFFSET_FILL);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, ts); gl.viewport(0, 0, w, h); const fo = FONDO.map((c) => { let q = c * 0.86; q = (q * (2.51 * q + 0.03)) / (q * (2.43 * q + 0.59) + 0.14); return q ** (1 / 2.2); }); gl.clearColor(fo[0], fo[1], fo[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		const piso = () => { gl.useProgram(pP.p); gl.uniformMatrix4fv(pP.u.uVP, false, vp); gl.uniformMatrix4fv(pP.u.uLuz, false, lz); gl.uniform1i(pP.u.uSombra, 0); gl.uniform1f(pP.u.uSuave, 0.0045); col(pP.u); gl.bindVertexArray(vP); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
		if (vista < 3) { gl.uniform1i(u.uPaso, 0); if (vista === 2) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); } gl.drawElements(gl.TRIANGLES, m.opacos, gl.UNSIGNED_SHORT, 0); if (vista !== 2) gl.drawElements(gl.TRIANGLES, m.indices.length - m.opacos, gl.UNSIGNED_SHORT, m.opacos * 2); gl.disable(gl.POLYGON_OFFSET_FILL); }
		else { gl.uniform1i(u.uPaso, 0); gl.drawElements(gl.TRIANGLES, m.opacos, gl.UNSIGNED_SHORT, 0); }
		if (vista === 2) { malla(m); gl.useProgram(pM.p); gl.uniform4fv(pM.u.uH, H); gl.uniformMatrix4fv(pM.u.uVP, false, vp); gl.uniform1i(pM.u.uPaso, 0); gl.uniform1i(pM.u.uPelo2, 1); gl.uniform1i(pM.u.uSin, sin); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bMal); gl.drawElements(gl.LINES, nMal, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bIdx); gl.disable(gl.BLEND); }
		piso();
		if (vista < 2) { gl.useProgram(pF.p); gl.bindVertexArray(vF); gl.uniform1i(u.uPaso, 2); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, m.indices.length - m.opacos, gl.UNSIGNED_SHORT, m.opacos * 2); gl.depthMask(true); gl.disable(gl.BLEND); }
		if (vista === 3) { const l = lineas(m.piv, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(pL.p); gl.uniformMatrix4fv(pL.u.uVP, false, vp); gl.uniform4f(pL.u.uC, 0.98, 0.78, 0.42, 1); gl.bindVertexArray(vL); gl.bindBuffer(gl.ARRAY_BUFFER, bLin); gl.bufferData(gl.ARRAY_BUFFER, l, gl.DYNAMIC_DRAW); gl.drawArrays(gl.LINES, 0, l.length / 3); }
		gl.bindVertexArray(null);
	};
	const ciclo = (t: number) => { if (!vivo) return; cuadro = requestAnimationFrame(ciclo); const dt = Math.min(0.05, (t - t0) / 1000 || 0.016); t0 = t; medido.push(dt); if (medido.length >= 90) { const o = medido.sort((a, b) => a - b)[45]; if (o > 0.0195 && calidad > 0.55) calidad = Math.max(0.55, calidad * 0.88); else if (o < 0.0172 && calidad < 1 && subidas < 2) { calidad = Math.min(1, calidad * 1.08); subidas++; } zona.dataset.cuadros = String(Math.round(1 / o)); medido = []; } avanza(dt); dibuja(); };
	encuadra("cara");
	const URL_ = "/newser/ella.nws?v=568eec73";
	trae(URL_, [...BARRAS.map((b) => b[0]), ...GESTOS.map((g) => `g_${g[0]}`)]).then((o) => { if (!vivo) return; m = o; fis = new Fisica(o); monta(o); aviso.textContent = ""; zona.dataset.listo = "1"; if (op.prueba) op.prueba({ avanza, dibuja, cam, va, est, vaG, pose: (i: number) => { pose = i; }, vista: (i: number) => { vista = i; }, gira: (x: number) => { giro = x; impulso = 0; }, lanza: (x: number) => { impulso = x; }, sopla: (x: number) => { viento = x; }, sin: (x: number) => { sin = x; if (m) contorno(m, !(sin & 1)); }, foto: (c: HTMLCanvasElement, q: Foto["marcas"], p?: Foto["marcas"]) => { fotos.frente = { img: c, marcas: q }; fotos.perfil = p ? { img: c, marcas: p } : null; pintaF(); return aplicaFoto(true); }, puntos: PUNTOS, busca, RED, enFoto: (n: string) => { const i = PUNTOS[n], c = o.crudo, w = [0, 0, 0]; for (let k = 0; k < 4; k++) { const a = c[i * 28 + 20 + k] / 255, h = c[i * 28 + 16 + k] * 12; for (let f = 0; f < 3; f++) w[f] += a * (H[h + f * 4] * o.forma[i * 3] + H[h + f * 4 + 1] * o.forma[i * 3 + 1] + H[h + f * 4 + 2] * o.forma[i * 3 + 2] + H[h + f * 4 + 3]); } const v = vista3, q = v[3] * w[0] + v[7] * w[1] + v[11] * w[2] + v[15]; return [((v[0] * w[0] + v[4] * w[1] + v[8] * w[2] + v[12]) / q / 2 + 0.5) * lienzo.width, (0.5 - (v[1] * w[0] + v[5] * w[1] + v[9] * w[2] + v[13]) / q / 2) * lienzo.height]; }, saca: () => { dibuja(); const c = document.createElement("canvas"); c.width = lienzo.width; c.height = lienzo.height; c.getContext("2d", { willReadFrequently: true })!.drawImage(lienzo, 0, 0); return c; }, calidad: (x: number) => { calidad = x; }, pinta: (v: Record<string, number>, c?: Record<string, string>) => { Object.assign(est.barras, v); Object.assign(est.colores, c ?? {}); sucio = true; }, fis, m: o }); else cuadro = requestAnimationFrame(ciclo); }, (e) => { console.error(e); aviso.textContent = "No se pudo cargar el modelo. Revisa la conexión y recarga la página."; });
	return () => { vivo = false; cancelAnimationFrame(cuadro); gl.getExtension("WEBGL_lose_context")?.loseContext(); zona.innerHTML = ""; };
}
