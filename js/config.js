// =====================================================================
// Vale Latidos — datos de la web que se cambian a mano.
// Para cambiar una foto: subí la imagen nueva a la carpeta img/ con el
// MISMO nombre (por ejemplo img/categorias/medias.jpg) y listo.
// =====================================================================
export const CONFIG = {
  // Número de WhatsApp para recibir los pedidos: código de país + área + número,
  // sin espacios ni signos. Ejemplo: "5493624123456". Si está vacío, el botón
  // abre WhatsApp para que la persona elija a quién mandar.
  whatsapp: "",

  instagram: "valelatidos",
  lugares: "Villa Ocampo, Santa Fe · Resistencia, Chaco",

  // Portada a todo el ancho: texto a la izquierda y la pieza destacada a la derecha.
  portada: {
    etiqueta: "HECHO A MANO · EDICIÓN LIMITADA",
    titulo: "Piezas textiles que acompañan tu cotidiano.",
    texto: "Neceseres, cartucheras, bolsos y mochilas que Vale diseña y confecciona en Villa Ocampo, Santa Fe.",
    boton: "Explorar colección",
    boton2: "Ver catálogo",
    sellos: ["Hecho a mano", "Tiradas cortas", "Pedidos por WhatsApp"],
    // Pieza destacada en el recuadro de la derecha. Si "nombre" coincide con un producto
    // de la app subido a la web, al tocarla se abre su ficha; si no, consulta por WhatsApp.
    nombre: "Neceser Hojas",
    foto: "img/coleccion/bolso-hojas.jpg",
    alt: "Neceser de lienzo estampado con hojas, Vale Latidos"
  },

  // Franja de beneficios debajo de la portada. Íconos: aguja, chat, caja, corazon.
  ventajas: [
    { icono: "aguja",   titulo: "Hecho a mano",        texto: "Confeccionado por Vale en Villa Ocampo" },
    { icono: "corazon", titulo: "Tiradas cortas",      texto: "Pocas unidades de cada modelo" },
    { icono: "chat",    titulo: "Pedidos por WhatsApp", texto: "Te respondemos personalmente" },
    { icono: "caja",    titulo: "Pago y entrega",      texto: "Los coordinamos con vos" }
  ],

  // Sección "Creaciones del Autor": texto a la izquierda y tres fotos a la derecha
  // (la primera grande). Para cambiar una foto, subila a img/ y cambiá "foto".
  // Si "nombre" coincide con un producto de la app subido a la web, al tocarla se abre su ficha;
  // si no, abre una consulta por WhatsApp.
  creaciones: {
    etiqueta: "EL OFICIO Y EL DETALLE",
    titulo: "Creaciones del Autor",
    lead: "Piezas de autor numeradas, confeccionadas a mano en pequeñas tiradas con textiles ilustrados.",
    texto: "Cada creación nace de una ilustración propia, estampada sobre lonas de algodón natural y confeccionada con cuidado artesanal. Ediciones únicas concebidas para perdurar en el día a día.",
    boton: "Conocer el proceso",
    enlace: "https://instagram.com/valelatidos",
    puntos: ["Confección 100% artesanal", "Materiales nobles y duraderos", "Series limitadas y numeradas"],
    piezas: [
      { nombre: "Neceser Hojas", titulo: "Edición N° 01 · Neceser Hojas", detalle: "Lienzo de algodón y herrajes de bronce", sello: "Edición de Autor", foto: "img/creaciones/neceser-hojas-taller.webp" },
      { nombre: "", titulo: "El taller · Proceso de confección", foto: "img/creaciones/el-taller.webp" },
      { nombre: "Mochila Oliva", titulo: "Mochila Lienzo Olive · Serie Limitada", foto: "img/creaciones/mochila-lienzo-olive.webp" }
    ]
  },


  // Categorías de producción propia: sus productos llevan la etiqueta "Producción propia"
  // y aparecen en la sección "Telas de autor".
  propias: ["Telas"],

  // Categorías del inicio. "nombre" tiene que ser igual a la categoría que se
  // usa en la app (no importan mayúsculas). El orden de acá es el de la web.
  categorias: [
    { nombre: "Telas",        texto: "Hecho por Vale",        imagen: "img/categorias/telas.jpg",        color: "#923E3E" },
    { nombre: "Individuales", texto: "Para la mesa",          imagen: "img/categorias/individuales.jpg", color: "#E8A592" },
    { nombre: "Medias",       texto: "Diseños que se notan",  imagen: "img/categorias/medias.jpg",       color: "#4A5D68" },
    { nombre: "Mantas",       texto: "Para abrigarse",        imagen: "img/categorias/mantas.jpg",       color: "#C98B9B" },
    { nombre: "Cuellitos",    texto: "Abrigan y combinan",    imagen: "img/categorias/cuellitos.jpg",    color: "#8FA9A0" },
    { nombre: "Escarapelas",  texto: "Fechas patrias",        imagen: "img/categorias/escarapelas.jpg",  color: "#6F8FB8" },
    { nombre: "Accesorios",   texto: "Detalles que suman",    imagen: "img/categorias/accesorios.jpg",   color: "#D9B44A" },
    { nombre: "Lencería",     texto: "Para todos los días",   imagen: "img/categorias/lenceria.jpg",     color: "#B98A8A" }
  ]
};
