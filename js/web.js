// Vale Latidos — web para clientes.
// Lee los productos que la app sube a la colección "catalogo" y las fotos grandes de "fotos".
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getFirestore, collection, doc, getDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { CONFIG } from "./config.js?v=12";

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
const S = { cat: "", q: "", orden: "rel" };

/* ---------------- Fotos ---------------- */
const pos = (im) => { const x = im?.x ?? 50, y = im?.y ?? 50, z = im?.z ?? 1; return `object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%`; };
const okImg = (s) => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(s);
const fotos = new Map(); // id -> Promise<dataURL|null>
function fotoGrande(id) {
  if (!fotos.has(id)) fotos.set(id, getDoc(doc(db, "fotos", id)).then((d) => { const s = d.data()?.data; return okImg(s) ? s : null; }).catch(() => null));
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
const catDe = (p) => (p.categoria || "").trim() || "Otros";
const esPropia = (p) => (CONFIG.propias || []).some((c) => norm(c) === norm(catDe(p)));
const ts = (p) => { const a = p.actualizado; const n = a?.seconds ?? (a?.toMillis ? a.toMillis() / 1000 : 0); return +n || 0; };

onSnapshot(collection(db, "catalogo"), (snap) => {
  productos = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => (p.variantes || []).length);
  cargado = true;
  pintarCats(); pintarCurada(); pintarChips(); pintarGrilla(); pintarCarro(); pintarPortadaDatos();
}, () => {
  cargado = true;
  $("grilla").innerHTML = '<div class="vacio"><b>No pudimos cargar los productos</b>Revisá tu conexión y volvé a abrir la página.</div>';
});

/* ---------------- Portada: pieza destacada con visor 360° ---------------- */
const P = CONFIG.portada || {};
let destacado = P.producto || ""; // pieza que se muestra en la portada
function productoPortada() {
  const q = norm(destacado); if (!q) return null;
  return productos.find((x) => norm(x.nombre) === q) || null;
}
// Precio, stock y botón según lo que haya en el catálogo
function pintarPortadaDatos() {
  const p = productoPortada(), b = $("add-neceser");
  if (!p) {
    $("hPrecio").textContent = "Consultar / Stock limitado";
    b.textContent = cargado ? "Consultar por WhatsApp" : "Agregar al carrito"; b.disabled = false; return;
  }
  const libre = (p.variantes || []).reduce((a, v) => a + Math.max(0, (+v.stock || 0) - enCarro(p.id, v.id)), 0);
  const st = stockDe(p);
  $("hPrecio").textContent = money(p.precio) + (st <= 0 ? " · Agotado" : st <= 3 ? ` · ${st === 1 ? "Queda 1" : `Quedan ${st}`}` : " · En stock");
  b.textContent = st <= 0 ? "Agotado" : libre <= 0 ? "Ya está en tu pedido" : "Agregar al carrito";
  b.disabled = st <= 0 || libre <= 0;
}
function pintarPortada() {
  $("hEtq").textContent = P.etiqueta || ""; $("hTit").textContent = P.titulo || "Vale Latidos"; $("hSub").textContent = P.texto || "";
  $("hTag").textContent = P.detalle || ""; $("hTag").hidden = !P.detalle;
  $("hBtn2").textContent = P.boton2 || "Ver creaciones";
  pintarPortadaDatos();
  $("add-neceser").onclick = () => {
    const p = productoPortada();
    if (!p) { window.open(linkWa(`¡Hola! Quería consultar por ${destacado || "una pieza"}.`), "_blank", "noopener"); return; }
    const vs = p.variantes || [];
    if (vs.length > 1) { abrirFicha(p.id); return; } // con varios modelos, que elija en la ficha
    const v = vs.find((x) => (+x.stock || 0) - enCarro(p.id, x.id) > 0); if (!v) return;
    sumar(p.id, v.id, 1); pintarPortadaDatos();
    avisar("Agregaste 1 unidad a tu pedido");
    const c = $("cuenta"); c.classList.remove("salta"); void c.offsetWidth; c.classList.add("salta");
  };
  visor360();
}

// Visor 360°: arrastrar, flechas del teclado, grados, giro automático y precarga.
// Galería de piezas. Si una pieza tiene "vistas", se gira arrastrando, con flechas o con el botón.
function galeriaPortada() {
  const viewer = $("viewer360"), img = $("viewer360-img"), gal = $("galeria"), nom = $("viewer-nombre");
  const etq = $("viewer360-angle"), spin = $("spin-360"), dots = $("frame-dots");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = [{ nombre: P.producto || "", foto: P.foto }]; // solo la pieza destacada, sin giro
  viewer.classList.add("modo-galeria");
  gal.hidden = L.length < 2; nom.hidden = false;
  gal.innerHTML = L.map((c, i) => `<button class="g-th" role="radio" data-g="${i}" aria-label="${esc(c.nombre)}"><img src="${esc(c.foto)}" alt="" loading="lazy"></button>`).join("");
  let V = [], vi = 0, giro = 0, arr = false, x0 = 0, acum = 0;
  const precarga = (vs) => vs.forEach((v) => { const im = new Image(); im.src = v.foto; });
  function verVista(i, suave = true) {
    if (!V.length) return;
    vi = (i + V.length) % V.length; const v = V[vi], muchas = V.length >= 12;
    if (img.getAttribute("src") !== v.foto) { img.src = v.foto; if (suave && !quieto) { img.classList.remove("fundido"); void img.offsetWidth; img.classList.add("fundido"); } }
    const g = Math.round((vi / V.length) * 360);
    etq.textContent = muchas ? `${g}°` : `${v.nombre || "Vista " + (vi + 1)} · ${vi + 1}/${V.length}`;
    viewer.setAttribute("aria-valuenow", vi + 1); viewer.setAttribute("aria-valuetext", muchas ? `${g} grados` : (v.nombre || `Vista ${vi + 1}`));
    [...dots.children].forEach((d, k) => { d.classList.toggle("act", k === vi); d.setAttribute("aria-pressed", k === vi); });
  }
  function pararGiro() { if (giro) { clearTimeout(giro); cancelAnimationFrame(giro); giro = 0; } spin.setAttribute("aria-pressed", "false"); spin.textContent = "↻ Arrastrá para girar"; }
  function conVistas(c) {
    V = (c.vistas || []).filter((v) => v && v.foto);
    const hay = V.length > 1;
    viewer.classList.toggle("con-vistas", hay);
    etq.hidden = spin.hidden = dots.hidden = !hay;
    if (hay) {
      viewer.setAttribute("role", "slider"); viewer.tabIndex = 0;
      viewer.setAttribute("aria-valuemin", 1); viewer.setAttribute("aria-valuemax", V.length);
      viewer.setAttribute("aria-label", `Arrastrá o usá las flechas para girar ${c.nombre}`);
      dots.removeAttribute("aria-hidden");
      dots.innerHTML = V.length <= 36 ? V.map((v, k) => `<button type="button" data-v="${k}" aria-label="${esc(v.nombre || "Vista " + (k + 1))}"></button>`).join("") : "";
      precarga(V); verVista(Math.min(V.length - 1, c.inicio || 0), false);
    } else {
      for (const a of ["role", "tabindex", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext", "aria-label"]) viewer.removeAttribute(a);
      dots.innerHTML = "";
    }
  }
  function elegir(i) {
    const c = L[i]; if (!c) return;
    pararGiro(); destacado = c.nombre; nom.textContent = c.nombre;
    gal.querySelectorAll(".g-th").forEach((b, k) => { b.setAttribute("aria-checked", k === i); b.tabIndex = k === i ? 0 : -1; });
    if ((c.vistas || []).length > 1) conVistas(c);
    else {
      conVistas(c); img.classList.add("cambia");
      const n = new Image(); n.onload = () => { img.src = c.foto; img.classList.remove("cambia"); }; n.src = c.foto;
    }
    img.alt = c.nombre;
    pintarPortadaDatos();
  }
  // Arrastrar: con pocas vistas, cada 70 px pasa a la siguiente; con muchas, el giro es continuo.
  viewer.addEventListener("pointerdown", (e) => { if (V.length < 2) return; arr = true; x0 = e.clientX; acum = 0; viewer.setPointerCapture(e.pointerId); pararGiro(); });
  viewer.addEventListener("pointermove", (e) => {
    if (!arr) return; acum += e.clientX - x0; x0 = e.clientX;
    const paso = V.length >= 12 ? Math.max(6, viewer.clientWidth * 1.2 / V.length) : 70;
    while (Math.abs(acum) >= paso) { verVista(vi + (acum > 0 ? 1 : -1)); acum -= Math.sign(acum) * paso; }
  });
  const soltar = () => { arr = false; };
  viewer.addEventListener("pointerup", soltar); viewer.addEventListener("pointercancel", soltar);
  viewer.addEventListener("keydown", (e) => {
    if (V.length < 2) return;
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); pararGiro(); verVista(vi + d); } else if (e.key === "Home") { e.preventDefault(); pararGiro(); verVista(0); }
  });
  dots.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) { pararGiro(); verVista(+b.dataset.v); } };
  // Giro automático: una vuelta completa por todas las vistas (sin animación si se pidió menos movimiento)
  spin.onclick = () => {
    if (giro) { pararGiro(); return; }
    if (quieto) { verVista(vi + 1, false); return; }
    spin.setAttribute("aria-pressed", "true"); spin.textContent = "❚❚ Pausar giro";
    let resta = V.length;
    const ms = V.length >= 12 ? Math.max(40, 3000 / V.length) : 900;
    const paso = () => { verVista(vi + 1); resta--; giro = resta > 0 ? setTimeout(paso, ms) : (pararGiro(), 0); };
    giro = setTimeout(paso, 150);
  };
  gal.onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) elegir(+b.dataset.g); };
  gal.onkeydown = (e) => {
    if (!/Arrow(Left|Right)/.test(e.key)) return; e.preventDefault();
    const bs = [...gal.children], i = bs.indexOf(document.activeElement), j = (i + (e.key === "ArrowRight" ? 1 : -1) + bs.length) % bs.length;
    bs[j].focus(); elegir(j);
  };
  const i0 = Math.max(0, L.findIndex((c) => norm(c.nombre) === norm(P.producto)));
  elegir(i0);
}

function visor360() {
  const FRAMES = (P.frames || []).filter(Boolean);
  const viewer = $("viewer360"), img = $("viewer360-img"), etq = $("viewer360-angle"), spin = $("spin-360"), dots = $("frame-dots"), carga = $("viewer360-carga");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const multi = FRAMES.length > 1;
  img.alt = P.alt || "Pieza destacada de Vale Latidos";
  if (!multi) { galeriaPortada(); return; } // sin fotos de todos los ángulos no hay giro: se muestra la galería
  img.src = multi ? FRAMES[0] : (P.foto || img.src);
  img.onerror = () => { if (P.foto && !img.src.endsWith(P.foto)) img.src = P.foto; }; // fallback si falta un cuadro
  let angulo = 0, arrastrando = false, x0 = 0, giro = 0, listos = !multi;
  const N = multi ? FRAMES.length : 12;
  dots.innerHTML = Array.from({ length: Math.min(N, 36) }, () => "<i></i>").join("");
  // Precarga de todos los cuadros (se gira cuando están listos)
  if (multi) {
    let n = 0; carga.hidden = false; carga.textContent = "Cargando 0%";
    const cache = FRAMES.map((src) => { const im = new Image(); im.decoding = "async";
      im.onload = im.onerror = () => { n++; carga.textContent = `Cargando ${Math.round((n / FRAMES.length) * 100)}%`; if (n === FRAMES.length) { listos = true; carga.hidden = true; } };
      im.src = src; return im; });
    viewer._cache = cache;
  }
  function mostrar(a) {
    angulo = ((a % 360) + 360) % 360;
    const g = Math.round(angulo) % 360;
    viewer.setAttribute("aria-valuenow", g); viewer.setAttribute("aria-valuetext", `${g} grados`);
    etq.textContent = `${g}°`;
    const idx = Math.floor((angulo / 360) * N) % N;
    if (multi) { if (listos && img.getAttribute("src") !== FRAMES[idx]) img.src = FRAMES[idx]; img.style.transform = "none"; }
    else { // sin secuencia 360°: giro suave de la foto
      const t = Math.sin((angulo * Math.PI) / 180);
      img.style.transform = `perspective(900px) rotateY(${t * 12}deg) scale(${1 - Math.abs(t) * 0.03})`;
    }
    const k = Math.floor((angulo / 360) * dots.children.length) % dots.children.length;
    [...dots.children].forEach((d, i) => d.classList.toggle("act", i === k));
  }
  function pararGiro() { if (giro) { cancelAnimationFrame(giro); giro = 0; } spin.setAttribute("aria-pressed", "false"); spin.textContent = "↻ Arrastrá para girar 360°"; }
  viewer.addEventListener("pointerdown", (e) => { arrastrando = true; x0 = e.clientX; viewer.setPointerCapture(e.pointerId); pararGiro(); viewer.classList.add("tocado"); });
  viewer.addEventListener("pointermove", (e) => { if (!arrastrando) return; const dx = e.clientX - x0; x0 = e.clientX; mostrar(angulo + dx * (360 / Math.max(300, viewer.clientWidth * 1.2))); });
  const soltar = () => { arrastrando = false; };
  viewer.addEventListener("pointerup", soltar); viewer.addEventListener("pointercancel", soltar);
  viewer.addEventListener("keydown", (e) => {
    const paso = { ArrowRight: 15, ArrowLeft: -15, ArrowUp: 15, ArrowDown: -15, PageUp: 90, PageDown: -90 }[e.key];
    if (paso) { e.preventDefault(); pararGiro(); mostrar(angulo + paso); }
    else if (e.key === "Home") { e.preventDefault(); pararGiro(); mostrar(0); }
  });
  spin.onclick = () => {
    if (giro) { pararGiro(); return; }
    if (quieto) { mostrar(angulo + 90); return; } // sin animación si la persona pidió menos movimiento
    spin.setAttribute("aria-pressed", "true"); spin.textContent = "❚❚ Pausar giro";
    let resta = 360, prev = performance.now();
    const paso = (t) => { const d = Math.min(12, ((t - prev) / 1000) * 90); prev = t; mostrar(angulo + d); resta -= d; giro = resta > 0 ? requestAnimationFrame(paso) : (pararGiro(), 0); };
    giro = requestAnimationFrame(paso);
  };
  mostrar(0);
}

/* ---------------- Hecho por Vale (colección de piezas de tela) ---------------- */
const COL = (CONFIG.coleccion || []).filter((c) => c.foto);
function pintarCurada() {
  $("creaciones").hidden = !COL.length;
  if (!COL.length) return;
  const n = Math.min(COL.length, 8);
  $("curada").className = "curada col";
  $("curada").innerHTML = COL.slice(0, n).map((c, i) => `
    <button class="pieza${i === 0 ? " grande" : ""}" data-c="${i}" aria-label="${esc(c.nombre)}">
      <img src="${esc(c.foto)}" alt="${esc(c.nombre)}" loading="${i < 3 ? "eager" : "lazy"}" decoding="async">
      <span class="pz-txt"><small>Hecho por Vale</small><b>${esc(c.nombre)}</b></span>
      <span class="p-vista" aria-hidden="true">Consultar</span>
    </button>`).join("");
}
// Si la pieza está en el catálogo, abre su ficha; si no, consulta por WhatsApp.
$("curada").onclick = (e) => {
  const b = e.target.closest("[data-c]"); if (!b) return;
  const c = COL[+b.dataset.c], q = norm(c.nombre);
  const p = productos.find((x) => norm(x.nombre) === q) || productos.find((x) => esPropia(x) && norm(x.nombre).includes(q));
  if (p) abrirFicha(p.id); else window.open(linkWa(`¡Hola! Quería consultar por ${c.nombre}.`), "_blank", "noopener");
};
$("verTelas").onclick = () => { S.cat = (CONFIG.propias || [])[0] || ""; pintarChips(); pintarGrilla(); };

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
function pintarCats() {
  requestAnimationFrame(() => flechasCats());
  let L = categorias();
  // Se muestran todas las categorías de la tienda; las que todavía no tienen productos en la web dicen "Próximamente".
  $("cats").innerHTML = L.map((c) => `
    <button class="cat" data-cat="${esc(c.nombre)}" style="--c:${esc(c.color || "#E8A592")}">
      <div class="cat-mar"><div class="cat-img"><span class="sin">${esc(c.nombre.charAt(0))}</span>${c.imagen ? `<img src="${esc(c.imagen)}" alt="" loading="lazy" onerror="this.remove()">` : fotoDeCat(c.nombre)}</div></div>
      <div class="cat-pie"><div><h3>${esc(c.nombre)}</h3>${c.texto ? `<small>${esc(c.texto)}</small>` : ""}${cargado ? `<small>${c.n === 1 ? "1 modelo" : c.n ? c.n + " modelos" : "Próximamente"}</small>` : ""}</div><span class="va">${icoFlecha}</span></div>
    </button>`).join("");
  $("cats").querySelectorAll("img.baja").forEach((i) => (obs ? obs.observe(i) : cargarGrande(i)));
}
// Carrusel de categorías: flechas, deslizar con el dedo y avance solo cada 4 s (se pausa al tocarlo).
const cats = $("cats");
const paso = () => { const c = cats.querySelector(".cat"); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(cats).columnGap || 0) : 300; };
const alFinal = () => cats.scrollLeft + cats.clientWidth >= cats.scrollWidth - 8;
function moverCats(dir) {
  if (dir > 0 && alFinal()) cats.scrollTo({ left: 0 });
  else if (dir < 0 && cats.scrollLeft <= 8) cats.scrollTo({ left: cats.scrollWidth });
  else cats.scrollBy({ left: dir * paso() });
}
function flechasCats() { const hay = cats.scrollWidth > cats.clientWidth + 8; $("cAnt").hidden = $("cSig").hidden = !hay; }
$("cAnt").onclick = () => { moverCats(-1); pausaCats(); };
$("cSig").onclick = () => { moverCats(1); pausaCats(); };
let tCats = 0, pausaHasta = 0;
const pausaCats = (ms = 8000) => { pausaHasta = Date.now() + ms; };
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) tCats = setInterval(() => {
  if (Date.now() < pausaHasta || document.hidden || !(cats.scrollWidth > cats.clientWidth + 8)) return;
  const r = cats.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  moverCats(1);
}, 4000);
for (const ev of ["pointerdown", "touchstart", "wheel", "focusin"]) cats.addEventListener(ev, () => pausaCats(), { passive: true });
cats.addEventListener("mouseenter", () => pausaCats(60 * 60 * 1000));
cats.addEventListener("mouseleave", () => pausaCats(2000));
addEventListener("resize", flechasCats);
$("cats").onclick = (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; elegirCat(b.dataset.cat); $("productos").scrollIntoView(); };

/* ---------------- Filtros y grilla ---------------- */
function tarjeta(p, extra) {
  const st = stockDe(p), mods = (p.variantes || []).length, unico = mods === 1 && esUnica(p.variantes[0].nombre);
  return `<button class="prod${extra}${st ? "" : " agotado"}" data-p="${esc(p.id)}" aria-label="${esc(p.nombre)}, ${money(p.precio)}${st ? "" : ", agotado"}">
      <div class="p-foto">${imgProd(p)}<span class="marcas">${esPropia(p) ? '<span class="marca-p propia">Producción propia</span>' : ""}${st ? (st <= 2 ? '<span class="marca-p">Últimas unidades</span>' : "") : '<span class="marca-p agot">Agotado</span>'}</span>${st ? '<span class="p-vista" aria-hidden="true">Vista rápida</span>' : ""}</div>
      <div class="p-txt"><small>${esc(catDe(p))}</small><h3>${esc(p.nombre)}</h3><div class="p-pie"><b>${money(p.precio)}</b>${unico ? "" : `<span class="mods">${mods} ${mods === 1 ? "modelo" : "modelos"}</span>`}</div></div>
    </button>`;
}
function elegirCat(c) { S.cat = norm(c) === norm(S.cat) ? "" : c; pintarChips(); pintarGrilla(); }
function pintarChips() {
  const L = categorias().filter((c) => c.n > 0);
  $("chips").innerHTML = `<button class="chip" data-chip="" aria-pressed="${!S.cat}">Todos<small>${productos.length}</small></button>` +
    L.map((c) => `<button class="chip" data-chip="${esc(c.nombre)}" aria-pressed="${norm(S.cat) === norm(c.nombre)}">${esc(c.nombre)}<small>${c.n}</small></button>`).join("");
}
$("chips").onclick = (e) => { const b = e.target.closest("[data-chip]"); if (!b) return; S.cat = b.dataset.chip; pintarChips(); pintarGrilla(); };

function filtrados() {
  const w = norm(S.q).split(/\s+/).filter(Boolean);
  let L = productos.filter((p) => {
    if (S.cat && norm(catDe(p)) !== norm(S.cat)) return false;
    const t = norm(`${p.nombre} ${p.categoria} ${(p.variantes || []).map((v) => v.nombre + " " + (v.sku || "")).join(" ")}`);
    return w.every((x) => t.includes(x));
  });
  const hay = (p) => (stockDe(p) > 0 ? 1 : 0);
  const ord = {
    rel: (a, b) => hay(b) - hay(a) || esPropia(b) - esPropia(a) || ts(b) - ts(a) || a.nombre.localeCompare(b.nombre, "es"),
    nuevo: (a, b) => ts(b) - ts(a),
    menor: (a, b) => hay(b) - hay(a) || (a.precio || 0) - (b.precio || 0),
    mayor: (a, b) => hay(b) - hay(a) || (b.precio || 0) - (a.precio || 0)
  }[S.orden];
  return L.sort(ord);
}
function pintarGrilla() {
  if (!cargado) { $("grilla").innerHTML = Array.from({ length: 8 }, () => '<div><div class="esq"></div><div class="esq-t"></div></div>').join(""); return; }
  const L = filtrados();
  $("res").textContent = !productos.length ? "" : (S.q || S.cat) ? `${L.length === 1 ? "1 producto" : L.length + " productos"}${S.cat ? " en " + S.cat : ""}${S.q ? ` para “${S.q.trim()}”` : ""}` : "";
  if (!productos.length) { $("grilla").innerHTML = '<div class="vacio"><b>Muy pronto vas a ver los productos acá</b>Mientras tanto, escribinos por WhatsApp o Instagram.</div>'; return; }
  if (!L.length) { $("grilla").innerHTML = `<div class="vacio"><b>No encontramos productos</b>Probá con otra palabra${S.cat ? " o mirá todas las categorías" : ""}.<br><br><button class="btn-borde" data-limpiar>Ver todos</button></div>`; return; }
  $("grilla").innerHTML = L.map((p) => tarjeta(p, "")).join("");
  if (obs) $("grilla").querySelectorAll("img.baja").forEach((i) => obs.observe(i)); else $("grilla").querySelectorAll("img.baja").forEach(cargarGrande);
}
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
$("qCab").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("qCab").blur(); $("productos").scrollIntoView(); } });
$("q").addEventListener("input", () => { $("qCab").value = $("q").value; });
$("btnBuscar").onclick = () => { $("productos").scrollIntoView(); setTimeout(() => $("q").focus({ preventScroll: true }), 350); };

/* ---------------- Ficha de producto ---------------- */
const F = { p: null, v: null, q: 1 };
let volverA = null;
function abrirCapa(id) { volverA = document.activeElement; $(id).hidden = false; document.body.style.overflow = "hidden"; $(id).querySelector(".cerrar").focus(); }
function cerrarCapa(id) { $(id).hidden = true; if ($("capaProd").hidden && $("capaCarro").hidden) document.body.style.overflow = ""; volverA?.focus?.(); }
function abrirFicha(id) {
  const p = productos.find((x) => x.id === id); if (!p) return;
  F.p = p; F.q = 1;
  F.v = (p.variantes || []).find((v) => (+v.stock || 0) - enCarro(p.id, v.id) > 0) || p.variantes[0];
  $("fCat").textContent = catDe(p); $("fNom").textContent = p.nombre; $("fPrecio").textContent = money(p.precio);
  $("fFoto").innerHTML = okImg(p.imagen?.thumb) ? `<img src="${p.imagen.thumb}" alt="${esc(p.nombre)}" style="${pos(p.imagen)};filter:blur(4px)">` : `<span class="sin" style="position:absolute;inset:0;display:grid;place-items:center;color:var(--linea)">${icoFoto}</span>`;
  if (okImg(p.imagen?.thumb)) fotoGrande(p.id).then((s) => { const im = $("fFoto").querySelector("img"); if (s && im && F.p?.id === p.id) { im.src = s; im.style.filter = ""; } else if (im) im.style.filter = ""; });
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
  pintarPortadaDatos();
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
      <div><h3>${esc(l.p.nombre)}</h3><small>${unico ? "" : esc(l.v.nombre) + " · "}${money(l.p.precio)} c/u</small>
        <div class="stp"><button data-c="-1" data-k="${esc(l.pid)}|${esc(l.vid)}" aria-label="Uno menos" ${l.q <= 1 ? "disabled" : ""}>−</button><output>${l.q}</output><button data-c="1" data-k="${esc(l.pid)}|${esc(l.vid)}" aria-label="Uno más" ${l.q >= (+l.v.stock || 0) ? "disabled" : ""}>+</button></div></div>
      <div class="der">${money(l.p.precio * l.q)}<button class="quitar" data-x="${esc(l.pid)}|${esc(l.vid)}">Quitar</button></div>
    </div>`;
  }).join("");
  $("cTot").textContent = money(L.reduce((a, l) => a + l.p.precio * l.q, 0));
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
  const tot = L.reduce((a, l) => a + l.p.precio * l.q, 0), nom = $("cNombre").value.trim();
  const txt = ["¡Hola Vale Latidos! Quiero hacer este pedido:", "",
    ...L.map((l) => `• ${l.q} × ${l.p.nombre}${l.p.variantes.length === 1 && esUnica(l.v.nombre) ? "" : ` (${l.v.nombre})`} — ${money(l.p.precio * l.q)}`),
    "", `Total: ${money(tot)}`, ...(nom ? [`Nombre: ${nom}`] : []), "", "Lo armé desde la web."].join("\n");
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
  else if ($("menu").classList.contains("abierto")) menu(false);
});
function menu(abrir) { $("menu").classList.toggle("abierto", abrir); $("btnMenu").setAttribute("aria-expanded", abrir); }
$("btnMenu").onclick = () => menu(!$("menu").classList.contains("abierto"));
$("menu").onclick = (e) => { if (e.target.closest("a")) menu(false); };
addEventListener("scroll", () => $("cab").classList.toggle("sombra", scrollY > 8), { passive: true });

let tAviso = 0;
function avisar(t) { const a = $("aviso"); a.textContent = t; a.classList.add("ver"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), 2600); }

const wa = linkWa("¡Hola Vale Latidos! Quería hacer una consulta.");
$("waFlot").href = $("lnkWa").href = wa;
$("lnkIg").href = `https://instagram.com/${encodeURIComponent(CONFIG.instagram || "valelatidos")}`;
$("lugares").textContent = CONFIG.lugares || "";
$("anio").textContent = new Date().getFullYear();

pintarPortada(); pintarCurada(); pintarCats(); pintarGrilla(); pintarCarro();
