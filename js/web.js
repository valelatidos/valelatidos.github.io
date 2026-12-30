// Vale Latidos — web para clientes.
// Lee los productos que la app sube a la colección "catalogo" y las fotos grandes de "fotos".
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getFirestore, collection, doc, getDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { CONFIG } from "./config.js?v=28";

const db = getFirestore(initializeApp(firebaseConfig));
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => "$ " + Math.round(+n || 0).toLocaleString("es-AR");
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const esUnica = (n) => /^(unico|modelo unico)?$/.test(norm(n));
const icoFoto = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>';
const icoMas = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const icoFlecha = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

let productos = [], cargado = false;
let fotosCat = new Map();
// Mismo nombre corto que usa la app para las fotos de categorías (Lencería → lenceria).
const slugCat = (c) => String(c).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const S = { cat: "", q: "", orden: "rel", sub: "", subDe: "" };

/* ---------------- Fotos ---------------- */
const pos = (im) => { const x = im?.x ?? 50, y = im?.y ?? 50, z = im?.z ?? 1; return `object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%`; };
const okImg = (s) => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(s);
const fotos = new Map(); // id -> Promise<dataURL|null>
function fotoGrande(id, docId = id) {
  if (!fotos.has(id)) fotos.set(id, getDoc(doc(db, "fotos", docId)).then((d) => { const s = d.data()?.data; return okImg(s) ? s : null; }).catch(() => null));
  return fotos.get(id);
}
// Primero se ve la miniatura borrosa y, cuando la tarjeta aparece en pantalla, se carga la foto grande.
const obs = "IntersectionObserver" in window ? new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting) { obs.unobserve(e.target); cargarGrande(e.target); }
}, { rootMargin: "300px 0px" }) : null;
function cargarGrande(img) {
  fotoGrande(img.dataset.id).then((s) => { if (s && img.isConnected) { const n = new Image(); n.onload = () => { img.src = s; img.classList.remove("baja"); }; n.src = s; } });
}
const imgProd = (p) => okImg(p.imagen?.thumb)
  ? `<img class="baja" src="${p.imagen.thumb}" data-id="${esc(p.id)}" alt="${esc(p.nombre)}" style="${pos(p.imagen)}" decoding="async">`
  : `<span class="sin">${icoFoto}</span>`;

/* ---------------- Datos ---------------- */
const stockDe = (p) => (p.variantes || []).reduce((a, v) => a + (+v.stock || 0), 0);
// "Últimas unidades" solo cuando de verdad se está terminando: aviso explícito,
// o quedan 2 o menos y algún modelo ya se agotó. Una pieza única no lleva el cartel.
const ultimas = (p, st) => p.ultimas === true || (st > 0 && st <= 2 && (p.variantes || []).some((v) => (+v.stock || 0) <= 0));
const catDe = (p) => (p.categoria || "").trim() || "Otros";
const esPropia = (p) => (CONFIG.propias || []).some((c) => norm(c) === norm(catDe(p)));
const ts = (p) => { const a = p.actualizado; const n = a?.seconds ?? (a?.toMillis ? a.toMillis() / 1000 : 0); return +n || 0; };

onSnapshot(collection(db, "catalogo"), (snap) => {
  // Las fotos de categorías que sube la app vienen como "_cat-<nombre>"; el resto son productos.
  fotosCat = new Map(snap.docs.filter((d) => d.id.startsWith("_cat-") && /^data:image\/(jpeg|png|webp);base64,/.test(d.data()?.data || "")).map((d) => [d.id.slice(5), d.data()]));
  aplicarWeb(snap.docs.find((d) => d.id === "_web")?.data() || null);
  productos = snap.docs.filter((d) => !d.id.startsWith("_")).map((d) => ({ id: d.id, ...d.data() })).filter((p) => (p.variantes || []).length);
  cargado = true;
  pintarCats(); pintarChips(); pintarGrilla(); pintarCarro();
}, () => {
  cargado = true;
  $("grilla").innerHTML = '<div class="vacio"><b>No pudimos cargar los productos</b>Revisá tu conexión y volvé a abrir la página.</div>';
});

/* ---------------- Portada ---------------- */
// El botón flotante de WhatsApp aparece recién al bajar de la portada.
if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => document.body.classList.toggle("en-hero", e.intersectionRatio > 0.35), { threshold: [0, 0.35, 1] }).observe(document.getElementById("inicio"));
// En el celular, el botón de WhatsApp se corre mientras se ve el botón "Ver mi pedido", para no taparlo.
if ("IntersectionObserver" in window && $("btnVerPedido")) new IntersectionObserver(([e]) => document.body.classList.toggle("cta-visible", e.isIntersecting), { rootMargin: "0px 0px -0px 0px" }).observe($("btnVerPedido"));
// Busca el producto de la app que corresponde a una pieza: nombre igual, después uno que
// tenga todas sus palabras y, si no, uno que empiece igual (por ejemplo "Mochila …").
function productoPorNombre(nombre) {
  const q = norm(nombre); if (!q) return null;
  const pal = q.split(/\s+/);
  return productos.find((x) => norm(x.nombre) === q)
    || productos.find((x) => pal.every((w) => norm(x.nombre).includes(w))) || null;
}
// Abre la ficha del producto; si todavía no está en la web, muestra el catálogo filtrado.
function abrirPieza(nombre) {
  const p = productoPorNombre(nombre);
  if (p) { abrirFicha(p.id); return; }
  const pal = norm(nombre).split(/\s+/)[0] || "";
  $("q").value = $("qCab").value = pal; S.q = pal; S.cat = ""; pintarChips(); pintarGrilla();
  $("productos").scrollIntoView();
}
let P = { ...(CONFIG.portada || {}) };
function pintarPortada() {
  $("hEtq").textContent = P.etiqueta || ""; $("hTit").textContent = P.titulo || "Vale Latidos";
  $("hBtn").firstChild.textContent = (P.boton || "Explorar colección") + " ";
  $("hLead").textContent = P.texto || ""; $("hLead").hidden = !P.texto;
  $("hBtn2").textContent = P.boton2 || "Ver catálogo"; $("hBtn2").hidden = !P.boton2;

  if (P.foto) $("hImg").src = P.foto;
  $("hImg").alt = P.alt || "Pieza de tela hecha por Vale Latidos";
  $("hNombre").textContent = P.nombre || ""; $("hNombre").hidden = !P.nombre;
  $("hCard").setAttribute("aria-label", `Ver ${P.nombre || "la pieza"} y comprarla`);
  // Zona tocable sobre la pieza (en % de la foto)
  const Z = P.zona || { x: 48, y: 45, w: 27.5, h: 28 }, zona = $("hCard"), lz = $("hLienzo");
  Object.assign(zona.style, { left: Z.x + "%", top: Z.y + "%", width: Z.w + "%", height: Z.h + "%" });
  lz.style.transformOrigin = `${Z.x + Z.w / 2}% ${Z.y + Z.h / 2}%`;
  // Al tocar: zoom suave sobre la pieza y se abre su ficha para comprarla
  zona.onclick = () => {
    if (lz.classList.contains("zoom")) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    lz.classList.add("zoom");
    setTimeout(() => { abrirPieza(P.producto || P.nombre); setTimeout(() => lz.classList.remove("zoom"), 400); }, quieto ? 0 : 520);
  };
  zona.hidden = !(P.producto || P.nombre);
  encuadrarPortada();
}
new ResizeObserver(() => encuadrarPortada()).observe($("hMedia"));
$("hImg").addEventListener("load", () => encuadrarPortada());
// La foto cubre la portada sin deformarse y siempre deja a la vista la pieza
function encuadrarPortada() {
  const box = $("hMedia"), lz = $("hLienzo"), W = $("hImg").naturalWidth || 1344, H = $("hImg").naturalHeight || 756;
  const bw = box.clientWidth, bh = box.clientHeight; if (!bw || !bh) return;
  const k = Math.max(bw / W, bh / H), iw = W * k, ih = H * k;
  const fx = (P.foco?.x ?? 64) / 100, fy = (P.foco?.y ?? 55) / 100;
  const x = Math.min(0, Math.max(bw - iw, bw / 2 - fx * iw)), y = Math.min(0, Math.max(bh - ih, bh / 2 - fy * ih));
  Object.assign(lz.style, { width: iw + "px", height: ih + "px", left: x + "px", top: y + "px" });
}

/* ---------------- Hecho por Vale (colección de piezas de tela) ---------------- */
let CR = { ...(CONFIG.creaciones || {}) };
let PZ = (CR.piezas || []).filter((p) => p.foto);
function pintarCreaciones() {
  $("crEtq").textContent = CR.etiqueta || ""; $("tCr").textContent = CR.titulo || "Creaciones del Autor";
  $("crLead").textContent = CR.lead || ""; $("crTexto").textContent = CR.texto || "";
  $("crBtn").innerHTML = `${esc(CR.boton || "Conocer el proceso")} <span aria-hidden="true">→</span>`;
  $("crBtn").href = CR.enlace || `https://instagram.com/${encodeURIComponent(CONFIG.instagram || "valelatidos")}`;
  $("crBtn").hidden = !CR.boton;
  $("crPuntos").innerHTML = (CR.puntos || []).map((t) => `<li>${esc(t)}</li>`).join("");
  $("crGaleria").innerHTML = PZ.slice(0, 3).map((p, i) => `
    <${p.nombre ? "button" : "div"} class="cr-pz${i === 0 ? " grande" : ""}${p.nombre ? "" : " sin-link"}" data-pz="${i}" aria-label="${esc(p.titulo || p.nombre)}">
      <span class="cr-foto"${p.fondo ? ` style="background:${esc(p.fondo)}"` : ""}><img src="${esc(p.foto)}" alt="" loading="${i === 0 ? "eager" : "lazy"}" decoding="async"></span>
      <span class="cr-pie"><b>${esc(p.titulo || p.nombre)}</b>${p.detalle || p.sello ? `<span class="cr-meta">${p.sello ? `<em>${esc(p.sello)}</em>` : ""}${p.detalle ? `<small>${esc(p.detalle)}</small>` : ""}</span>` : ""}</span>
    </${p.nombre ? "button" : "div"}>`).join("");
}
// Abre la ficha de la pieza (como en la portada); "El taller" no es un producto.
$("crGaleria").onclick = (e) => {
  const b = e.target.closest("[data-pz]"); if (!b) return;
  const c = PZ[+b.dataset.pz]; if (c.nombre) abrirPieza(c.producto || c.nombre);
};

/* ---------------- Portada y Creaciones que Vale cambia desde la app ---------------- */
// La app guarda textos en catalogo/_web y fotos en fotos/_web-hero y fotos/_web-p0..p2.
// Si no hay nada guardado, se usa lo de config.js. Los lugares y el diseño no cambian.
const BASE_P = { ...(CONFIG.portada || {}) }, BASE_CR = JSON.parse(JSON.stringify(CONFIG.creaciones || {}));
let webClave = "sin-cargar";
let webMenu = null, webMenuCats = null; // orden del menú ☰ elegido en la app
// Las fotos de la portada pueden venir en partes (fotos/_web-hero, _web-hero-1, …): se unen acá.
const fotosWeb = new Map();
function fotoWeb(id, version) {
  if (!version) return Promise.resolve(null);
  const k = `${id}?${version}`;
  if (!fotosWeb.has(k)) fotosWeb.set(k, (async () => {
    const d0 = (await getDoc(doc(db, "fotos", id))).data(); if (!d0?.data) return null;
    const n = Math.max(1, Math.min(12, +d0.partes || 1)), resto = [];
    for (let i = 1; i < n; i++) resto.push(getDoc(doc(db, "fotos", `${id}-${i}`)).then((x) => x.data()?.data || ""));
    const s = d0.data + (await Promise.all(resto)).join("");
    return okImg(s) ? s : null;
  })().catch(() => null));
  return fotosWeb.get(k);
}
async function aplicarWeb(d) {
  const clave = d ? JSON.stringify({ ...d, actualizado: null }) : "";
  if (clave === webClave) return; webClave = clave;
  const p = d?.portada || {}, c = d?.creaciones || {}, txt = (x, def) => (typeof x === "string" ? x : def);
  const nP = { ...BASE_P };
  if (d) {
    for (const k of ["etiqueta", "titulo", "texto"]) nP[k] = txt(p[k], BASE_P[k]);
    if (typeof p.producto === "string") { nP.producto = p.producto; nP.nombre = p.producto; }
    if (p.punto && isFinite(p.punto.x) && isFinite(p.punto.y)) {
      const w = BASE_P.zona?.w ?? 27.5, h = BASE_P.zona?.h ?? 28;
      nP.zona = { x: p.punto.x - w / 2, y: p.punto.y - h / 2, w, h }; nP.foco = { x: p.punto.x, y: p.punto.y };
    }
  }
  const nCR = JSON.parse(JSON.stringify(BASE_CR));
  if (d) {
    for (const k of ["etiqueta", "titulo", "lead", "texto"]) nCR[k] = txt(c[k], BASE_CR[k]);
    if (Array.isArray(c.puntos)) nCR.puntos = c.puntos.map(String).filter((t) => t.trim());
    (nCR.piezas || []).forEach((z, i) => {
      const g = c.piezas?.[i]; if (!g) return;
      for (const k of ["titulo", "detalle", "sello"]) z[k] = txt(g[k], z[k]);
      if (typeof g.producto === "string") { z.producto = g.producto; z.nombre = g.producto; }
    });
  }
  const [hero, ...pz] = await Promise.all([fotoWeb("_web-hero", p.foto), ...(nCR.piezas || []).map((_, i) => fotoWeb(`_web-p${i}`, c.piezas?.[i]?.foto))]);
  if (clave !== webClave) return;
  if (hero) { nP.foto = hero; nP.alt = nP.producto ? `Foto de ${nP.producto}` : "Pieza de Vale Latidos"; }
  pz.forEach((f, i) => { if (f) nCR.piezas[i].foto = f; });
  P = nP; CR = nCR; PZ = (CR.piezas || []).filter((x) => x.foto);
  webMenu = Array.isArray(d?.menu) ? d.menu : null; webMenuCats = Array.isArray(d?.menuCats) ? d.menuCats : null;
  pintarPortada(); pintarCreaciones(); listaWeb();
}
// Mientras llega lo de la app, la portada y Creaciones esperan (como mucho 1,5 s) para no mostrar la versión vieja un instante.
let webLista = false;
function listaWeb() { if (webLista) return; webLista = true; document.body.classList.remove("web-espera"); }
document.body.classList.add("web-espera");
setTimeout(listaWeb, 2500);

/* ---------------- Categorías ---------------- */
function categorias() {
  // Las de config.js en su orden, más las que existan en la app y no estén ahí.
  const base = (CONFIG.categorias || []).map((c) => ({ ...c }));
  const conocidas = new Set(base.map((c) => norm(c.nombre)));
  for (const p of productos) if (!conocidas.has(norm(catDe(p)))) { conocidas.add(norm(catDe(p))); base.push({ nombre: catDe(p), texto: "", imagen: "", color: "#E8A592" }); }
  return base.map((c) => ({ ...c, n: productos.filter((p) => norm(catDe(p)) === norm(c.nombre)).length }));
}
// Sin imagen propia: la foto de un producto de la categoría (miniatura y después la grande).
function fotoDeCat(nombre) {
  const p = productos.find((x) => norm(catDe(x)) === norm(nombre) && okImg(x.imagen?.thumb));
  return p ? `<img class="baja" src="${p.imagen.thumb}" data-id="${esc(p.id)}" alt="" style="${pos(p.imagen)}">` : "";
}
// La foto que Vale eligió en la app para la categoría, con su encuadre. Si no hay, se usa la de config.js.
function fotoApp(nombre) {
  const f = fotosCat.get(slugCat(nombre));
  return f ? `<img src="${f.data}" alt="" style="${pos(f)}" decoding="async">` : "";
}
function pintarCats() {
  const L = categorias();
  $("cats").innerHTML = L.map((c) => `
    <button class="cat" data-cat="${esc(c.nombre)}">
      <span class="cat-img"><span class="sin">${esc(c.nombre.charAt(0))}</span>${fotoApp(c.nombre) || (c.imagen ? `<img src="${esc(c.imagen)}" alt="" loading="lazy" onerror="this.remove()">` : fotoDeCat(c.nombre))}</span>
      <span class="cat-pie"><b>${esc(c.nombre)}</b><small>${cargado ? (c.n === 1 ? "1 modelo" : c.n ? c.n + " modelos" : "Próximamente") : (c.texto || "")}</small></span>
    </button>`).join("");
  $("cats").querySelectorAll("img.baja").forEach((i) => (obs ? obs.observe(i) : cargarGrande(i)));
}
$("cats").onclick = (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; elegirCat(b.dataset.cat); $("productos").scrollIntoView(); };

/* ---------------- Filtros y grilla ---------------- */
// Precio visible: si en la app quedó en 0 o vacío, no se muestra "$0".
const conPrecio = (p) => (+p.precio || 0) > 0;
// Descuento cargado en la app (en pesos). Solo cuenta si es menor que el precio.
const dto = (p) => (conPrecio(p) && +p.descuento > 0 && +p.descuento < +p.precio ? Math.round(+p.descuento) : 0);
const pctDto = (p) => Math.round((dto(p) / p.precio) * 100);
const precioFin = (p) => (conPrecio(p) ? p.precio - dto(p) : 0);
const precioTxt = (p, n = 1) => (conPrecio(p) ? money(precioFin(p) * n) : "A consultar");
function tarjeta(p, extra) {
  const st = stockDe(p), mods = (p.variantes || []).length, unico = mods === 1 && esUnica(p.variantes[0].nombre);
  return `<button class="prod${extra}${st ? "" : " agotado"}" data-p="${esc(p.id)}" aria-label="${esc(p.nombre)}, ${conPrecio(p) ? money(precioFin(p)) + (dto(p) ? `, antes ${money(p.precio)}` : "") : "precio a consultar"}${st ? "" : ", agotado"}">
      <div class="p-foto">${imgProd(p)}<span class="marcas">${!st ? '<span class="marca-p agot">Agotado</span>' : dto(p) ? `<span class="marca-p oferta">-${pctDto(p)}%</span>` : ultimas(p, st) ? '<span class="marca-p">Últimas unidades</span>' : esPropia(p) ? '<span class="marca-p propia">Producción propia</span>' : ""}</span>${st ? '<span class="p-vista" aria-hidden="true">Vista rápida</span>' : ""}</div>
      <div class="p-txt"><small>${esc(catDe(p))}</small><h3>${esc(p.nombre)}</h3><div class="p-pie">${conPrecio(p) ? `<b>${money(precioFin(p))}</b>${dto(p) ? `<s>${money(p.precio)}</s>` : ""}` : '<b class="consultar">Consultar por WhatsApp</b>'}${unico ? "" : `<span class="mods">${mods} ${mods === 1 ? "modelo" : "modelos"}</span>`}</div></div>
    </button>`;
}
function elegirCat(c) { S.sub = ""; S.cat = norm(c) === norm(S.cat) ? "" : c; pintarChips(); pintarGrilla(); }
// Subdivisiones de la categoría elegida (config.js → subcategorias), según el comienzo del código del producto.
const codigoDe = (p) => String(p.codigo || p.variantes?.[0]?.sku || "").trim().toUpperCase();
const prefijo = (p) => codigoDe(p).split("-")[0];
const subsDe = (cat) => { const k = Object.keys(CONFIG.subcategorias || {}).find((c) => norm(c) === norm(cat)); return k ? CONFIG.subcategorias[k] : []; };
const subActiva = () => (S.sub && norm(S.subDe) === norm(S.cat) ? subsDe(S.cat).find((x) => x.codigo.toUpperCase() === S.sub) : null);
function pintarSubs() {
  const box = $("subChips"), en = S.cat ? productos.filter((p) => norm(catDe(p)) === norm(S.cat)) : [];
  const L = subsDe(S.cat).map((x) => ({ ...x, n: en.filter((p) => prefijo(p) === x.codigo.toUpperCase()).length })).filter((x) => x.n > 0);
  if (!L.length) { box.hidden = true; box.innerHTML = ""; return; }
  const act = subActiva();
  box.hidden = false;
  box.innerHTML = `<button class="chip" data-sub="" aria-pressed="${!act}">Todas<small>${en.length}</small></button>` +
    L.map((x) => `<button class="chip" data-sub="${esc(x.codigo.toUpperCase())}" aria-pressed="${act?.codigo.toUpperCase() === x.codigo.toUpperCase()}">${esc(x.nombre)}<small>${x.n}</small></button>`).join("");
}
$("subChips").onclick = (e) => { const b = e.target.closest("[data-sub]"); if (!b) return; S.sub = b.dataset.sub; S.subDe = S.cat; pintarSubs(); pintarGrilla(); };
function pintarChips() {
  const L = categorias().filter((c) => c.n > 0);
  $("chips").innerHTML = `<button class="chip" data-chip="" aria-pressed="${!S.cat}">Todos<small>${productos.length}</small></button>` +
    L.map((c) => `<button class="chip" data-chip="${esc(c.nombre)}" aria-pressed="${norm(S.cat) === norm(c.nombre)}">${esc(c.nombre)}<small>${c.n}</small></button>`).join("");
  pintarSubs();
}
$("chips").onclick = (e) => { const b = e.target.closest("[data-chip]"); if (!b) return; S.cat = b.dataset.chip; S.sub = ""; pintarChips(); pintarGrilla(); };

/* ---------------- Buscador: entiende acentos, plurales y un error de tipeo ---------------- */
const raiz = (w) => (w.length > 4 && w.endsWith("es") ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
const palabras = (t) => norm(t).split(/[^a-z0-9/]+/).filter(Boolean);
// Cómo suena (para errores comunes): c/z antes de e,i → s; z → s; v → b; ll → y; qu → k; sin h.
const suena = (w) => w.replace(/qu/g, "k").replace(/c([ei])/g, "s$1").replace(/z/g, "s").replace(/v/g, "b").replace(/ll/g, "y").replace(/h/g, "");
function casi(a, b) { // ¿difieren en una letra como mucho?
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
// Cuánto coincide una palabra buscada con un texto: 3 palabra igual (o su plural), 2 empieza igual, 1.5 la contiene, 1 con un error de tipeo, 0 nada.
function coincide(x, texto) {
  const rx = raiz(x), sx = suena(rx); let mejor = 0;
  for (const w of palabras(texto)) {
    const rw = raiz(w);
    if (w === x || rw === rx || suena(rw) === sx) return 3;
    if (w.startsWith(x) || rw.startsWith(rx)) mejor = Math.max(mejor, 2);
    else if (rx.length >= 3 && w.includes(rx)) mejor = Math.max(mejor, 1.5);
    else if (rx.length >= 4) {
      const sw = suena(rw);
      if (sw.startsWith(sx) || casi(sx, sw) || casi(sx, sw.slice(0, sx.length))) mejor = Math.max(mejor, 1);
    }
  }
  return mejor;
}
// Si lo buscado es justo una categoría (o uno de sus tipos), manda la categoría:
// los productos de otras categorías solo aparecen si tienen esa misma palabra en el nombre.
function catsBuscadas(ws) {
  if (!ws.length) return null;
  const L = categorias().filter((c) => ws.every((x) => coincide(x, `${c.nombre} ${subsDe(c.nombre).map((y) => y.nombre).join(" ")}`) === 3)).map((c) => norm(c.nombre));
  return L.length ? new Set(L) : null;
}
const pasaCat = (p, ws, cats) => !cats || cats.has(norm(catDe(p))) || ws.every((x) => coincide(x, p.nombre) === 3);
const subDeProd = (p) => subsDe(catDe(p)).find((x) => x.codigo.toUpperCase() === prefijo(p))?.nombre || "";
// Puntaje de un producto para lo que se busca (0 = no aparece). Pesa más el nombre que la categoría o la descripción.
function puntaje(p, ws) {
  if (!ws.length) return 1;
  const campos = [[p.nombre, 4], [`${catDe(p)} ${subDeProd(p)}`, 5], [`${p.descripcion || ""} ${(p.variantes || []).map((v) => `${v.nombre} ${v.sku || ""}`).join(" ")} ${codigoDe(p)}`, 1]];
  let tot = 0;
  for (const x of ws) {
    let m = 0;
    for (const [t, peso] of campos) m = Math.max(m, coincide(x, t) * peso);
    if (!m) return 0;
    tot += m;
  }
  return tot;
}
function filtrados() {
  const sub = subActiva()?.codigo.toUpperCase() || "";
  const w = palabras(S.q), pts = new Map(), cb = catsBuscadas(w);
  let L = productos.filter((p) => {
    if (!pasaCat(p, w, cb)) return false;
    if (S.cat && norm(catDe(p)) !== norm(S.cat)) return false;
    if (sub && prefijo(p) !== sub) return false;
    const n = puntaje(p, w); if (n) pts.set(p.id, n);
    return n > 0;
  });
  const hay = (p) => (stockDe(p) > 0 ? 1 : 0);
  const ord = {
    rel: (a, b) => (w.length ? pts.get(b.id) - pts.get(a.id) : 0) || hay(b) - hay(a) || esPropia(b) - esPropia(a) || ts(b) - ts(a) || a.nombre.localeCompare(b.nombre, "es"),
    nuevo: (a, b) => ts(b) - ts(a),
    menor: (a, b) => hay(b) - hay(a) || (precioFin(a) || 0) - (precioFin(b) || 0),
    mayor: (a, b) => hay(b) - hay(a) || (precioFin(b) || 0) - (precioFin(a) || 0)
  }[S.orden];
  return L.sort(ord);
}
// En "Todos" (sin categoría ni búsqueda) se muestran de a tandas, con un botón "Ver más".
const tanda = () => (matchMedia("(max-width:760px)").matches ? 8 : 12);
let mostrar = 0, claveVista = "";
function pintarGrilla() {
  $("masBox").hidden = true;
  if (!cargado) { $("grilla").innerHTML = Array.from({ length: 8 }, () => '<div><div class="esq"></div><div class="esq-t"></div></div>').join(""); return; }
  const L = filtrados();
  $("res").textContent = !productos.length ? "" : (S.q || S.cat) ? `${L.length === 1 ? "1 producto" : L.length + " productos"}${S.cat ? " en " + S.cat + (subActiva() ? " · " + subActiva().nombre : "") : ""}${S.q ? ` para “${S.q.trim()}”` : ""}` : "";
  if (!productos.length) { $("grilla").innerHTML = '<div class="vacio"><b>Muy pronto vas a ver los productos acá</b>Mientras tanto, escribinos por WhatsApp o Instagram.</div>'; return; }
  if (!L.length) { $("grilla").innerHTML = `<div class="vacio"><b>No encontramos productos</b>Probá con otra palabra${S.cat ? " o mirá todas las categorías" : ""}.<br><br><button class="btn-borde" data-limpiar>Ver todos</button></div>`; return; }
  pararPase();
  const clave = `${S.q}|${S.cat}|${subActiva()?.codigo || ""}|${S.orden}`;
  if (clave !== claveVista) { claveVista = clave; mostrar = tanda(); }
  const enTodos = !S.q && !S.cat, V = enTodos ? L.slice(0, mostrar) : L;
  $("grilla").innerHTML = V.map((p) => tarjeta(p, "")).join("");
  $("masBox").hidden = V.length >= L.length;
  $("masTxt").textContent = `Viendo ${V.length} de ${L.length} productos`;
  if (obs) $("grilla").querySelectorAll("img.baja").forEach((i) => obs.observe(i)); else $("grilla").querySelectorAll("img.baja").forEach(cargarGrande);
}
// Compu: al dejar el mouse sobre una tarjeta con varias fotos, se van pasando solas. Al salir vuelve a la principal.
let pase = null;
function pararPase() {
  if (!pase) return; clearInterval(pase.t); clearTimeout(pase.t0);
  pase.alt?.remove(); pase.dots?.remove(); pase = null;
}
if (matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  $("grilla").addEventListener("pointerover", (e) => {
    const card = e.target.closest(".prod"); if (!card || pase?.card === card) return;
    pararPase();
    const p = productos.find((x) => x.id === card.dataset.p), L = p ? fotosDe(p) : [];
    if (L.length < 2) return;
    const box = card.querySelector(".p-foto");
    const alt = document.createElement("img"); alt.className = "p-alt"; alt.alt = ""; alt.decoding = "async";
    const dots = document.createElement("span"); dots.className = "p-dots"; dots.innerHTML = L.map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("");
    box.append(alt, dots);
    pase = { card, alt, dots, i: 0 };
    const mostrar = (i) => {
      const f = L[i], yo = pase;
      dots.querySelectorAll("i").forEach((d, j) => d.classList.toggle("on", j === i));
      if (i === 0) { alt.classList.remove("ver"); return; }
      alt.classList.remove("ver");
      const poner = (src) => { if (pase !== yo || yo.i !== i) return; alt.src = src; alt.style.cssText = f.im ? pos(f.im) : ""; alt.classList.toggle("entera", !f.im); requestAnimationFrame(() => alt.classList.add("ver")); };
      poner(f.thumb);
      fotoGrande(f.id).then((s) => { if (s) poner(s); });
    };
    pase.t0 = setTimeout(() => { if (!pase || pase.card !== card) return; pase.i = 1; mostrar(1); pase.t = setInterval(() => { pase.i = (pase.i + 1) % L.length; mostrar(pase.i); }, 1400); }, 450);
  });
  $("grilla").addEventListener("pointerout", (e) => { if (pase && !pase.card.contains(e.relatedTarget)) pararPase(); });
}
$("btnMas").onclick = () => {
  const antes = mostrar; mostrar += tanda(); pintarGrilla();
  $("grilla").querySelectorAll(".prod")[antes]?.focus({ preventScroll: true });
};
$("grilla").onclick = (e) => {
  if (e.target.closest("[data-limpiar]")) { S.q = ""; S.cat = ""; $("q").value = ""; pintarChips(); pintarGrilla(); return; }
  const b = e.target.closest("[data-p]"); if (b) abrirFicha(b.dataset.p);
};
let tQ = 0;
$("q").addEventListener("input", () => { clearTimeout(tQ); tQ = setTimeout(() => { S.q = $("q").value; pintarGrilla(); }, 150); });
$("q").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
$("orden").onchange = () => { S.orden = $("orden").value; pintarGrilla(); };
let tQc = 0;
$("qCab").addEventListener("input", () => { clearTimeout(tQc); tQc = setTimeout(() => { $("q").value = $("qCab").value; S.q = $("qCab").value; pintarGrilla(); }, 150); });
// Buscador de la barra: siempre visible. Enter o la lupa llevan a los resultados.
// Ver los resultados: busca en todo el catálogo (saca la categoría o el tipo que estuviera elegido).
function irABuscar() {
  clearTimeout(tQc); S.cat = ""; S.sub = ""; S.q = $("qCab").value; $("q").value = S.q; pintarChips(); pintarGrilla();
  $("sugs").hidden = true; $("qCab").blur(); $("productos").scrollIntoView(); }
$("buscaIr").onclick = irABuscar;
// Celular: solo la lupa. Lleva al buscador del catálogo.
$("btnLupa").onclick = () => { $("productos").scrollIntoView(); setTimeout(() => $("q").focus({ preventScroll: true }), 350); };
// Sugerencias mientras se escribe: categorías (y sus tipos) y productos relacionados.
function sugerir() {
  const q = $("qCab").value.trim(), box = $("sugs"), ws = palabras(q);
  if (!ws.length || !cargado) { box.hidden = true; return; }
  const cats = [];
  for (const c of categorias().filter((c) => c.n > 0)) {
    const en = productos.filter((p) => norm(catDe(p)) === norm(c.nombre));
    const esCat = ws.every((x) => coincide(x, c.nombre));
    if (esCat) cats.push({ cat: c.nombre, sub: "", txt: c.nombre, n: en.length });
    for (const x of subsDe(c.nombre)) {
      const n = en.filter((p) => prefijo(p) === x.codigo.toUpperCase()).length;
      if (n && (esCat || ws.every((w) => coincide(w, `${c.nombre} ${x.nombre}`)) && ws.some((w) => coincide(w, x.nombre)))) cats.push({ cat: c.nombre, sub: x.codigo.toUpperCase(), txt: `${c.nombre} › ${x.nombre}`, n });
    }
  }
  const cb = catsBuscadas(ws);
  const prods = productos.filter((p) => pasaCat(p, ws, cb)).map((p) => [p, puntaje(p, ws)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1] || (stockDe(b[0]) > 0) - (stockDe(a[0]) > 0));
  const total = prods.length;
  box.innerHTML = (cats.length ? `<p class="sg-t">Categorías</p>${cats.slice(0, 7).map((c) => `<button type="button" class="sg-c" data-sc="${esc(c.cat)}" data-ss="${esc(c.sub)}">${esc(c.txt)}<small>${c.n}</small></button>`).join("")}` : "")
    + (total ? `<p class="sg-t">Productos</p>${prods.slice(0, 5).map(([p]) => `<button type="button" class="sg-p" data-sp="${esc(p.id)}"><span class="sg-f">${okImg(p.imagen?.thumb) ? `<img src="${p.imagen.thumb}" alt="">` : ""}</span><span class="sg-n"><b>${esc(p.nombre)}</b><small>${esc(catDe(p))}${conPrecio(p) ? " · " + money(precioFin(p)) : ""}</small></span></button>`).join("")}
      <button type="button" class="sg-ver" data-ver="1">Ver ${total === 1 ? "el resultado" : `los ${total} resultados`} para “${esc(q)}” →</button>`
      : `<p class="sg-vacio">No encontramos “${esc(q)}”. Probá con otra palabra, como medias o neceser.</p>`);
  box.hidden = false;
}
const cerrarSugs = () => { $("sugs").hidden = true; };
$("qCab").addEventListener("input", sugerir);
let sinSugs = false;
$("qCab").addEventListener("focus", () => { if (sinSugs) sinSugs = false; else sugerir(); });
$("sugs").addEventListener("mousedown", (e) => e.preventDefault()); // que el buscador no pierda el foco al tocar una sugerencia
$("sugs").addEventListener("click", (e) => {
  const c = e.target.closest("[data-sc]"), pr = e.target.closest("[data-sp]");
  if (c) {
    S.cat = c.dataset.sc; S.sub = c.dataset.ss; S.subDe = S.cat; S.q = ""; $("q").value = $("qCab").value = "";
    cerrarSugs(); $("qCab").blur(); pintarChips(); pintarGrilla(); $("productos").scrollIntoView();
  } else if (pr) { cerrarSugs(); $("qCab").blur(); abrirFicha(pr.dataset.sp); }
  else if (e.target.closest("[data-ver]")) { cerrarSugs(); irABuscar(); }
});
document.addEventListener("click", (e) => { if (!$("sugs").hidden && !e.target.closest("#buscaBox")) cerrarSugs(); });
$("buscaBox").addEventListener("keydown", (e) => {
  const its = [...$("sugs").querySelectorAll("button")], i = its.indexOf(document.activeElement);
  if (e.key === "ArrowDown" && its.length && !$("sugs").hidden) { e.preventDefault(); its[Math.min(i + 1, its.length - 1)].focus(); }
  else if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); (i ? its[i - 1] : $("qCab")).focus(); }
  else if (e.key === "Escape") { cerrarSugs(); if (document.activeElement !== $("qCab")) { sinSugs = true; $("qCab").focus(); } }
});
$("qCab").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); cerrarSugs(); irABuscar(); } });

/* ---------------- Ficha de producto ---------------- */
const F = { p: null, v: null, q: 1 };
let volverA = null;
let scrollGuardado = 0;
function trabarFondo() {
  if (document.body.classList.contains("trabado")) return;
  scrollGuardado = window.scrollY;
  document.body.style.top = `-${scrollGuardado}px`;
  document.body.classList.add("trabado");
}
function soltarFondo() {
  if (!document.body.classList.contains("trabado")) return;
  document.body.classList.remove("trabado"); document.body.style.top = "";
  window.scrollTo({ top: scrollGuardado, behavior: "instant" });
}
function abrirCapa(id) { volverA = document.activeElement; $(id).hidden = false; trabarFondo(); $(id).querySelector(".cerrar").focus({ preventScroll: true }); }
function cerrarCapa(id) { $(id).hidden = true; if ($("capaProd").hidden && $("capaCarro").hidden) soltarFondo(); volverA?.focus?.({ preventScroll: true }); }
// Todas las fotos de un producto: la principal (con su encuadre) y las extra que se cargan en la app.
const fotosDe = (p) => [
  ...(okImg(p.imagen?.thumb) ? [{ id: p.id, thumb: p.imagen.thumb, im: p.imagen }] : []),
  ...(p.fotosExtra || []).filter((f) => f?.k && okImg(f.thumb)).slice(0, 4).map((f) => ({ id: `${p.id}__${f.k}`, thumb: f.thumb, im: null }))
];
let galI = 0;
function pintarGaleria(p) {
  const L = fotosDe(p), box = $("fFoto"); galI = 0;
  if (!L.length) { box.innerHTML = `<span class="sin" style="position:absolute;inset:0;display:grid;place-items:center;color:var(--linea)">${icoFoto}</span>`; return; }
  const varias = L.length > 1;
  box.innerHTML = `<div class="gal" ${varias ? `role="region" aria-roledescription="carrusel" aria-label="Fotos de ${esc(p.nombre)}"` : ""}><div class="gal-pista" id="galPista">${L.map((f, i) =>
    `<div class="gal-s${f.im ? "" : " entera"}"${varias ? ` role="group" aria-label="Foto ${i + 1} de ${L.length}"` : ""}><img src="${f.thumb}" alt="${i ? "" : esc(p.nombre)}" style="${f.im ? pos(f.im) + ";" : ""}filter:blur(4px)" data-g="${esc(f.id)}" draggable="false"></div>`).join("")}</div>${varias
    ? `<button type="button" class="gal-btn ant" aria-label="Foto anterior" data-gal="-1"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" class="gal-btn sig" aria-label="Foto siguiente" data-gal="1"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button><div class="gal-dots">${L.map((_, i) => `<button type="button" data-gi="${i}" aria-label="Ver foto ${i + 1}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div>` : ""}</div>`;
  box.querySelectorAll("img[data-g]").forEach((im) => fotoGrande(im.dataset.g).then((s) => { if (F.p?.id !== p.id || !im.isConnected) return; if (s) im.src = s; im.style.filter = ""; }));
  const pista = $("galPista");
  pista.addEventListener("scroll", () => {
    const i = Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
    if (i !== galI) { galI = i; box.querySelectorAll(".gal-dots button").forEach((b, j) => b.toggleAttribute("aria-current", j === i)); }
  }, { passive: true });
}
function irFoto(i) {
  const pista = $("galPista"); if (!pista) return;
  const n = pista.children.length; i = (i + n) % n;
  pista.scrollTo({ left: i * pista.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
$("fFoto").addEventListener("click", (e) => {
  const b = e.target.closest("[data-gal]"); if (b) return irFoto(galI + +b.dataset.gal);
  const d = e.target.closest("[data-gi]"); if (d) irFoto(+d.dataset.gi);
});
$("fFoto").addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); irFoto(galI + (e.key === "ArrowRight" ? 1 : -1)); } });
function abrirFicha(id) {
  const p = productos.find((x) => x.id === id); if (!p) return;
  F.p = p; F.q = 1;
  F.v = (p.variantes || []).find((v) => (+v.stock || 0) - enCarro(p.id, v.id) > 0) || p.variantes[0];
  $("fCat").textContent = catDe(p); $("fNom").textContent = p.nombre; if (dto(p)) $("fPrecio").innerHTML = `${money(precioFin(p))} <s>${money(p.precio)}</s> <span class="f-off">-${pctDto(p)}%</span>`; else $("fPrecio").textContent = conPrecio(p) ? money(p.precio) : "Precio a consultar por WhatsApp"; $("fPrecio").classList.toggle("consultar", !conPrecio(p)); const desc = String(p.descripcion || "").trim(); $("fDesc").textContent = desc; $("fDesc").hidden = !desc;
  pintarGaleria(p);
  pintarFicha(); abrirCapa("capaProd");
}
function pintarFicha() {
  const p = F.p, vs = p.variantes || [], unico = vs.length === 1 && esUnica(vs[0].nombre);
  $("fVars").innerHTML = unico ? "" : `<span class="f-lbl">Modelo</span><div class="vars">${vs.map((v) => {
    const libre = (+v.stock || 0) - enCarro(p.id, v.id);
    return `<button class="var" data-v="${esc(v.id)}" aria-pressed="${v.id === F.v.id}" ${(+v.stock || 0) <= 0 ? "disabled" : ""}>${esc(v.nombre)}${(+v.stock || 0) <= 0 ? " · agotado" : libre <= 0 ? " · ya en tu pedido" : ""}</button>`;
  }).join("")}</div>`;
  const libre = Math.max(0, (+F.v.stock || 0) - enCarro(p.id, F.v.id));
  F.q = Math.min(Math.max(1, F.q), Math.max(1, libre));
  $("fQ").textContent = F.q;
  $("fMenos").disabled = F.q <= 1; $("fMas").disabled = F.q >= libre;
  $("fDisp").textContent = (+F.v.stock || 0) <= 0 ? "Sin stock por ahora" : libre <= 0 ? "Ya tenés todas las unidades en tu pedido" : libre <= 3 ? (libre === 1 ? "Queda 1" : `Quedan ${libre}`) : "";
  $("fAgregar").disabled = libre <= 0;
  $("fAgregar").textContent = (+F.v.stock || 0) <= 0 ? "Agotado" : libre <= 0 ? "Ya está en tu pedido" : "Agregar al pedido";
  $("fConsulta").href = linkWa(`¡Hola! Quería consultar por ${p.nombre}${unico ? "" : ` (${F.v.nombre})`}.`);
}
$("fVars").onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b || b.disabled) return; F.v = F.p.variantes.find((v) => v.id === b.dataset.v); F.q = 1; pintarFicha(); };
$("fMenos").onclick = () => { F.q--; pintarFicha(); };
$("fMas").onclick = () => { F.q++; pintarFicha(); };
$("fAgregar").onclick = () => {
  sumar(F.p.id, F.v.id, F.q);
  cerrarCapa("capaProd");
  avisar(`Agregaste ${F.q === 1 ? "1 unidad" : F.q + " unidades"} a tu pedido`);
  const c = $("cuenta"); c.classList.remove("salta"); void c.offsetWidth; c.classList.add("salta");
};

/* ---------------- Pedido (carrito) ---------------- */
let carro = [];
try { carro = JSON.parse(localStorage.getItem("vl-pedido") || "[]").filter((i) => i && i.pid && i.vid && i.q > 0); } catch { carro = []; }
const guardar = () => { try { localStorage.setItem("vl-pedido", JSON.stringify(carro)); } catch {} };
const enCarro = (pid, vid) => carro.find((i) => i.pid === pid && i.vid === vid)?.q || 0;
function sumar(pid, vid, q) {
  const i = carro.find((x) => x.pid === pid && x.vid === vid);
  if (i) i.q += q; else carro.push({ pid, vid, q });
  guardar(); pintarCarro();
}
// Une el pedido guardado con los datos actuales (precio y stock pueden haber cambiado).
function lineas() {
  return carro.map((i) => {
    const p = productos.find((x) => x.id === i.pid), v = p?.variantes?.find((x) => x.id === i.vid);
    return p && v ? { ...i, p, v, q: Math.min(i.q, Math.max(0, +v.stock || 0)) } : null;
  }).filter((l) => l && l.q > 0);
}
function pintarCarro() {
  const L = cargado ? lineas() : [];
  const n = (cargado ? L : carro).reduce((a, l) => a + l.q, 0);
  $("cuenta").hidden = !n; $("cuenta").textContent = n;
  $("btnCarro").setAttribute("aria-label", n ? `Ver mi pedido, ${n} ${n === 1 ? "producto" : "productos"}` : "Ver mi pedido");
  if (!L.length) {
    $("cLista").innerHTML = '<div class="c-vacio"><b>Tu pedido está vacío</b>Elegí productos del catálogo y aparecen acá.</div>';
    $("cPie").hidden = true; return;
  }
  $("cPie").hidden = false;
  $("cLista").innerHTML = L.map((l) => {
    const unico = l.p.variantes.length === 1 && esUnica(l.v.nombre);
    return `<div class="c-it">
      <div class="ft">${okImg(l.p.imagen?.thumb) ? `<img src="${l.p.imagen.thumb}" alt="" style="${pos(l.p.imagen)}">` : ""}</div>
      <div><h3>${esc(l.p.nombre)}</h3><small>${unico ? "" : esc(l.v.nombre) + " · "}${conPrecio(l.p) ? money(precioFin(l.p)) + " c/u" + (dto(l.p) ? ` (antes ${money(l.p.precio)})` : "") : "Precio a consultar"}</small>
        <div class="stp"><button data-c="-1" data-k="${esc(l.pid)}|${esc(l.vid)}" aria-label="Uno menos" ${l.q <= 1 ? "disabled" : ""}>−</button><output>${l.q}</output><button data-c="1" data-k="${esc(l.pid)}|${esc(l.vid)}" aria-label="Uno más" ${l.q >= (+l.v.stock || 0) ? "disabled" : ""}>+</button></div></div>
      <div class="der">${precioTxt(l.p, l.q)}<button class="quitar" data-x="${esc(l.pid)}|${esc(l.vid)}">Quitar</button></div>
    </div>`;
  }).join("");
  const aCons = L.some((l) => !conPrecio(l.p));
  const sub = L.reduce((a, l) => a + (conPrecio(l.p) ? precioFin(l.p) * l.q : 0), 0);
  $("cTot").textContent = !sub && aCons ? "A consultar" : money(sub) + (aCons ? " + a consultar" : "");
}
$("cLista").onclick = (e) => {
  const c = e.target.closest("[data-c]"), x = e.target.closest("[data-x]");
  const k = (c || x)?.dataset[c ? "k" : "x"]; if (!k) return;
  const [pid, vid] = k.split("|"), i = carro.find((it) => it.pid === pid && it.vid === vid); if (!i) return;
  if (x) carro = carro.filter((it) => it !== i); else i.q = Math.max(1, i.q + +c.dataset.c);
  guardar(); pintarCarro();
};
function linkWa(texto) {
  const num = String(CONFIG.whatsapp || "").replace(/\D/g, "");
  return `https://wa.me/${num}?text=${encodeURIComponent(texto)}`;
}
$("cEnviar").onclick = () => {
  const L = lineas(); if (!L.length) return;
  const tot = L.reduce((a, l) => a + (conPrecio(l.p) ? precioFin(l.p) * l.q : 0), 0), nom = $("cNombre").value.trim(), aCons = L.some((l) => !conPrecio(l.p));
  const txt = ["¡Hola Vale Latidos! Quiero hacer este pedido:", "",
    ...L.map((l) => `• ${l.q} × ${l.p.nombre}${l.p.variantes.length === 1 && esUnica(l.v.nombre) ? "" : ` (${l.v.nombre})`} — ${conPrecio(l.p) ? money(precioFin(l.p) * l.q) + (dto(l.p) ? ` (con ${pctDto(l.p)}% de descuento)` : "") : "precio a consultar"}`),
    "", `Total: ${!tot && aCons ? "a consultar" : money(tot) + (aCons ? " + productos a consultar" : "")}`, ...(nom ? [`Nombre: ${nom}`] : []), "", "Lo armé desde la web."].join("\n");
  window.open(linkWa(txt), "_blank", "noopener");
};
$("btnCarro").onclick = $("btnVerPedido").onclick = () => { pintarCarro(); abrirCapa("capaCarro"); };

/* ---------------- Capas, menú y detalles ---------------- */
for (const id of ["capaProd", "capaCarro"]) {
  $(id).addEventListener("click", (e) => { if (e.target === $(id) || e.target.closest("[data-cerrar]")) cerrarCapa(id); });
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("capaProd").hidden) cerrarCapa("capaProd"); else if (!$("capaCarro").hidden) cerrarCapa("capaCarro");
  else if (!$("capaMenu").hidden) menu(false);
});
// Menú lateral (botón ☰ arriba a la izquierda)
const flecha = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function armarMenu() {
  let cats = categorias().filter((c) => c.n > 0 || !productos.length);
  if (webMenuCats) { const pos = (c) => { const i = webMenuCats.findIndex((x) => norm(x) === norm(c.nombre)); return i < 0 ? 999 : i; }; cats = cats.map((c, i) => [c, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map((x) => x[0]); }
  const item = (c) => {
    const en = productos.filter((p) => norm(catDe(p)) === norm(c.nombre));
    const subs = subsDe(c.nombre).filter((x) => en.some((p) => prefijo(p) === x.codigo.toUpperCase()));
    if (!subs.length) return `<a href="#productos" data-mcat="${esc(c.nombre)}">${esc(c.nombre)}</a>`;
    return `<button type="button" class="m-abre" aria-expanded="false">${esc(c.nombre)}${flecha}</button>
      <div class="m-sub" hidden><a href="#productos" data-mcat="${esc(c.nombre)}">Ver todo en ${esc(c.nombre)}</a>${subs.map((x) =>
        `<a href="#productos" data-mcat="${esc(c.nombre)}" data-msub="${esc(x.codigo.toUpperCase())}">${esc(x.nombre)}</a>`).join("")}</div>`;
  };
  const partes = {
    inicio: '<a href="#inicio">Inicio</a>',
    categorias: `<button type="button" class="m-abre" aria-expanded="false">Categorías${flecha}</button>
    <div class="m-sub" hidden><a href="#productos" data-mcat="">Ver todo el catálogo</a>${cats.map(item).join("")}</div>`,
    creaciones: '<a href="#creaciones">Creaciones del Autor</a>',
    contacto: '<a href="#contacto" class="m-fin">Contacto</a>'
  };
  const orden = [...(webMenu || []).filter((k) => partes[k]), ...Object.keys(partes)].filter((k, i, A) => A.indexOf(k) === i);
  $("mLista").innerHTML = orden.map((k) => partes[k]).join("");
}
function menu(abrir) {
  const c = $("capaMenu");
  if (abrir) { armarMenu(); volverMenu = document.activeElement; c.hidden = false; trabarFondo(); requestAnimationFrame(() => c.classList.add("abierto")); $("menuCerrar").focus({ preventScroll: true }); }
  else if (!c.hidden) { c.classList.remove("abierto"); c.hidden = true; if ($("capaProd").hidden && $("capaCarro").hidden) soltarFondo(); volverMenu?.focus?.({ preventScroll: true }); }
  $("btnMenu").setAttribute("aria-expanded", !!abrir);
}
let volverMenu = null;
$("btnMenu").onclick = () => menu(true);
$("menuCerrar").onclick = () => menu(false);
$("capaMenu").addEventListener("click", (e) => {
  if (e.target === $("capaMenu")) return menu(false);
  const ab = e.target.closest(".m-abre");
  if (ab) { const abierto = ab.getAttribute("aria-expanded") === "true"; ab.setAttribute("aria-expanded", !abierto); ab.nextElementSibling.hidden = abierto; return; }
  const a = e.target.closest("a"); if (!a) return;
  if (a.hasAttribute("data-mcat")) {
    e.preventDefault();
    S.cat = a.dataset.mcat; S.sub = a.dataset.msub || ""; S.subDe = S.cat; S.q = ""; $("q").value = $("qCab").value = "";
    pintarChips(); pintarGrilla(); menu(false);
    $("productos").scrollIntoView();
  } else menu(false);
});
addEventListener("scroll", () => $("cab").classList.toggle("sombra", scrollY > 8), { passive: true });

let tAviso = 0;
function avisar(t) { const a = $("aviso"); a.textContent = t; a.classList.add("ver"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), 2600); }

const wa = linkWa("¡Hola Vale Latidos! Quería hacer una consulta.");
$("waFlot").href = $("lnkWa").href = wa;
$("lnkIg").href = `https://instagram.com/${encodeURIComponent(CONFIG.instagram || "valelatidos")}`;
$("lugares").textContent = CONFIG.lugares || "";
$("anio").textContent = new Date().getFullYear();

pintarPortada(); pintarCreaciones(); pintarCats(); pintarGrilla(); pintarCarro();
