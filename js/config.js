// =====================================================================
// Vale Latidos — datos de la web que se cambian a mano.
// Para cambiar una foto: subí la imagen nueva a la carpeta img/ con el
// MISMO nombre (por ejemplo img/categorias/medias.jpg) y listo.
// =====================================================================
export const CONFIG = {
  // Número de WhatsApp para recibir los pedidos: código de país + área + número,
  // sin espacios ni signos. Ejemplo: "5493624123456". Si está vacío, el botón
  // abre WhatsApp para que la persona elija a quién mandar.
  whatsapp: "5493482242290",   // Valeria: 3482 242290 (formato internacional: 54 9 + característica + número)

  instagram: "valelatidos",
  lugares: "Villa Ocampo, Santa Fe · Resistencia, Chaco",

  // Portada a todo el ancho: texto a la izquierda y la pieza destacada a la derecha.
  portada: {
    etiqueta: "HECHO A MANO · EDICIÓN LIMITADA",
    titulo: "Diseñado y cosido a mano, pieza por pieza.",
    texto: "Ilustraciones propias estampadas en lona de algodón, confeccionadas por Vale en Villa Ocampo, Santa Fe.",
    boton: "Explorar colección",
    boton2: "Ver catálogo",
    // Foto de fondo de la portada (horizontal, 1344 x 756) y la pieza que se compra al tocarla.
    // "zona" es el lugar de la pieza en la foto, en % (izquierda, arriba, ancho, alto).
    // "foco" es el punto que siempre queda a la vista en pantallas angostas (celular).
    nombre: "Porta cosméticos Ana",
    producto: "Porta cosméticos Ana", // nombre exacto del producto en la app que se abre al tocar el neceser
    foto: "img/hero-neceser-arcos.webp?v=4",
    alt: "Mujer sosteniendo un neceser Vale Latidos con estampa de arcos",
    zona: { x: 48, y: 45, w: 27.5, h: 28 },
    foco: { x: 64, y: 55 }
  },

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
      { nombre: "Neceser Maru", producto: "Neceser Maru", titulo: "Edición N° 01 · Neceser Maru", detalle: "Lienzo de algodón y herrajes de bronce", sello: "Edición de Autor", foto: "img/creaciones/neceser-hojas-taller.webp?v=2" },
      { nombre: "", titulo: "El taller · Proceso de confección", foto: "img/creaciones/el-taller.webp?v=2" },
      { nombre: "Mochila Oliva", producto: "Mochila Urbana", titulo: "Mochila Lienzo Olive · Serie Limitada", foto: "img/creaciones/mochila-lienzo-olive.webp?v=2" }
    ]
  },


  // Categorías de producción propia: sus productos llevan la etiqueta "Producción propia"
  // y aparecen en la sección "Telas de autor".
  propias: ["Telas"],
  // Subdivisiones dentro de una categoría. Cada producto entra según cómo empieza su código en la app
  // (por ejemplo PEL-004 → Peluche). Los que no coinciden se ven igual en "Todas".
  subcategorias: {
    Medias: [
      { nombre: "3/4", codigo: "3/4" },
      { nombre: "Antideslizantes", codigo: "ANT" },
      { nombre: "Medias cortas", codigo: "CORT" },
      { nombre: "Peluche", codigo: "PEL" },
      { nombre: "Soquetes", codigo: "SOQ" }
    ],
    Cuellitos: [
      { nombre: "Adulto", codigo: "ADUL" },
      { nombre: "Bebé", codigo: "BEBE" },
      { nombre: "Estándar", codigo: "EST" }
    ]
  },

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
