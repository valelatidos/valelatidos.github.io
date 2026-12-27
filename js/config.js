// =====================================================================
// Vale Latidos — datos de la web que se cambian a mano.
// Para cambiar una foto: subí la imagen nueva a la carpeta img/ con el
// MISMO nombre (por ejemplo img/cat-medias.jpg) y listo.
// =====================================================================
export const CONFIG = {
  // Número de WhatsApp para recibir los pedidos: código de país + área + número,
  // sin espacios ni signos. Ejemplo: "5493624123456". Si está vacío, el botón
  // abre WhatsApp para que la persona elija a quién mandar.
  whatsapp: "",

  instagram: "valelatidos",
  lugares: "Villa Ocampo, Santa Fe · Resistencia, Chaco",

  // Portada: pieza destacada con visor 360°.
  portada: {
    etiqueta: "HECHO A MANO · EDICIÓN LIMITADA",
    titulo: "Piezas textiles que acompañan tu cotidiano.",
    texto: "Neceseres, cartucheras, bolsos, mochilas y accesorios confeccionados a mano en mi taller, con costuras cuidadas y tiradas cortas.",
    detalle: "Etiqueta de cuero · Cierre reforzado",
    boton2: "Ver creaciones",
    // Nombre del producto tal como está en la app. Si está subido a la web, la portada
    // muestra su precio y stock, y "Agregar al carrito" lo suma al pedido.
    producto: "Neceser Hojas",
    // Las vistas para girar cada pieza se cargan en "coleccion" (más abajo), con "vistas".
    // Esta lista queda para una secuencia 360° completa de la pieza destacada (opcional).
    frames: [
      // "img/neceser-360/01.webp",
      // "img/neceser-360/02.webp",
    ],
    foto: "img/NeceserHojas.webp",
    alt: "Neceser de lienzo estampado con hojas, Vale Latidos"
  },

  // Colección (sección "Hecho por Vale"): fotos de las piezas. Para sumar una, subí la foto
  // a img/coleccion/ y agregá una línea. Si la pieza está cargada en la app y subida a la web,
  // al tocarla se abre el catálogo; si no, abre una consulta por WhatsApp.
  coleccion: [
    { nombre: "Neceser Hojas",        foto: "img/coleccion/bolso-hojas.jpg",
      // Vistas para girar la pieza en la portada (en orden, dando la vuelta). Con 12 o más
      // fotos el giro se ve continuo y muestra grados; con pocas, muestra el nombre de cada vista.
      inicio: 1,
      vistas: [
        { foto: "img/vistas/neceser-hojas/1-frente.webp",        nombre: "Frente" },
        { foto: "img/vistas/neceser-hojas/2-tres-cuartos.webp",  nombre: "Tres cuartos" },
        { foto: "img/vistas/neceser-hojas/3-costado.webp",       nombre: "Costado" },
        { foto: "img/vistas/neceser-hojas/4-desde-arriba.webp",  nombre: "Desde arriba" }
      ] },
    { nombre: "Neceser Rosa viejo",   foto: "img/coleccion/neceser-rosa.jpg" },
    { nombre: "Neceser Arcos",        foto: "img/coleccion/neceser-arcos.jpg" },
    { nombre: "Cartuchera Rosa",      foto: "img/coleccion/cartuchera-rosa.jpg" },
    { nombre: "Mochila Oliva",        foto: "img/coleccion/mochila-oliva.jpg" },
    { nombre: "Neceser Celeste",      foto: "img/coleccion/neceser-celeste.jpg" },
    { nombre: "Cartuchera Gris",      foto: "img/coleccion/cartuchera-gris.jpg" },
    { nombre: "Neceser Durazno",      foto: "img/coleccion/neceser-durazno.jpg" }
  ],

  // Categorías de producción propia: sus productos llevan la etiqueta "Producción propia"
  // y aparecen en la sección "Telas de autor".
  propias: ["Telas"],

  // Categorías del inicio. "nombre" tiene que ser igual a la categoría que se
  // usa en la app (no importan mayúsculas). El orden de acá es el de la web.
  categorias: [
    { nombre: "Telas",        texto: "Hecho por Vale",      imagen: "", color: "#923E3E" },
    { nombre: "Individuales", texto: "Para la mesa",           imagen: "img/cat-individuales.jpg", color: "#E8A592" },
    { nombre: "Medias",       texto: "Diseños que se notan",   imagen: "img/cat-medias.jpg",       color: "#4A5D68" },
    { nombre: "Mantas",       texto: "Para abrigarse",         imagen: "", color: "#C98B9B" },
    { nombre: "Cuellitos",    texto: "Abrigan y combinan",     imagen: "", color: "#8FA9A0" },
    { nombre: "Escarapelas",  texto: "Fechas patrias",         imagen: "", color: "#6F8FB8" },
    { nombre: "Accesorios",   texto: "Detalles que suman",     imagen: "", color: "#D9B44A" },
    { nombre: "Lencería",     texto: "Para todos los días",    imagen: "", color: "#B98A8A" }
  ]
};
