# Vale Latidos: página web

Página web para clientes de Vale Latidos: catálogo, fichas de producto, pedido por WhatsApp y portada editable desde la app.
Funciona con GitHub Pages y lee los datos de Firebase (Firestore, plan gratuito Spark). No tiene panel propio: todo se maneja desde la app de gestión.

- Web: https://valelatidos.com.ar
- App de gestión: https://valelatidos.com.ar/app/ (repositorio `valelatidos/app`)

No usa nada para compilar: son archivos HTML, CSS y JavaScript que se suben tal cual.

## Archivos

- `index.html`: estructura de la página (barra, menú lateral, portada, categorías, catálogo, Creaciones del Autor, cómo pedir, pie, ficha de producto y bolsa). También tiene la vista previa para compartir (título, texto e imagen que muestran WhatsApp y las redes).
- `css/web.css`: estilos (colores de la marca, tipografías Fraunces y Plus Jakarta Sans, versión celular).
- `js/web.js`: todo lo que se mueve: lee el catálogo, arma categorías y tarjetas, buscador, filtros, fichas, galería, bolsa y mensaje de WhatsApp.
- `js/config.js`: datos que se cambian a mano: WhatsApp, Instagram, textos y fotos originales de la portada y de Creaciones del Autor, categorías con su foto y subdivisiones.
- `js/firebase-config.js`: configuración pública del proyecto `vale-latidos`. No es secreta: la seguridad la dan las reglas de Firestore.
- `CNAME`: el dominio propio (`valelatidos.com.ar`). No borrar: sin este archivo la web vuelve a `valelatidos.github.io`.

### Imágenes
- `img/logo.png`, `img/icono.png`: logo e ícono de la pestaña.
- `img/hero-neceser-arcos.webp`: foto original de la portada.
- `img/creaciones/*.webp`: fotos originales de Creaciones del Autor.
- `img/categorias/*.jpg`: fotos de respaldo de cada categoría (se usan si la app no subió una).
- `img/compartir.jpg`: imagen que aparece al compartir el link (1200 × 630).
- `img/coleccion/`, `img/NeceserHojas.webp`, `img/estampa-*.jpg`: sin uso actualmente.

## Funciones

### Barra y menú
- Barra flotante con menú ☰, logo, buscador y bolsa. En el celular, el buscador se reemplaza por una lupa.
- Menú lateral: Inicio, Categorías (con cada categoría y sus subdivisiones), Creaciones del Autor y Contacto. El orden se elige desde la app.

### Buscador
- Sugerencias mientras se escribe: categorías, tipos y productos con foto y precio.
- Entiende plurales, acentos y errores comunes ("nesecer", "cueyito", "sokete").
- Si lo buscado es una categoría, muestra primero esa categoría y no mezcla productos que solo se parecen en el nombre.
- "Ver los resultados" y Enter buscan en todo el catálogo.

### Portada
- Foto, textos y producto que se abre al tocarla: se editan desde la app ("Portada de la web"). Si no hay nada guardado, usa lo de `config.js`.
- Al tocar el producto de la foto, hace un pequeño zoom y abre su ficha.

### Categorías
- Debajo de la portada, con la foto de portada que se elige en la app para cada una.

### Catálogo (Todos los productos)
- Filtros por categoría y por subdivisión (Medias: 3/4, Antideslizantes, Medias cortas, Peluche, Soquetes; Cuellitos: Adulto, Bebé, Estándar). Cada producto entra en una subdivisión según cómo empieza su código en la app (por ejemplo `PEL-004` va a Peluche).
- Orden: destacados, más nuevos, menor precio o mayor precio.
- En "Todos" muestra de a 12 productos (8 en el celular), con el botón "Ver más productos".
- Tarjetas con un solo cartel por producto: Agotado, descuento (-X%), Últimas unidades o Producción propia.
- En la compu, al pasar el mouse por un producto con varias fotos, se van pasando solas.

### Ficha del producto
- Galería con todas las fotos (se desliza en el celular, flechas en la compu).
- Precio con descuento (precio anterior tachado), descripción, cantidad y stock disponible.
- Botones "Agregar al pedido" y "Consultar por WhatsApp".
- Si el producto no tiene precio, dice "Precio a consultar por WhatsApp".

### Creaciones del Autor
- Debajo del catálogo. Textos y 3 fotos editables desde la app; cada foto abre su producto.

### Pedido (bolsa)
- Se guarda en el navegador del cliente, así no se pierde al recargar.
- "Enviar pedido por WhatsApp" arma el mensaje con productos, cantidades, precios y total, y lo abre en el WhatsApp de Vale.

## De dónde salen los datos

La web solo lee; nunca escribe en la base. Todo lo carga la app de gestión.

- `catalogo/{id}`: productos visibles (nombre, categoría, código, precio, descuento, descripción, fotos chicas, variantes con stock).
- `catalogo/_cat-{categoria}`: fotos de portada de las categorías.
- `catalogo/_web`: textos de la portada, Creaciones del Autor y orden del menú.
- `fotos/{id}` y `fotos/{id}__{clave}`: fotos grandes de cada producto.
- `fotos/_web-hero` (y sus partes `-1`, `-2`…) y `fotos/_web-p0..p2`: fotos de la portada y de Creaciones del Autor.

## Cambios frecuentes

- **Productos, precios, fotos, descuentos, descripciones:** desde la app, y después tocar "Subir a la web".
- **Portada, Creaciones del Autor y orden del menú:** desde la app, en "Portada de la web", y tocar "Guardar en la web".
- **WhatsApp, Instagram, subdivisiones o textos originales:** en `js/config.js`. Después de editar, subir el número de versión (`?v=`) donde se importa ese archivo para que los navegadores tomen el cambio.

## Dominio

- `valelatidos.com.ar`, registrado en NIC Argentina. Se renueva una vez por año.
- DNS en Cloudflare: 4 registros A a GitHub Pages (185.199.108.153, .109, .110, .111) y CNAME `www` a `valelatidos.github.io`, todos en "DNS only" (nube gris).
- En GitHub > Settings > Pages: dominio `valelatidos.com.ar` con "Enforce HTTPS" activado.

No subir contraseñas, claves de cuentas de servicio ni datos de clientes a este repositorio.
