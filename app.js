// HELPER CON DETECCIÓN AUTOMÁTICA DE EXTENSIÓN Y VARIANTES DE NOMBRE (OPTIMIZADO PARA MÓVIL)
function construirRutas(carpetaBase, prefijo, letras = ["A", "B", "C", "D", "E"]) {
    const prefLimpio = prefijo.trim();
    const prefSinEsp = prefLimpio.replace(/\s+/g, "");
    const prefGuionBajo = prefLimpio.replace(/\s+/g, "_");
    const variantesPrefijo = [...new Set([prefLimpio, prefSinEsp, prefGuionBajo, prefLimpio.toLowerCase()])];
    const extensiones = ["png", "jpg", "jpeg", "webp", "PNG", "JPG"];

    return letras.map(letra => {
        const L = letra.toUpperCase();
        const l = letra.toLowerCase();
        const candidatos = [];

        // 1. Prioridad máxima: estructura estándar del proyecto (ej. img/HERRAMIENTAS/P41/P41.A.png)
        variantesPrefijo.forEach(pref => {
            extensiones.forEach(ext => {
                candidatos.push(`${carpetaBase}/${pref}/${pref}.${L}.${ext}`);
            });
        });

        // 2. Variantes secundarias habituales (_, -, sin punto o letra minúscula)
        variantesPrefijo.forEach(pref => {
            ["png", "jpg", "jpeg", "webp"].forEach(ext => {
                candidatos.push(`${carpetaBase}/${pref}/${pref}_${L}.${ext}`);
                candidatos.push(`${carpetaBase}/${pref}/${pref}-${L}.${ext}`);
                candidatos.push(`${carpetaBase}/${pref}/${pref}${L}.${ext}`);
                candidatos.push(`${carpetaBase}/${pref}/${pref}.${l}.${ext}`);
                candidatos.push(`${carpetaBase}/${pref}/${L}.${ext}`);
                candidatos.push(`${carpetaBase}/${pref}.${L}.${ext}`);
            });
        });

        const unicos = [...new Set(candidatos)];
        return {
            principal: unicos[0],
            alternativas: unicos.slice(1),
            valida: true
        };
    });
}

const RUTA_PDF_DETALLES = "DETALLES_PRODUCTO.pdf";
let detallesPorCodigoPDF = {};
let textoCompletoPDF = "";

async function cargarDetallesDesdePDF() {
    if (!window.pdfjsLib) {
        return;
    }

    try {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

        const loadingTask = window.pdfjsLib.getDocument(RUTA_PDF_DETALLES);
        const pdf = await loadingTask.promise;

        const paginasTexto = [];
        for (let numPag = 1; numPag <= pdf.numPages; numPag++) {
            const page = await pdf.getPage(numPag);
            const content = await page.getTextContent();
            const strings = content.items.map(item => item.str).join(" ");
            paginasTexto.push(strings);
        }

        textoCompletoPDF = paginasTexto.join("\n").replace(/\s+/g, " ").trim();

        const regexBloques = /(Onn Watch|P0\.\d+|P\d+|J\d+|T\d+|A\d+)\s*[:\-–—]?\s*([\s\S]*?)(?=(?:\b(?:Onn Watch|P0\.\d+|P\d+|J\d+|T\d+|A\d+)\b\s*[:\-–—]?)|$)/gi;
        let match;
        while ((match = regexBloques.exec(textoCompletoPDF)) !== null) {
            const cod = match[1].trim().toUpperCase();
            const cuerpo = match[2].trim();
            if (cuerpo.length > 5) {
                detallesPorCodigoPDF[cod] = cuerpo;
            }
        }

        productos.forEach(prod => {
            const clave = String(prod.codigo || "").trim().toUpperCase();
            if (detallesPorCodigoPDF[clave]) {
                prod.descripcionPDF = detallesPorCodigoPDF[clave];
            }
        });
    } catch (err) {
        console.warn("No se pudo leer DETALLES_PRODUCTO.pdf:", err);
    }
}

function crearHerramienta({ id, carpetaNum, codigoPersonalizado = null, carpetaPersonalizada = null, nombre, precio, descripcion, letras = ["A", "B", "C", "D", "E"] }) {
    const prefijo = codigoPersonalizado || `P${carpetaNum}`;
    const carpeta = carpetaPersonalizada || prefijo;
    return {
        id,
        codigo: prefijo,
        nombre,
        categoria: "herramientas",
        precio,
        descripcion,
        imagenes: construirRutas("img/HERRAMIENTAS", carpeta, letras)
    };
}

function crearJuguete({ id, num, codigoPersonalizado = null, carpetaPersonalizada = null, nombre, precio, descripcion, letras = ["A", "B", "C", "D", "E"] }) {
    const prefijo = codigoPersonalizado || `J${num}`;
    const carpeta = carpetaPersonalizada || prefijo;
    return {
        id,
        codigo: prefijo,
        nombre,
        categoria: "juguetes",
        precio,
        descripcion,
        imagenes: construirRutas("img/JUGUETERÍA", carpeta, letras)
    };
}

function crearTecnologia({ id, num, codigoPersonalizado = null, carpetaPersonalizada = null, nombre, precio, descripcion, letras = ["A", "B", "C", "D", "E"] }) {
    const prefijo = codigoPersonalizado || `T${num}`;
    const carpeta = carpetaPersonalizada || prefijo;
    return {
        id,
        codigo: prefijo,
        nombre,
        categoria: "tecnologia",
        precio,
        descripcion,
        imagenes: construirRutas("img/TECNOLOGÍA", carpeta, letras)
    };
}

function crearArteHogar({ id, num, nombre, precio, descripcion, letras = ["A", "B", "C", "D", "E"] }) {
    const prefijo = `A${num}`;
    return {
        id,
        codigo: prefijo,
        nombre,
        categoria: "arte-hogar",
        precio,
        descripcion,
        imagenes: construirRutas("img/ARTE Y HOGAR", prefijo, letras)
    };
}

function obtenerUrlImagen(itemImg) {
    if (!itemImg) return "";
    if (typeof itemImg === "string") return itemImg;
    if (itemImg._urlResuelta) return itemImg._urlResuelta;
    return itemImg.principal;
}

function manejarErrorImagen(imgElement, itemImg, alFallarDefinitivo = null) {
    if (!itemImg || typeof itemImg === "string") {
        if (alFallarDefinitivo) alFallarDefinitivo();
        return;
    }

    const idxActual = Number(imgElement.dataset.altIdx || "0");
    if (idxActual < itemImg.alternativas.length) {
        const siguienteUrl = itemImg.alternativas[idxActual];
        imgElement.dataset.altIdx = String(idxActual + 1);
        imgElement.src = siguienteUrl;
    } else {
        itemImg.valida = false;
        if (alFallarDefinitivo) {
            alFallarDefinitivo();
        }
    }
}

// 1. BASE DE DATOS OFICIAL
const productos = [
    // ================= HERRAMIENTAS (P0.1 - P0.6 y P1 - P47) =================
    crearHerramienta({
        id: 1, carpetaNum: "0.1",
        nombre: "Soporte 4 Brazos Escualizable P6 de 43 a 85 Pulgadas",
        precio: 89900,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad de pantalla: Televisores LED, LCD, OLED y QLED de 43" a 85" (según estándar VESA y peso).
- Alta capacidad de carga: Soporta hasta 45,5 kg (100 lbs) en estructura metálica reforzada con pintura electrostática negra.
- Movimiento completo (Full Motion): extensible y retráctil (aprox. 5,8 cm a 50 cm), inclinación vertical de +3° a -5° (o +8°/-5° según versión), giro lateral y nivelación de ±3°.
- Estándar VESA universal: compatible desde 200x200 mm hasta 600x400 mm.
- Acabado limpio: incluye canaletas para ocultar cables y kit de tornillería.
‼ Servicio adicional de instalación de soporte TV por $49.900; instalación de línea blanca (lavadoras, secadoras, nevecones, cambio de filtro, etc.) a convenir según servicio e insumos.`
    }),
    crearHerramienta({
        id: 2, carpetaNum: "0.2",
        nombre: "Soporte Doble Brazo Escualizable P4 de 32 a 65 Pulgadas",
        precio: 69900,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad de pantalla: Televisores de 32" a 65".
- Capacidad máxima de carga: hasta 27,2 kg (60 lbs).
- Estándar VESA: compatible desde 100x100 mm hasta 400x400 mm.
- Movimiento completo (Full Motion): brazo extensible hasta 400 mm, giro lateral de 180°, inclinación +8° / -5° y nivelación +4° / -4°.
- Color: estructura negra con acabado firme.
‼ Servicio adicional de instalación de soporte TV por $49.900; instalación de línea blanca a convenir según servicio e insumos.`
    }),
    crearHerramienta({
        id: 3, carpetaNum: "0.3",
        nombre: "D2F Base Fija 32 a 65 Pulgadas",
        precio: 39900,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad: Televisores LED, LCD, OLED y Smart TV de 32" a 65".
- Estándar VESA: desde 100x100 mm hasta 400x400 mm (incluye 200x200, 300x300 y 400x400 mm).
- Material y acabado: acero laminado en frío con pintura electrostática negra anticorrosión.
- Perfil ultra compacto: distancia aproximada de 2,5 a 3 cm a la pared.
- Seguridad e instalación: enganche rápido con seguros inferiores anti-caída, nivel de burbuja integrado y kit de chazos y tornillos.
‼ Servicio adicional de instalación de soporte TV por $49.900; instalación de línea blanca a convenir según servicio e insumos.`
    }),
    crearHerramienta({
        id: 4, carpetaNum: "0.4",
        nombre: "C2T Inclinación 32 a 65 Pulgadas",
        precio: 69900,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad: Televisores LED, LCD, OLED y QLED de 32" a 65".
- Capacidad máxima de carga: hasta 36,4 kg (80 lbs).
- Estándar VESA: desde 100x100 mm hasta 400x400 mm.
- Ángulo de inclinación: ajuste vertical de +10° a -5° para reducir reflejos.
- Perfil bajo: mantiene el televisor a aprox. 3,5 a 4 cm de la pared e incluye kit de tornillería.
‼ Servicio adicional de instalación de soporte TV por $49.900; instalación de línea blanca a convenir según servicio e insumos.`
    }),
    crearHerramienta({
        id: 5, carpetaNum: "0.5",
        nombre: "CT100 de 43 a 120 Pulgadas",
        precio: 129900,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad: Televisores LED, LCD, OLED, QLED y pantallas comerciales de 43" hasta 120".
- Construcción reforzada: acero laminado de calibre grueso con pintura electrostática negra.
- Estándar VESA: patrones amplios de gran formato hasta 800x600 mm o 900x600 mm.
- Capacidad de carga: alta resistencia hasta 120 kg.
- Montaje inclinable con sistema de bloqueo anti-deslizamiento y kit de chazos y tornillería.
‼ Servicio adicional de instalación de soporte TV por $49.900; instalación de línea blanca a convenir según servicio e insumos.`
    }),
    crearHerramienta({
        id: 6, carpetaNum: "0.6",
        nombre: "D3F de 43 a 80 Pulgadas Fija",
        precio: 59900,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad: Televisores LED, LCD, OLED y QLED de 43" a 80".
- Diseño fijo ultradelgado (Low Profile) para una vista limpia y pegada a la pared.
- Construcción reforzada en acero laminado en frío con acabado negro electrostático.
- Estándar VESA universal de gran formato (desde 200x200 mm hasta 600x400 mm).
- Rieles con seguro inferior anti-caída e incluye kit completo de chazos y tornillería.`
    }),
    crearHerramienta({
        id: 7, carpetaNum: 1,
        nombre: "Kit de Destornilladores Trinquete 24 en 1 Multifuncional",
        precio: 48900,
        descripcion: `CARACTERÍSTICAS
- Brocas magnéticas con potentes imanes para sujetar tornillos.
- Apriete rápido y eficiente que reduce la fatiga en la mano.
- Mango modular flexible, desmontable y adaptable.
- Fabricado en acero S2 y cromo vanadio de alta durabilidad.
- Estuche ordenado de 16 cm (largo) x 9 cm (ancho).
‼ Incluye puntas Phillips (PH), ranuradas (SL), Torx (T) y hexagonales (H) ideales para electrónica, mobiliario y reparaciones en general.`
    }),
    crearHerramienta({
        id: 8, carpetaNum: 2,
        nombre: "Linterna LED Multifuncional con Herramientas y Panel Solar",
        precio: 52900,
        descripcion: `CARACTERÍSTICAS
- Batería recargable integrada de 2400 mAh (carga aprox. de 2 a 3 horas).
- Fabricada en materiales resistentes ABS + PS.
- Herramientas organizadas y fáciles de transportar: alicate, destornillador, dados o copas metálicas y más.
- 5 modos de iluminación diferentes.
‼ Incorpora lámpara LED/COB recargable con carga solar y puerto USB Tipo-C, ideal para emergencias, camping, trabajo o cortes de energía.`
    }),
    crearHerramienta({
        id: 9, carpetaNum: 3,
        nombre: "Juego Set de Ratchet 1/2 Extensor 12 PCS",
        precio: 48900,
        descripcion: `CARACTERÍSTICAS
- 12 unidades de llaves de enchufe con mango en H.
- Aleación de acero de vanadio cromado de alta resistencia.
- Diseño de ángulo interior de arco que mejora la torsión.
- Barra de extensión para alcanzar zonas de difícil acceso.
- Caja metálica de 29 x 11 cm.
‼ Mango de trinquete de fácil manejo y buena aplicación de fuerza, ideal para mantenimiento y reparación automotriz o doméstica.`
    }),
    crearHerramienta({
        id: 10, carpetaNum: 4,
        nombre: "Linterna Lampara Luz LED Frontal Manos Libres Recargable",
        precio: 23900,
        descripcion: `CARACTERÍSTICAS
- Resistente a la lluvia, alta potencia y larga duración.
- Luz blanca de largo alcance e iluminación remota.
- Paneles reflectantes especiales con control de brillo adaptable a distintos entornos.
‼ Ideal para actividades nocturnas, caminatas o emergencias. Pocas unidades disponibles.`
    }),
    crearHerramienta({
        id: 11, carpetaNum: 5,
        nombre: "Taladro de Impacto Nanwei Inalambrico Doble Bateria 20V",
        precio: 184900,
        descripcion: `CARACTERÍSTICAS
- Batería recargable de 20 V de iones de litio (doble batería).
- Encastre cuadrado de 1/2" y torque máximo de 350 Nm.
- Velocidad en vacío de aprox. 0–2200 rpm con luz LED de trabajo.
‼ Combina funciones de llave de impacto y destornillador para tuercas, pernos automotrices y fijaciones de construcción.`
    }),
    crearHerramienta({
        id: 12, carpetaNum: 6,
        nombre: "Barra de Luz LED Lampara de Trabajo con Gancho Magnetico",
        precio: 44900,
        descripcion: `CARACTERÍSTICAS
- Fabricada en ABS resistente, recargable por USB y protección IP65.
- Hasta 12 horas de funcionamiento y carga rápida.
- Doble imán giratorio en los extremos para fijación horizontal o vertical manos libres.
‼ Tecnología LED COB con ajuste de intensidad lumínica, ideal para mecánica, reparaciones y apagones.`
    }),
    crearHerramienta({
        id: 13, carpetaNum: 7,
        nombre: "Hidrolavadora Alta Presion 6 Chorros Doble Bateria 48V",
        precio: 73900,
        descripcion: `CARACTERÍSTICAS
- Doble batería recargable de 48V y potencia de 1000 W.
- Presión máxima de 450 PSI con boquilla de 6 chorros.
- Cuerpo compacto y ligero en ABS.
‼ Limpieza portátil y sin cables para autos, patios, bicicletas y exteriores de forma rápida y práctica.`
    }),
    crearHerramienta({
        id: 14, carpetaNum: 8,
        nombre: "Set Combinado Copas de Herramienta Ratchet 40 Piezas",
        precio: 25900,
        descripcion: `CARACTERÍSTICAS
- Incluye 12 dados métricos de 1/4", 12 dados SAE de 1/4", 3 dados métricos de 3/8", 3 dados SAE de 3/8" y accesorios.
- Mango de trinquete de 3/8" de alta precisión y adaptador incluido.
‼ Kit versátil y compacto para mecánica ligera, electricistas, hogar y bricolaje.`
    }),
    crearHerramienta({
        id: 15, carpetaNum: 9,
        nombre: "Multimetro Digital Tester Medidor XL830L",
        precio: 32000,
        descripcion: `CARACTERÍSTICAS
- Mide voltaje DC/AC, corriente continua y resistencia con pantalla LCD clara.
- Protección contra sobrecargas en todos los rangos y prueba de continuidad con zumbador.
- Rangos: DC hasta 600V, AC 200V/600V, corriente hasta 10A, resistencia hasta 2MΩ.
- Indicador de batería baja; opera con batería de 9V (no incluida); medidas aprox. 13 x 7 x 3 cm.`
    }),
    crearHerramienta({
        id: 16, carpetaNum: 10,
        nombre: "Baston Tambo Extensible Seguridad 60cm",
        precio: 24900,
        descripcion: `CARACTERÍSTICAS
- Longitud extensible hasta 60 cm en diseño compacto y ligero.
- Material resistente y punta reforzada con función rompevidrios para emergencias.
- Incluye estuche con funda protectora negra.
‼ Práctico para llevar y contar con un apoyo confiable en situaciones de emergencia.`
    }),
    crearHerramienta({
        id: 17, carpetaNum: 11,
        nombre: "Taladro Inalambrico Doble Bateria 48V Percutor Set de Copas",
        precio: 99900,
        descripcion: `CARACTERÍSTICAS
- Incluye doble batería recargable 48V, set de copas y mandril metálico.
- Función percutor para concreto y ladrillo, además de modo atornillador.
- Empuñadura soft grip ergonómica para mayor comodidad y control.
‼ Herramienta versátil y de buena autonomía para perforación y fijación en el hogar o taller.`
    }),
    crearHerramienta({
        id: 18, carpetaNum: 12,
        nombre: "Kit Juego de Herramientas 27 Piezas con Estuche Multifuncional",
        precio: 58000,
        descripcion: `CARACTERÍSTICAS
- Incluye 27 piezas organizadas en estuche: sierra para metales, probador eléctrico digital, llaves hexagonales, cinta métrica (2 m), destornilladores de precisión y estándar, cinta aislante, bisturí, antorcha, alicates, martillo (8 oz), tijera, linterna y llave ajustable.
‼ Kit completo y ordenado para reparaciones cotidianas en casa, oficina o taller.`
    }),
    crearHerramienta({
        id: 19, carpetaNum: 13,
        nombre: "Cortador Manual Portatil de Azulejos de Vidrio Ceramico",
        precio: 45000,
        descripcion: `CARACTERÍSTICAS
- Corta vidrio, cerámica y porcelanato con acabados limpios y precisos.
- Diseño ergonómico y portátil con mecanismo ajustable y hoja de alta durabilidad.
- Medidas aprox.: 16,5 x 6,5 x 3,5 cm; peso: 204 g.
‼ Ideal para trabajos de remodelación, instalación y cortes rápidos sin herramientas voluminosas.`
    }),
    crearHerramienta({
        id: 20, carpetaNum: 14,
        nombre: "Kit Maletin Compresor de Aire y Herramientas Portatil",
        precio: 89900,
        descripcion: `CARACTERÍSTICAS
- Compresor portátil y ligero con toma de 12 V para inflar llantas de autos, motos, bicicletas y balones.
- Diseño compacto fácil de guardar en el maletero o llevar de viaje.
- Compatible con distintos tipos de válvula para emergencias o uso diario.`
    }),
    crearHerramienta({
        id: 21, carpetaNum: 15,
        nombre: "Iniciador Arrancador Baterias Carro Compresor",
        precio: 138000,
        descripcion: `CARACTERÍSTICAS
- Compatibilidad de 12V o superior, potencia nominal de 300W y banco de energía de 9600 mAh.
- Tres modos de iluminación (linterna y luces SOS), fabricado en plástico y acero inoxidable.
- Incluye iniciador con linterna, compresor, cables de carga, cigarrera 12V, cables para celular, pinzas para batería, estuche y manual.`
    }),
    crearHerramienta({
        id: 22, carpetaNum: 16,
        nombre: "Multiherramienta Martillo Hacha Portatil",
        precio: 29900,
        descripcion: `CARACTERÍSTICAS
- Combina hacha, martillo, encendedor de fuego, llave y abrebotellas en un diseño compacto.
- Mango ergonómico que reduce la fatiga y facilita su transporte en mochila o vehículo.
‼ Ideal para camping, actividades al aire libre y emergencias.`
    }),
    crearHerramienta({
        id: 23, carpetaNum: 17,
        nombre: "Taladro Inalambrico Percutor 2 Baterias con Herramienta",
        precio: 118000,
        descripcion: `CARACTERÍSTICAS
- Incluye 2 baterías de 21V, cargador de carga rápida, mandril de 1/2" (13 mm) y par máximo de 550 in-lbs.
- 2 rangos de velocidad (0-2,400 / 0-2,900 rpm) con función percutor.
‼ Potencia y libertad de movimiento para trabajos exigentes de perforación y atornillado.`
    }),
    crearHerramienta({
        id: 24, carpetaNum: 18,
        nombre: "Compresor de Aire Carsun Portatil Potente",
        precio: 78900,
        descripcion: `CARACTERÍSTICAS
- Equipo portátil y ligero de 12 V para inflar llantas de auto, moto, bicicleta y balones en minutos.
- Tamaño compacto fácil de transportar y almacenar.
‼ Práctico para viajes, talleres y uso cotidiano.`
    }),
    crearHerramienta({
        id: 25, carpetaNum: 19,
        nombre: "Ducha Valvula Grifo Doble Salida Baño Inodoro",
        precio: 57000,
        descripcion: `CARACTERÍSTICAS
- Fabricada en acero inoxidable / material metálico con acabado gris resistente y fácil de limpiar.
- Válvula bidireccional de doble manija para alternar el flujo entre rociado manual y grifo.
‼ Útil para higiene personal, baño de mascotas y limpieza en el baño.`
    }),
    crearHerramienta({
        id: 26, carpetaNum: 20,
        nombre: "Sopladora Inalambrica Larga 2 Baterias",
        precio: 74000,
        descripcion: `CARACTERÍSTICAS
- Diseño inalámbrico, liviano y ergonómico con tubo largo para mayor alcance.
- Incluye 2 baterías recargables para buena autonomía sin cables.
‼ Ideal para limpiar hojas, polvo y residuos en patios, jardines, garajes y exteriores.`
    }),
    crearHerramienta({
        id: 27, carpetaNum: 21,
        nombre: "Linterna Tactica Grande Potente Coba CB-G910",
        precio: 109500,
        descripcion: `CARACTERÍSTICAS
- Capacidad indicada de 28800 mAh, LED de alto brillo y alcance de hasta 300 metros.
- Modos de luz alta, luz baja, zoom y parpadeo; cuerpo en aleación de aluminio con anillo protector.
- Entrada y salida USB para carga y respaldo.`
    }),
    crearHerramienta({
        id: 28, carpetaNum: 22,
        nombre: "Destornillador Inalambrico con Accesorios",
        precio: 38900,
        descripcion: `CARACTERÍSTICAS
- Batería recargable con giro reversible (atornilla y desatornilla).
- Incluye puntas intercambiables para distintos tipos de tornillos.
- Diseño liviano y ergonómico ideal para muebles, electrodomésticos y reparaciones en casa.`
    }),
    crearHerramienta({
        id: 29, carpetaNum: 23,
        nombre: "Contadora de Billetes Profesional",
        precio: 212000,
        descripcion: `CARACTERÍSTICAS
- Conteo rápido y preciso con funciones de acumulación y suma automática.
- Detección de billetes falsos mediante luz UV, infrarrojo y magnético.
- Pantalla digital clara y diseño compacto para mostradores, comercios y oficinas.`
    }),
    crearHerramienta({
        id: 30, carpetaNum: 24,
        nombre: "Linterna Emergencia Solar y Dinamo",
        precio: 28000,
        descripcion: `CARACTERÍSTICAS
- Doble sistema de carga: panel solar integrado y dinamo manual.
- Iluminación LED de alta potencia con gancho para colgar o sujetar.
‼ Ideal para camping, cortes de luz y emergencias.`
    }),
    crearHerramienta({
        id: 31, carpetaNum: 25,
        nombre: "Candado Disco Moto Alarma Pesado LK603",
        precio: 47500,
        descripcion: `CARACTERÍSTICAS
- Candado de seguridad para freno de disco con alarma sonora integrada de alta potencia.
- Cuerpo metálico reforzado resistente a golpes e intentos de manipulación.
- Incluye llaves y mecanismo de bloqueo rápido.
‼ Ideal para proteger motocicletas en parqueaderos, calles o viajes.`
    }),
    crearHerramienta({
        id: 32, carpetaNum: 26,
        nombre: "Guaya Seguridad Moto Cadena con Llave",
        precio: 26000,
        descripcion: `CARACTERÍSTICAS
- Cable/cadena de acero resistente con recubrimiento protector para evitar rayones.
- Sistema de cerradura con llave de fácil uso y transporte.
‼ Adecuada para asegurar motos, bicicletas, rejas o pertenencias en exteriores.`
    }),
    crearHerramienta({
        id: 33, carpetaNum: 27,
        nombre: "Encendedor Electrico Recargable",
        precio: 18500,
        descripcion: `CARACTERÍSTICAS
- Cuello flexible de aprox. 26 cm de largo para llegar a zonas profundas con comodidad.
- Recargable por USB, sin gas ni fósforos, con bloqueo de seguridad y resistencia al viento.
‼ Práctico para estufas, velas, parrillas y exteriores.`
    }),
    crearHerramienta({
        id: 34, carpetaNum: 28,
        nombre: "Llave Multifuncional 48 en 1",
        precio: 33900,
        descripcion: `CARACTERÍSTICAS
- Llave de matraca multiusos compatible con múltiples medidas de tuercas y tornillos.
- Acero reforzado de alta resistencia con mango ergonómico antideslizante.
‼ Ideal para motos, bicicletas, autos y mantenimiento en el hogar.`
    }),
    crearHerramienta({
        id: 35, carpetaNum: 29,
        nombre: "Linterna LED Recargable 13.5 15.5 CM",
        precio: 23000,
        descripcion: `CARACTERÍSTICAS
- Tamaño compacto de aprox. 13,5 a 15,5 cm con iluminación LED recargable de alta potencia.
- Cuerpo resistente y fácil de llevar en bolso, guantera o cajón.
‼ Útil para cortes de energía, revisiones nocturnas y uso diario.`
    }),
    crearHerramienta({
        id: 36, carpetaNum: 30,
        nombre: "Linterna LED Pequeña Gran Potencia",
        precio: 17500,
        descripcion: `CARACTERÍSTICAS
- Tamaño de bolsillo (9,2 x 2,5 x 2 cm; con zoom 10 x 2,5 x 2 cm) con luz LED/COB brillante y función zoom.
- Recargable por USB; incluye estuche protector y cable de carga.
‼ Práctica para lectura con poca luz, camping, supervivencia y emergencias.`
    }),
    crearHerramienta({
        id: 37, carpetaNum: 31,
        nombre: "Linterna Minera Luz LED Frontal LX200",
        precio: 25000,
        descripcion: `CARACTERÍSTICAS
- Luz LED frontal manos libres con cinta ajustable y cómoda.
- Sensor de movimiento para encender o apagar con un gesto y recarga por USB.
‼ Ideal para trabajos nocturnos, ciclismo, camping y emergencias.`
    }),
    crearHerramienta({
        id: 38, carpetaNum: 32,
        nombre: "Anillo Defensa Personal",
        precio: 15000,
        descripcion: `CARACTERÍSTICAS
- Diseño compacto y resistente con punta defensiva discreta.
- Disponible en tallas de la 7 a la 11.
‼ Práctico para llevar en el día a día como apoyo de seguridad personal.`
    }),
    crearHerramienta({
        id: 39, carpetaNum: 33,
        nombre: "Kit Para Despinchar Llantas",
        precio: 17000,
        descripcion: `CARACTERÍSTICAS
- Incluye herramienta raspadora, herramienta de inserción ergonómica, 3 tiras vulcanizadoras y pegamento.
- Compatible con llantas tubeless de autos, motos y cuatrimotos sin desmontar la rueda.
‼ Compacto y listo para llevar en el vehículo y solucionar pinchazos al instante.`
    }),
    crearHerramienta({
        id: 40, carpetaNum: 34,
        nombre: "Cautin Tipo Lapiz 60W Electronic Use",
        precio: 22000,
        descripcion: `CARACTERÍSTICAS
- Potencia de 60W (110V/120V) con punta metálica y mango antitérmico ABS.
- Calentamiento eficiente para soldadura en electrónica y reparaciones detalladas.`
    }),
    crearHerramienta({
        id: 41, carpetaNum: 35,
        nombre: "Kit de Reparacion de Cristales",
        precio: 22000,
        descripcion: `CARACTERÍSTICAS
- Ayuda a reparar grietas pequeñas, estrellas y rayones en parabrisas y vidrios laminados.
- Incluye resina especial, aplicador, film de curado e instrucciones paso a paso.
‼ Solución rápida y económica para evitar que el daño se extienda.`
    }),
    {
        id: 42,
        codigo: "P36",
        nombre: "Llave Multifuncional Para Plomeria y Griferia",
        categoria: "herramientas",
        precio: 58000,
        descripcion: `CARACTERÍSTICAS
- Fabricada en aleación de aluminio resistente y ligera con acabado plateado.
- Diseño de doble extremo con mango ergonómico para facilitar el ajuste en espacios reducidos.
‼ Ideal para instalación y reparación de grifos, lavamanos y conexiones de plomería.`,
        imagenes: [
            { principal: "img/HERRAMIENTAS/P36/P35.A.png", alternativas: [], valida: true },
            { principal: "img/HERRAMIENTAS/P36/P35.B.png", alternativas: [], valida: true },
            { principal: "img/HERRAMIENTAS/P36/P35.C.png", alternativas: [], valida: true }
        ]
    },

    crearHerramienta({
        id: 43, carpetaNum: 37,
        nombre: "Cinta Antideslizante Negra 50 Metros x 55MM",
        precio: 82000,
        descripcion: `CARACTERÍSTICAS
- Presentación de 50 metros de largo x 55 mm de ancho en color negro de alta adherencia.
- Ayuda a prevenir resbalones en escaleras, rampas, pisos lisos o zonas de tránsito.
‼ Referencias de medida disponibles: 5 m ($27.000), 10 m ($38.000), 20 m ($51.000), 30 m ($65.000) y 50 m ($82.000).`
    }),
    crearHerramienta({
        id: 44, carpetaNum: 38,
        nombre: "Navaja Cuchillo Multifuncional Mango Plastico",
        precio: 22000,
        descripcion: `CARACTERÍSTICAS
- Navaja utilitaria de hoja resistente con mango plástico ergonómico y ligero.
- Fácil de portar y manipular para cortes rápidos en empaques, manualidades o uso cotidiano.
‼ Recomendado para uso doméstico, bodega o actividades al aire libre bajo manejo responsable.`
    }),
    crearHerramienta({
        id: 45, carpetaNum: 39,
        nombre: "Linterna con Taser y Laser",
        precio: 28000,
        descripcion: `CARACTERÍSTICAS
- Linterna recargable multifunción con apuntador láser integrado y función de descarga.
- Formato compacto y fácil de empuñar para uso de seguridad personal.
‼ Incluye cable de carga y diseño práctico para llevar en bolso o chaqueta.`
    }),
    crearHerramienta({
        id: 46, carpetaNum: 40,
        nombre: "Candado con Alarma Seguridad Moto Casa Finca",
        precio: 27000,
        descripcion: `CARACTERÍSTICAS
- Alarma sonora de 110 dB con sensor de movimiento y bajo consumo de batería.
- Cuerpo en aleación de zinc; medidas aprox. de 10 x 9 x 3,5 cm.
‼ Ideal para puertas, rejas, bicicletas, motos, bodegas y fincas.`
    }),
    crearHerramienta({
        id: 229, carpetaNum: 41,
        nombre: "Combo Taladro y Mini Pulidora",
        precio: 149900,
        descripcion: `CARACTERÍSTICAS
- Combo de herramientas inalámbricas EKOTOOLS diseñado para ofrecer versatilidad, potencia y practicidad en trabajos de instalación, mantenimiento, perforación, atornillado y corte.
- Taladro inalámbrico 3/8" (10 mm): torque regulable de 25-75 Nm, dos velocidades mecánicas (0-350 RPM y 0-1.150 RPM), selector de torque regulable y diseño ergonómico y compacto.
- Mini pulidora 3" con motor Brushless: velocidad de 0-19.500 RPM, compatibilidad de disco de 76-100 mm, diseño compacto y portátil para corte, desbaste y acabados.
‼ Dos herramientas, más posibilidades de trabajo en instalación, montaje y mantenimiento general.`
    }),
    crearHerramienta({
        id: 230, carpetaNum: 42,
        nombre: "Rotomartillo Doblemandril",
        precio: 199900,
        descripcion: `CARACTERÍSTICAS
- Rotomartillo 2 en 1 de PROTOOL POWER, diseñado para ofrecer excelente rendimiento en trabajos de perforación y demolición ligera.
- Potencia: 1050W; velocidad: 1100 RPM.
- Doble mandril: funciona como rotomartillo y taladro de 1/2".
- Incluye cinceles, brocas y resistente caja plástica para un transporte seguro.
‼ Ideal para construcción, remodelaciones, instalaciones y trabajos profesionales.`
    }),
   {
        id: 231,
        codigo: "P43",
        nombre: "Máquina Vaporera",
        categoria: "herramientas",
        precio: 167900,
        descripcion: `CARACTERÍSTICAS
- Sistema de limpieza mediante generación de vapor a alta temperatura para remover suciedad, grasa y residuos acumulados sin grandes cantidades de productos químicos.
- Control de funcionamiento, interruptor de encendido y apagado, depósito para agua y pistola o boquilla de aplicación con manguera flexible.
- Diseño compacto y práctico para cocinas, baños, juntas, rincones, hogar, vehículos y espacios comerciales.`,
        imagenes: [
            { principal: "img/HERRAMIENTAS/P43/p43.A.png", alternativas: [], valida: true },
            { principal: "img/HERRAMIENTAS/P43/p43.B.png", alternativas: [], valida: true }
        ]
    },
    crearHerramienta({
        id: 232, carpetaNum: 44,
        nombre: "Metro Nivel Laser McCraft",
        precio: 32900,
        descripcion: `CARACTERÍSTICAS
- Metro nivel láser de 5.5 metros marca McCraft.
- Práctico para mediciones, alineación y trabajos de instalación en hogar y obra.`
    }),
    crearHerramienta({
        id: 233, carpetaNum: 45,
        nombre: "Ventilador X2 Carro",
        precio: 34900,
        descripcion: `CARACTERÍSTICAS
- Ventilador doble (X2) para vehículo diseñado para mejorar la circulación de aire en cabina.
- Formato práctico y funcional para viajes y uso diario en carro.`
    }),
    crearHerramienta({
        id: 234, carpetaNum: 46,
        nombre: "Set Probador Fusible",
        precio: 17900,
        descripcion: `CARACTERÍSTICAS
- Set probador de fusibles práctico para revisión y diagnóstico eléctrico automotriz.
- Compacto y fácil de llevar en la guantera o caja de herramientas.`
    }),

    {
        id: 235,
        codigo: "P47",
        nombre: "Pulidora Electrica 4.5\" Enum",
        categoria: "herramientas",
        precio: 149900,
        descripcion: `CARACTERÍSTICAS
- Pulidora Eléctrica 4.5" marca ENUM, compacta, potente y confiable para trabajos de corte, desbaste y pulido profesional.
- Potencia: 1050W; velocidad hasta 11.000 RPM; alimentación 110V.
- Interruptor lateral diseñado para un manejo cómodo, práctico y seguro.
‼ Ideal para cortar, desbastar y pulir metal, acero, hierro, tubería y otros materiales.`,
        imagenes: [
            { principal: "img/HERRAMIENTAS/P47/P474.A.png", alternativas: [], valida: true },
            { principal: "img/HERRAMIENTAS/P47/P474.B.png", alternativas: [], valida: true }
        ]
    },

    // ================= JUGUETERÍA (J1 - J110) =================
    crearJuguete({
        id: 47, num: 1,
        nombre: "Casa de Muñecas Castillo Dream 143 PCS DSJ588-20",
        precio: 74000,
        descripcion: `CARACTERÍSTICAS
- Set armable de 143 piezas con piso plástico resistente, varios niveles, escaleras y balcones.
- Incluye muñeca y accesorios para recrear historias; recomendado para mayores de 3 años.
‼ Estimula la creatividad y el juego simbólico con un castillo amplio y divertido.`
    }),
    crearJuguete({
        id: 48, num: 2,
        nombre: "Casa de Muñecas Villa Luxury Infantil 117 PSC 1239-3",
        precio: 78000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 28,5 x 44 x 50 cm; set de piezas con muñecas, mascotas, muebles y accesorios.
- Recomendado para niños mayores de 3 años en material resistente y seguro.
‼ Ideal para inventar historias y fomentar la imaginación en el juego diario.`
    }),
    crearJuguete({
        id: 49, num: 3,
        nombre: "Guitarra Electrica de Juguete Infantil Guitar Rock 365-3D",
        precio: 54000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 50 cm (alto) x 4 cm (ancho) en plástico ABS resistente.
- Incluye luces, sonidos musicales y 4 cuerdas; funciona con 3 pilas AA (no incluidas).
- Edad recomendada: 5 años en adelante.`
    }),
    crearJuguete({
        id: 50, num: 4,
        nombre: "Kit Camion con Carros 6 PCS Turbo Car B700-6",
        precio: 60000,
        descripcion: `CARACTERÍSTICAS
- Incluye camión transportador (aprox. 36 x 11 cm) y 6 mini vehículos deportivos.
- Fabricado en plástico ABS resistente, libre de BPA, fácil de guardar y transportar.
‼ Ideal para juegos de carreras y creación de escenarios infantiles.`
    }),
    crearJuguete({
        id: 51, num: 5,
        nombre: "Dinosaurio Armable con Luces y Sonido Acouso RS019C",
        precio: 36000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 14,5 x 7 x 16 cm; incluye instrucciones y taladro manual de juguete.
- Boca articulada con luces y sonidos de dinosaurio; recomendado para mayores de 3 años.
‼ Favorece la motricidad y el aprendizaje tipo STEAM armando y desarmando.`
    }),
    crearJuguete({
        id: 52, num: 6,
        nombre: "Pop It Electrico con Sonido y Luces de Labubu 2K",
        precio: 36000,
        descripcion: `CARACTERÍSTICAS
- Diseño inspirado en Labubu con 10 burbujas luminosas y pantalla digital de puntaje y tiempo.
- Modo Speed Game para presionar las luces según el patrón; usa 3 pilas AAA (no incluidas).
‼ Ayuda a trabajar reflejos, atención y coordinación para niños y adultos.`
    }),
    crearJuguete({
        id: 53, num: 7,
        nombre: "Pop It Electrico con Sonido y Luces de Astronauta 3A",
        precio: 36000,
        descripcion: `CARACTERÍSTICAS
- Diseño temático de astronauta con 10 burbujas luminosas y pantalla digital de tiempo y puntaje.
- Modo Speed Game interactivo; funciona con 3 pilas AAA (no incluidas).
‼ Ideal para entrenar velocidad de reacción y concentración jugando.`
    }),
    crearJuguete({
        id: 54, num: 8,
        nombre: "Sonajero Para Bebes de Cangrejo con Sonidos 148A",
        precio: 38000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 11 cm (alto) x 10 cm (ancho) con diseño de cangrejo y manija fácil de sujetar.
- Luces, sonidos y texturas para estimulación sensorial y motriz desde los 12 meses.
- Funciona con pilas (no incluidas).`
    }),
    crearJuguete({
        id: 55, num: 9,
        nombre: "Tren Electrico Organizador de Domino con Sonidos 8089-C",
        precio: 52000,
        descripcion: `CARACTERÍSTICAS
- Incluye 63 piezas en plástico ABS resistente y tren de aprox. 15,5 cm (largo) x 9,5 cm (alto).
- Tubo vertical para cargar fichas y acomodarlas automáticamente en fila; usa 2 pilas AA (no incluidas).
‼ Facilita armar recorridos de dominó de forma rápida y entretenida.`
    }),
    crearJuguete({
        id: 56, num: 10,
        nombre: "Kit Mesa Tocador de Belleza 42 PCS Princess 7622",
        precio: 57000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 48 x 31 x 17 cm; incluye 42 piezas y accesorios de juego de belleza.
- Fabricado en plástico ABS de buena terminación con espejo y detalles decorativos.
‼ Ideal para juegos de rol y creatividad infantil.`
    }),
    crearJuguete({
        id: 57, num: 11,
        nombre: "Telefono Para Bebe Happy Grow Musical Educativo PS666",
        precio: 39000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 15 cm (largo) x 7 cm (ancho) en plástico ABS resistente.
- Sonidos musicales y luces interactivas; funciona con 2 pilas AAA (no incluidas).
‼ Apoya la coordinación y el descubrimiento temprano a través del juego.`
    }),
    crearJuguete({
        id: 58, num: 12,
        nombre: "Legos de Construccion Figuras Historicas 1027A",
        precio: 34000,
        descripcion: `CARACTERÍSTICAS
- Bloques de construcción en plástico resistente; caja de aprox. 21,5 x 15,5 x 4 cm.
- Recomendado para niños de 3 años en adelante (usar bajo supervisión por piezas pequeñas).
‼ Estimula la observación, el pensamiento lógico y la paciencia al armar.`
    }),
    crearJuguete({
        id: 59, num: 13,
        nombre: "Megafono Burbujero con Sonido Bubble 44324A",
        precio: 60000,
        descripcion: `CARACTERÍSTICAS
- Combina generador de burbujas, función de megáfono, grabación de voz y melodías.
- Recomendado para niños de 3 a 7 años; requiere 4 pilas AA de 1,5 V (no incluidas).
‼ Perfecto para fiestas, parques y juegos al aire libre.`
    }),
    crearJuguete({
        id: 60, num: 14,
        nombre: "Yate a Control Remoto RC High Speed 6M",
        precio: 60000,
        descripcion: `CARACTERÍSTICAS
- Lancha/yate RC de diseño aerodinámico con control remoto de 2,4 GHz.
- Construcción resistente para uso en piscinas, estanques o aguas tranquilas.`
    }),
    crearJuguete({
        id: 61, num: 15,
        nombre: "Legos de Construccion Figuras Mundiales 1028A",
        precio: 34000,
        descripcion: `CARACTERÍSTICAS
- Bloques de plástico resistente; caja de aprox. 21,5 x 15,5 x 4 cm.
- Recomendado desde los 3 años (bajo supervisión adulta).
‼ Fomenta la lógica, el detalle y la creatividad al construir modelos de exhibición o juego.`
    }),
    crearJuguete({
        id: 62, num: 16,
        nombre: "Pista de Autos con Carro Control Remoto 64 PCS Track FT-78",
        precio: 100000,
        descripcion: `CARACTERÍSTICAS
- Set de 64 piezas con recorrido de aprox. 562 cm, carro a control remoto y giros de 360°.
- Permite armar distintos trazados para juego individual o compartido.`
    }),
    crearJuguete({
        id: 63, num: 17,
        nombre: "Dinosaurio Burbujero con Luces y Sonidos Bubble HT8112",
        precio: 52000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 30 x 17,5 x 7 cm en plástico resistente con luces y sonidos.
- Incluye frasco de líquido para burbujas de 130 ml; funciona con 3 pilas AAA (no incluidas).
- Recomendado para niños desde los 3 años.`
    }),
    crearJuguete({
        id: 64, num: 18,
        nombre: "Muñeco Transformer de Figuras Legos Matematicos 13B",
        precio: 42000,
        descripcion: `CARACTERÍSTICAS
- Figuras transformables de aprox. 8,5 cm de alto en plástico resistente.
- Recomendado para niños mayores de 3 años.
‼ Combina transformación manual y números para reforzar el pensamiento lógico jugando.`
    }),
    crearJuguete({
        id: 65, num: 19,
        nombre: "Avion a Control Remoto Recargable Racing 828",
        precio: 82000,
        descripcion: `CARACTERÍSTICAS
- Material ligero y resistente a impactos con doble motor.
- Alcance de hasta 300 m, tiempo de carga aprox. 30 min y autonomía de juego aprox. 15 min (control usa 3 pilas AAA).`
    }),
    crearJuguete({
        id: 66, num: 20,
        nombre: "Avion a Control Remoto 360° Recargable Combat JYX20",
        precio: 72000,
        descripcion: `CARACTERÍSTICAS
- Diseño de 4 hélices con giroscopio de 6 ejes, luces LED y control de 2,4 GHz.
- Permite giros de 360° y maniobras tanto en interiores como en exteriores.`
    }),
    crearJuguete({
        id: 67, num: 21,
        nombre: "Computador Didactico Infantil Educativo PC Portatil",
        precio: 47000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 15,5 x 12 x 3,5 cm; funciona con 3 pilas AA (no incluidas) y autoapagado a los 5 min.
- Actividades de letras A-Z, números 1-10, juegos educativos y melodías.`
    }),
    crearJuguete({
        id: 68, num: 22,
        nombre: "Rodillo Estampador de Simbolos de Matematicas 4 en 1",
        precio: 43000,
        descripcion: `CARACTERÍSTICAS
- Rodillo de aprox. 8 cm de diámetro con ajuste numérico para generar sumas, restas y operaciones variadas.
- Incluye tinta para practicar en hojas o cuadernos.
‼ Hace más dinámico el repaso de matemáticas en casa o en el colegio.`
    }),
    crearJuguete({
        id: 69, num: 23,
        nombre: "Moto Electrica Infantil Tipo Harley Luces y Sonido",
        precio: 280000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 61 cm (alto) x 80 cm (largo); carga máxima de 30 kg y velocidad hasta 3 km/h.
- Luces, sonido, aceleración gradual y autonomía aprox. de 1,5 a 2 horas.
- Pensada para niños de 2 a 6 años bajo supervisión adulta.`
    }),
    crearJuguete({
        id: 70, num: 24,
        nombre: "Consola de Juegos Retro Portatil R36S Game",
        precio: 145000,
        descripcion: `CARACTERÍSTICAS
- Pantalla IPS de 3,5" (640 x 480) y batería de 3500 mAh (hasta aprox. 8 horas de uso, carga en ~2 horas).
- Gran biblioteca de juegos retro precargados y controles compactos de bolsillo.`
    }),
    crearJuguete({
        id: 71, num: 25,
        nombre: "Consola de Juegos Retro Portatil Wifi Online Android J36 Ultra",
        precio: 159900,
        descripcion: `CARACTERÍSTICAS
- Pantalla IPS de 3,5", sistema Android, conexión WiFi, 64 GB internos y ranura expandible hasta 128 GB.
- Medidas aprox.: 13 x 8,5 cm; soporta emuladores y aplicaciones multimedia.`
    }),
    crearJuguete({
        id: 72, num: 26,
        nombre: "Tren Clasico Navideño a Vapor y Luces 22 Piezas 6332B",
        precio: 90000,
        descripcion: `CARACTERÍSTICAS
- Set de 22 piezas con recorrido aprox. de 155 cm, locomotora y 3 vagones.
- Efectos de luz, sonido y vapor con agua; funciona con 4 pilas AA.
‼ Ideal para decorar alrededor del árbol o armar pistas temáticas.`
    }),
    crearJuguete({
        id: 73, num: 27,
        nombre: "Cocina y Maleta de Juguete Infantil 3 en 1 Grande 956A",
        precio: 85000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 66 x 21 x 50 cm; set de 28 piezas en plástico ABS resistente y no tóxico.
- Diseño transformable tipo maleta con ruedas y estación de cocina con luces y sonidos (desde 3 años).`
    }),
    crearJuguete({
        id: 74, num: 28,
        nombre: "Maleta Set de Maquillaje Infantil 3 Niveles 63 PCS B620-1",
        precio: 78000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 18 x 25 x 12 cm; maleta organizadora de 3 niveles con 63 piezas de juego.
- Incluye sombras, esmaltes y accesorios infantiles para juegos de rol y creatividad.`
    }),
    crearJuguete({
        id: 75, num: 29,
        nombre: "Maleta Set de Maquillaje Infantil 2 Niveles 46 Piezas B370",
        precio: 68000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 16 x 25 x 8,5 cm; maleta de 2 niveles con 46 piezas de juego.
- Incluye sombras, esmaltes, stickers y accesorios para estimular la imaginación.`
    }),
    crearJuguete({
        id: 76, num: 30,
        nombre: "Maleta Set de Maquillaje Infantil 3 Niveles M-644",
        precio: 75000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 16 x 15 cm; estuche portátil de 3 niveles fácil de llevar y guardar.
- Incluye sombras, brillos, labiales, brochas, uñas y accesorios de juego infantil.`
    }),
    crearJuguete({
        id: 77, num: 31,
        nombre: "Maleta Set de Maquillaje Infantil 3 Niveles M-633",
        precio: 90000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 20 x 22 cm; maletín de 3 niveles con 49 piezas variadas.
- Incluye sombras, labiales, kit de uñas postizas, pulsera y pendientes de juguete.`
    }),
    crearJuguete({
        id: 78, num: 32,
        nombre: "Set de Marcadores Doble Punta con Estuche x80 PCS 2200",
        precio: 47000,
        descripcion: `CARACTERÍSTICAS
- Estuche organizador con 80 marcadores doble punta (punta fina para detalles y punta biselada para trazos amplios).
- Tinta a base de alcohol de secado rápido y colores vibrantes.
‼ Ideal para ilustración, bocetos, lettering y manualidades.`
    }),
    crearJuguete({
        id: 79, num: 33,
        nombre: "Consola de Juegos Portatil con Controles SF 3500 Plus",
        precio: 235000,
        descripcion: `CARACTERÍSTICAS
- Pantalla de 5", procesador doble núcleo de 1,2 GHz y batería de 3000 mAh.
- Incluye 2 controles para jugar en pareja y gran catálogo de juegos clásicos precargados.`
    }),
    crearJuguete({
        id: 80, num: 34,
        nombre: "Triciclo Caminador con Luces y Sonido Diseños Infantiles",
        precio: 92000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 42 cm (alto) x 50 cm (largo); soporta hasta 20 kg.
- 4 ruedas estables, plástico resistente, luces y sonidos integrados.
‼ Acompaña los primeros desplazamientos y el juego activo en casa o patio.`
    }),
    crearJuguete({
        id: 81, num: 35,
        nombre: "Patineta Monopatin de Kuromi con Luces y Sonido",
        precio: 98000,
        descripcion: `CARACTERÍSTICAS
- Altura ajustable (aprox. 65–80 cm) x 60 cm de ancho; estructura de 3 ruedas con luces LED y sonido.
- Disponible en tonos morado y rosado con figura decorativa inspirada en Kuromi.`
    }),
    crearJuguete({
        id: 82, num: 36,
        nombre: "Patineta Monopatin de Mickey con Luces y Sonido",
        precio: 98000,
        descripcion: `CARACTERÍSTICAS
- Altura ajustable (aprox. 65–80 cm) x 60 cm de ancho; 3 ruedas estables, luces LED y sonido.
- Disponible en combinaciones negra y rosada con figura inspirada en Mickey.`
    }),
    crearJuguete({
        id: 83, num: 37,
        nombre: "Patineta Monopatin de Capitan America con Luces y Sonido",
        precio: 98900,
        descripcion: `CARACTERÍSTICAS
- Altura ajustable (aprox. 65–80 cm) x 60 cm de ancho; 3 ruedas, luces LED y sonido.
- Diseño en tonos azul y rojo inspirado en Capitán América.`
    }),
    crearJuguete({
        id: 84, num: 38,
        nombre: "Patineta Monopatin de Stitch con Luces y Sonido",
        precio: 98000,
        descripcion: `CARACTERÍSTICAS
- Altura ajustable (aprox. 65–80 cm) x 60 cm de ancho; 3 ruedas, luces LED y sonido.
- Disponible en tonos rosa, azul y morado con figura inspirada en Stitch.`
    }),
    crearJuguete({
        id: 85, num: 39,
        nombre: "Pelota Spinner Giratoria Spin Ball",
        precio: 30000,
        descripcion: `CARACTERÍSTICAS
- Esfera articulada en plástico ABS (aprox. 6 x 6 cm) que cambia de forma y gira como spinner/giroscopio.
- Disponible en colores morado, verde y amarillo.
‼ Útil para liberar tensión, mantener las manos ocupadas y apoyar la concentración.`
    }),
    {
        id: 86,
        codigo: "J40",
        nombre: "Carro Go Kart Electrico con Control Remoto Deportivos",
        categoria: "juguetes",
        precio: 330000,
        descripcion: `CARACTERÍSTICAS
- Carga máxima de 30 kg, velocidad aprox. de 3 a 4 km/h y tiempo de carga habitual de 2 a 4 horas (primera carga de 8 horas).
- Luces LED, música, conexión Bluetooth, arranque suave, control remoto y protección contra sobrecargas.
‼ Usar bajo supervisión adulta y cargar periódicamente si no se usa.`,
        imagenes: [
            { principal: "img/JUGUETERÍA/J40/J4.A.png", alternativas: [], valida: true },
            { principal: "img/JUGUETERÍA/J40/J4.B.png", alternativas: [], valida: true },
            { principal: "img/JUGUETERÍA/J40/J4.C.png", alternativas: [], valida: true },
            { principal: "img/JUGUETERÍA/J40/J4.D.png", alternativas: [], valida: true }
        ]
    },
    crearJuguete({
        id: 87, num: 41,
        nombre: "Mascotas de Peluche de Perritos y Gatitos con Control Recargables Sonido y Movimientos y Gestos",
        precio: 78000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 28 cm (alto) x 25 cm (largo) x 12 cm (ancho); peluche interactivo recargable.
- Camina, mueve cabeza y cola, emite sonidos/canciones y repite palabras/frases con control tipo correa.`
    }),
    crearJuguete({
        id: 88, num: 42,
        nombre: "Carro a Control Remoto 4X4 Drive con Camara 4K",
        precio: 105000,
        descripcion: `CARACTERÍSTICAS
- Vehículo todoterreno 4x4 con control de 2,4 GHz, suspensión y batería recargable con cable USB.
- Cámara integrada con soporte para celular para ver en tiempo real desde el teléfono.`
    }),
    crearJuguete({
        id: 89, num: 43,
        nombre: "Carro a Control Remoto Explorer Metal",
        precio: 85000,
        descripcion: `CARACTERÍSTICAS
- Chasis metálico resistente con suspensión independiente, amortiguadores y llantas de goma todoterreno.
- Empaque aprox. 30 x 17 x 7 cm; vehículo recargable y control a pilas.`
    }),
    crearJuguete({
        id: 90, num: 44,
        nombre: "Peluche Stitch Respira Aliviador con Luz y Sonido",
        precio: 58000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 30 x 26 x 15 cm en felpa suave; disponible en azul y rosado.
- Simula movimiento de respiración con luz cálida y sonidos suaves; funciona con 3 pilas AAA (no incluidas).`
    }),
    crearJuguete({
        id: 91, num: 45,
        nombre: "Pistola de Hidrogel Disparo de Elite Automatica",
        precio: 68000,
        descripcion: `CARACTERÍSTICAS
- Rifle automático con batería recargable, diseño camuflado y tamaño aprox. de 86 x 29 cm.
- Incluye gafas de protección, silenciador, cinturón y orbes de hidrogel de 7–8 mm.
‼ Recomendado para mayores de 8 años usando siempre las gafas protectoras.`
    }),
    crearJuguete({
        id: 92, num: 46,
        nombre: "Pistola de Hidrogel Rifles con Luces LED",
        precio: 80000,
        descripcion: `CARACTERÍSTICAS
- Empaque aprox. 43 x 20 x 7 cm; incluye batería recargable, cable USB, gafas, silenciador LED y 1000 bolitas de hidrogel (7–8 mm).
- Alcance aproximado hasta 15 m para juegos recreativos al aire libre.`
    }),
    crearJuguete({
        id: 93, num: 47,
        carpetaPersonalizada: "J27",
        nombre: "Juguete Maleta de Belleza Princesa 3 en 1",
        precio: 90000,
        descripcion: `CARACTERÍSTICAS
- Set 3 en 1 con espejo, peines, secador y pulseras de juguete, con luces y sonido.
- Funciona con pilas AA y permite guardar y transportar los accesorios cómodamente.`
    }),
    crearJuguete({
        id: 94, num: 48,
        nombre: "Juguete Maleta de Herramientas 2 en 1",
        precio: 75000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 63 x 24,5 x 53 cm; maletín organizador con herramientas de juguete (sierra, martillo, destornilladores, tornillos y engranajes).
‼ Ideal para juegos de imitación y construcción infantil.`
    }),
    crearJuguete({
        id: 95, num: 49,
        nombre: "Combo Stitch Peluche Proyector Llavero y Lego 3 en 1",
        precio: 85900,
        descripcion: `CARACTERÍSTICAS
- Combo 3 en 1 con peluche proyector (aprox. 23 cm), llavero (aprox. 12 cm) y figura armable (aprox. 10 cm).
- Proyección de luces y sonidos variados para ambientar la habitación.`
    }),
    crearJuguete({
        id: 96, num: 50,
        nombre: "Muñeca Model con Accesorios y Tocador",
        precio: 45000,
        descripcion: `CARACTERÍSTICAS
- Incluye muñeca, tocador y accesorios para juegos de rol y creación de historias.
- Favorece la imaginación y el juego creativo diario.`
    }),
    crearJuguete({
        id: 97, num: 51,
        nombre: "Pistola de Hidrogel Rifle AK con Luces LED y Humo",
        precio: 68000,
        descripcion: `CARACTERÍSTICAS
- Réplica estilo AK con batería recargable, boquilla con luz LED y efecto de pulverización/vapor.
- Alcance efectivo aprox. hasta 15 m con bolitas de hidrogel de 7–8 mm (incluye bolsita de 1000 unidades).`
    }),
    crearJuguete({
        id: 98, num: 52,
        nombre: "Promo Muñeca Princess con Accesorios",
        precio: 50000,
        descripcion: `CARACTERÍSTICAS
- Muñeca con vestidos y accesorios intercambiables; recomendada desde los 3 años.
- Producto en promoción (la caja exterior puede presentar ligeras imperfecciones estéticas).`
    }),
    crearJuguete({
        id: 99, num: 53,
        nombre: "Kit Maleta de Doctor con Accesorios 3 en 1",
        precio: 90000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 66 x 21 x 50 cm; maleta 3 en 1 con accesorios médicos y de enfermería de juguete.
- Fácil de armar, guardar y transportar para juegos de rol.`
    }),
    crearJuguete({
        id: 100, num: 54,
        nombre: "Set Camion con Carros de Construccion x6",
        precio: 76000,
        descripcion: `CARACTERÍSTICAS
- Camión transportador (aprox. 38 x 12 x 15 cm) con asa y 6 mini vehículos de construcción.
- Fabricado en plástico ABS resistente y libre de BPA.`
    }),
    crearJuguete({
        id: 101, num: 55,
        nombre: "Mesa Infantil de Bloques Didactica Multifuncional 304 PCS",
        precio: 150000,
        descripcion: `CARACTERÍSTICAS
- Mesa didáctica con 2 sillas, espacios laterales organizadores y 304 piezas (156 bloques DIY y 148 bloques de deslizamiento).
- Recomendada para mayores de 3 años.
‼ Permite construir, desarmar y crear distintas escenas en un mismo espacio.`
    }),
    crearJuguete({
        id: 102, num: 56,
        nombre: "Set de Camiones de Construccion 6 PCS",
        precio: 90000,
        descripcion: `CARACTERÍSTICAS
- Set de construcción en tonos amarillo y gris con vehículos tipo volqueta, cargador y excavadora.
- Incluye accesorios de obra (casco de juguete, tolva y roca) para juego simbólico.`
    }),
    crearJuguete({
        id: 103, num: 57,
        nombre: "Carro Go Kart Electrico Infantil con Control",
        precio: 325000,
        descripcion: `CARACTERÍSTICAS
- Diseño plegable con carga máxima de 30 kg, botón de encendido, luces LED y música.
- Pensado para niños de 3 a 12 años con montaje práctico y uso bajo supervisión adulta.`
    }),
    crearJuguete({
        id: 104, num: 58,
        nombre: "Tren Caminador Multifuncional 5 en 1 Para Bebes",
        precio: 230000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 68,5 x 21,8 x 42 cm; peso máximo 10 kg; recomendado desde los 10 meses.
- Funciones de caminador y carrito con panel didáctico, luces y sonidos.`
    }),
    crearJuguete({
        id: 105, num: 59,
        nombre: "Camion Monster Truck con Dinosaurios",
        precio: 105000,
        descripcion: `CARACTERÍSTICAS
- Camión monster de 6 ruedas grandes con temática de dinosaurios y 6 figuras de dinosaurio.
- Recomendado para niños mayores de 3 años con estuche temático.`
    }),
    crearJuguete({
        id: 106, num: 60,
        nombre: "Mesa Interactiva Musical Para Bebes con 13 Funciones",
        precio: 150000,
        descripcion: `CARACTERÍSTICAS
- Mesa de actividades con patas firmes y 13 funciones interactivas (piano, tren, volante, teléfono, carrusel y más).
- Estimula sentidos, coordinación y curiosidad jugando.`
    }),
    crearJuguete({
        id: 107, num: 61,
        nombre: "Juego de Poker con Maletin 300 PCS",
        precio: 110000,
        descripcion: `CARACTERÍSTICAS
- Maletín rígido con interior acolchado y 300 fichas estilo casino.
- Incluye cartas, dados y ficha dealer; fácil de guardar y llevar a reuniones o viajes.`
    }),
    crearJuguete({
        id: 108, num: 62,
        nombre: "Cocina y Maleta de Juguete Infantil 3 en 1 Mediana 106A",
        precio: 80000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 66 x 24 x 48 cm en plástico ABS duradero.
- Transformable en cocina de pie, maleta de mano o maleta con ruedas e incluye utensilios y alimentos de juguete.`
    }),
    crearJuguete({
        id: 109, num: 63,
        nombre: "Juego de Mesa Futbolito Interactivo",
        precio: 62000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 20,8 x 55 x 26 cm en plástico ABS resistente; ideal para 2 jugadores.
- Incluye cancha, 2 pelotas, 4 controles y 2 porterías para partidas rápidas de reflejos.`
    }),
    crearJuguete({
        id: 110, num: 64,
        nombre: "Pistola Electrica de Burbujas Recargable",
        precio: 72000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 42 x 27 x 13 cm en material ABS con diseño de múltiples salidas (92 hoyos).
- Incluye 2 frascos de solución y 4 bolsas de repuesto; recomendada desde los 2 años.`
    }),
    crearJuguete({
        id: 111, num: 65,
        nombre: "Cocina de Juguete Infantil 121 PCS con Luces y Sonido",
        precio: 210000,
        descripcion: `CARACTERÍSTICAS
- Set de 121 piezas con luces, sonidos, grifo con circulación de agua, horno, nevera y accesorios.
- Recomendada para niños mayores de 3 años para juego de roles.`
    }),
    crearJuguete({
        id: 112, num: 66,
        nombre: "Patineta Monopatin 5 en 1 Mariquita Scooter",
        precio: 120000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 56 x 80 x 25,5 cm; manubrio telescópico ajustable, asiento desmontable con niveles y reposapiés.
- Estructura de 3 ruedas con detalles metálicos para acompañar distintas etapas.`
    }),
    crearJuguete({
        id: 113, num: 67,
        nombre: "Set de Camiones Maquinas de Contruccion",
        precio: 102000,
        descripcion: `CARACTERÍSTICAS
- Maquinaria de construcción en amarillo y negro con partes móviles (grúa, excavadora, mezcladora, volqueta y señales).
- Recomendado para niños desde los 3 años.`
    }),
    crearJuguete({
        id: 114, num: 68,
        nombre: "Pista de Carros Flexible Dinosaurios 101 PCS",
        precio: 95000,
        descripcion: `CARACTERÍSTICAS
- Contiene 101 piezas armables y flexibles, 3 vehículos y elemento de dinosaurio en plástico ABS.
- Permite crear circuitos variados y divertidos.`
    }),
    crearJuguete({
        id: 115, num: 69,
        nombre: "Carro a Control Remoto Recargable Buggy Racing",
        precio: 80000,
        descripcion: `CARACTERÍSTICAS
- Buggy RC 4x4 recargable en plástico ABS con luces LED, suspensión, llantas de goma y función de spray trasero.
- Apto para pistas en tierra, césped o pavimento.`
    }),
    crearJuguete({
        id: 116, num: 70,
        nombre: "Set de Construccion Legos Magneticos con Vehiculos 59 PCS",
        precio: 88000,
        descripcion: `CARACTERÍSTICAS
- 59 piezas magnéticas (cuadrados, triángulos y elementos con ruedas) que encajan con firmeza.
- Fomenta la creatividad, la motricidad y la construcción de estructuras y vehículos.`
    }),
    crearJuguete({
        id: 117, num: 71,
        nombre: "Set de Construccion Legos Magneticos y Animales 95 PCS",
        precio: 98000,
        descripcion: `CARACTERÍSTICAS
- Incluye 95 piezas magnéticas y 6 figuras de animales; recomendado para niños de 3 a 5 años.
- Material seguro y bordes reforzados para armar escenas y estructuras.`
    }),
    crearJuguete({
        id: 118, num: 72,
        nombre: "Patineta Monopatin Metalica Infantil con Timbre",
        precio: 140000,
        descripcion: `CARACTERÍSTICAS
- Estructura de aleación de aluminio plegable con base antideslizante, absorción de impactos, freno y timbre.
- Impulso manual sin motor, práctica para desplazamientos recreativos.`
    }),
    crearJuguete({
        id: 119, num: 73,
        nombre: "Carro Lanzador de Hidrogel a Control Remoto 360",
        precio: 133000,
        descripcion: `CARACTERÍSTICAS
- Vehículo a control remoto recargable con torreta giratoria de 360° y lanzador de bolas de hidrogel.
- Ideal para juegos dinámicos y competencias al aire libre.`
    }),
    crearJuguete({
        id: 120, num: 74,
        nombre: "Carro RC a Control Remoto con Remolque 2 en 1",
        precio: 95000,
        descripcion: `CARACTERÍSTICAS
- Carro RC recargable con remolque de doble eje, llantas todoterreno y efecto de spray; control a pilas AA.
- Amplía las opciones de juego y transporte de accesorios.`
    }),
    crearJuguete({
        id: 121, num: 75,
        nombre: "Robot Space 2 en 1 con Carro Stunt 360",
        precio: 165000,
        descripcion: `CARACTERÍSTICAS
- Incluye robot con movimiento, luces, música y baile, más carro stunt con giros de 360° y batería recargable USB.
- Viene con controles para manejar ambos equipos.`
    }),
    crearJuguete({
        id: 122, num: 76,
        nombre: "Patineta Monopatin Electrica Bluetooth con Luz LED",
        precio: 500000,
        descripcion: `CARACTERÍSTICAS
- Medidas desplegado: 80 x 34 x 89 cm; carga máxima de 60 kg; motor de 110W y velocidad máxima hasta 13 km/h.
- Batería de iones de litio (autonomía aprox. de 5 a 8 km según uso y peso, carga aprox. 2 h) con luz LED y Bluetooth.
- Edad mínima recomendada: 5 años bajo supervisión adulta.`
    }),
    crearJuguete({
        id: 123, num: 77,
        nombre: "Carro Dinosaurio a Control Remoto con Humo y Luces LED",
        precio: 210000,
        descripcion: `CARACTERÍSTICAS
- Vehículo RC con estética de dinosaurio, luces LED, función de rociado/humo y movimientos multidireccionales (incluidos giros y desplazamientos laterales).
- Control remoto multifunción para juego activo.`
    }),
    crearJuguete({
        id: 124, num: 78,
        nombre: "Pistola de Hidrogel MP5 Recargable Automatica",
        precio: 62000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 50 x 19 cm en plástico ABS con batería recargable de 7,4 V.
- Incluye 5.000 orbes de hidrogel para hidratar en agua.`
    }),
    crearJuguete({
        id: 125, num: 79,
        nombre: "Pistola de Hidrogel M416 Fusil Recargable Automatica Caja Roja",
        precio: 58000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 44 x 26 cm en plástico ABS con batería recargable y cargador USB.
- Incluye sobre de 500 orbeez y 2 dardos; recomendada para niños de 5 a 7 años.`
    }),
    crearJuguete({
        id: 126, num: 80,
        nombre: "Juguete Muñeco Bebe Realista Interactivo con Accesorios",
        precio: 140000,
        descripcion: `CARACTERÍSTICAS
- Muñeco de aprox. 18" con cuerpo suave y accesorios como biberón, pañal y chupo.
- Reacciones sonoras interactivas según movimiento o posición.`
    }),
    crearJuguete({
        id: 127, num: 81,
        nombre: "Juguete Muñeca Realista Interactiva Musical con Accesorios",
        precio: 175000,
        descripcion: `CARACTERÍSTICAS
- Tamaño aprox. de 60 cm con gesticulación facial y funciones de voz, canciones, cuentos, frases e inglés.
- Incluye biberón, pañal, chupo y control; funciona con pilas (no incluidas).`
    }),
    crearJuguete({
        id: 128, num: 82,
        nombre: "Juego de Bingo con Bolillero Metalico 90 Numeros y 40 Cartones",
        precio: 60000,
        descripcion: `CARACTERÍSTICAS
- Incluye bolillero metálico, 90 balotas numeradas y 40 cartones.
- Ideal para reuniones familiares, celebraciones y juegos grupales.`
    }),
    crearJuguete({
        id: 129, num: 83,
        nombre: "Kit Cancha Porteria de Futbol Arcos Armables FIFA World",
        precio: 74900,
        descripcion: `CARACTERÍSTICAS
- Portería armable en PVC con malla (88 x 59 cm), tubos de distintos tramos, esquineros y balón (17 cm).
- Fácil de montar, desmontar y guardar para jugar en casa o patio.`
    }),
    crearJuguete({
        id: 130, num: 84,
        nombre: "Lampara Proyector Astronauta de Galaxia Nebulosa con Control",
        precio: 40000,
        descripcion: `CARACTERÍSTICAS
- Altura aprox. de 15 cm en ABS con cabezal giratorio y proyección de efectos tipo galaxia/nebulosa.
- Incluye control y cable USB (110/220V).`
    }),
    crearJuguete({
        id: 131, num: 85,
        nombre: "Patineta Monopatin Electrica Scooter con Luz LED",
        precio: 545000,
        descripcion: `CARACTERÍSTICAS
- Medidas extendido: 88 x 40 x 100 cm; estructura plegable de 24 V en aleación de aluminio con 2 ruedas y luz LED.
- Freno electrónico y de pie para uso recreativo exterior bajo supervisión adulta.`
    }),
    crearJuguete({
        id: 132, num: 86,
        nombre: "Patineta Monopatin Electrica con Bluetooth y Luz Para Niños",
        precio: 560000,
        descripcion: `CARACTERÍSTICAS
- Scooter plegable de 2 ruedas en aleación de aluminio; peso máximo 75 kg, velocidad hasta 12 km/h y autonomía aprox. hasta 8 km.
- Incorpora luz y conexión Bluetooth para uso recreativo juvenil.`
    }),
    crearJuguete({
        id: 133, num: 87,
        nombre: "Malumeta Scooter Electrica con Bluetooth Smart 6.5 Luz y Sonido",
        precio: 412000,
        descripcion: `CARACTERÍSTICAS
- Scooter eléctrico recargable 6,5" con velocidad hasta 12 km/h, carga máxima 80 kg y autonomía aprox. hasta 20 km.
- Incluye luz LED, sonido y Bluetooth para trayectos cortos y recreación.`
    }),
    crearJuguete({
        id: 134, num: 88,
        nombre: "Pistola de Hidrogel Rifle M416 con Luces LED y Humo",
        precio: 75000,
        descripcion: `CARACTERÍSTICAS
- Réplica estilo M416 con batería recargable, boquilla con luz LED y efecto de pulverización/humo.
- Alcance aprox. hasta 15 m con bolitas de hidrogel de 7–8 mm (incluye bolsita de 1000 unidades); recomendada de 5 a 7 años.`
    }),
    crearJuguete({
        id: 135, num: 89,
        nombre: "Peluche Arrullador Palmitas con Control Musical",
        precio: 72000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 75 x 104 x 13 cm en algodón y poliéster hipoalergénico con relleno suave.
- Movimiento rítmico tipo palmaditas, melodías y 3 velocidades ajustables para acompañar el descanso del bebé.`
    }),
    crearJuguete({
        id: 136, num: 90,
        nombre: "Walkie Talkie Intercomunicador Infantil con Pantalla y Camara Recargables",
        precio: 80000,
        descripcion: `CARACTERÍSTICAS
- Par de intercomunicadores infantiles recargables con cable USB, audio bidireccional y pantalla con cámara.
- Alcance indicado hasta 300 m; recomendado para niños de 3 a 6 años.`
    }),
    crearJuguete({
        id: 137, num: 91,
        nombre: "Alfombra Pizarra Magica Reutilizable Para Pintar Water Canvas",
        precio: 63000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 60 x 80 cm; funciona con agua para pintar sin manchar.
- Ilustraciones coloridas; recomendada para niños de 3 a 7 años. Pocas unidades disponibles.`
    }),
    crearJuguete({
        id: 138, num: 92,
        nombre: "Tableta Magica Luminosa Acrilica con Marcadores Likeide",
        precio: 28000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 20 x 30 cm en acrílico y plástico con iluminación LED de 5V (alimentación USB).
- Incluye 7 marcadores y paño de limpieza para dibujar y borrar fácilmente.`
    }),
    crearJuguete({
        id: 139, num: 93,
        nombre: "Juego de Mesa Cartas UNO Clasico",
        precio: 12000,
        descripcion: `CARACTERÍSTICAS
- Cartas plastificadas (aprox. 14,6 x 9,3 x 2 cm sin empaque) con colores, números, comodines y cartas de acción.
- Ideal para partidas rápidas en familia o con amigos.`
    }),
    crearJuguete({
        id: 140, num: 94,
        nombre: "Tableta Tiburon Lousa Magica Shark 8.5 LCD",
        precio: 24000,
        descripcion: `CARACTERÍSTICAS
- Pantalla LCD a color de 8,5" en marco plástico con diseño de tiburón; recomendada desde los 4 años.
- Incluye lápices para trazo fino y grueso y botón de borrado rápido.`
    }),
    crearJuguete({
        id: 141, num: 95,
        nombre: "Diadema Unicornio UN700 Bluetooth",
        precio: 55000,
        descripcion: `CARACTERÍSTICAS
- Conexión Bluetooth inalámbrica, micrófono integrado, entrada AUX 3,5 mm y ranura para tarjeta microSD.
- Diseño de unicornio con luces LED, batería recargable, diadema ajustable y almohadillas acolchadas.
‼ Color sujeto a disponibilidad; consultar antes de confirmar.`
    }),
    crearJuguete({
        id: 142, num: 96,
        nombre: "Maletin Kit de Arte Metalico Dibujo Creativo",
        precio: 68000,
        descripcion: `CARACTERÍSTICAS
- Maletín portátil con asa y cierres de seguridad que reúne 145 piezas de arte (colores, pinturas, pinceles y accesorios organizadores).
- Favorece la creatividad y el orden en casa o en viajes.`
    }),
    crearJuguete({
        id: 143, num: 97,
        nombre: "Super Set de Arte Grande 208 PCS",
        precio: 46000,
        descripcion: `CARACTERÍSTICAS
- Set de 208 piezas con marcadores, crayones, lápices de colores, pinceles y materiales de dibujo.
- Disponible en tonos rosado y azul; ideal para regalo y actividades artísticas.`
    }),
   {
        id: 144,
        codigo: "J98",
        nombre: "Lampara LED Escritorio Portalapices Luz Espejo Cerdo Recargable",
        categoria: "juguetes",
        precio: 32000,
        descripcion: `CARACTERÍSTICAS
- Lámpara de escritorio recargable con diseño de cerdito, luz LED, portalápices y espejo integrado.
- Tamaño compacto y práctico para escritorio, tocador o estudio.`,
        imagenes: [
            { principal: "img/JUGUETERÍA/J98/98.A.png", alternativas: [], valida: true },
            { principal: "img/JUGUETERÍA/J98/98.B.png", alternativas: [], valida: true }
        ]
    },
    crearJuguete({
        id: 145, num: 99,
        nombre: "Dinosaurio Zaza Grande",
        precio: 34000,
        descripcion: `CARACTERÍSTICAS
- Figura de dinosaurio de gran tamaño en material resistente y amigable para el juego infantil.
- Ideal para recrear aventuras jurásicas y acompañar colecciones de juguetes.`
    }),
    crearJuguete({
        id: 146, num: 100,
        nombre: "Impresora Termica Inalambrica",
        precio: 65000,
        descripcion: `CARACTERÍSTICAS
- Impresora térmica portátil e inalámbrica sin necesidad de tinta; se conecta fácilmente al celular.
- Ideal para imprimir notas, etiquetas, recordatorios, listas y bocetos rápidos.`
    }),
    crearJuguete({
        id: 147, num: 101,
        nombre: "Tableta Magica Pizarra 16 LCD",
        precio: 21000,
        descripcion: `CARACTERÍSTICAS
- Pantalla LCD de 16" sensible a la presión, ligera, portátil y de bajo consumo (borrado con un botón y bloqueo de pantalla).
- Ideal para apuntes, dibujos y prácticas sin gastar papel.`
    }),
    crearJuguete({
        id: 148, num: 102,
        nombre: "Tapete de Agua Para Bebes Inflable Didactico",
        precio: 22000,
        descripcion: `CARACTERÍSTICAS
- Tapete inflable didáctico con compartimento de agua y figuras flotantes coloridas en su interior.
- Estimula la coordinación, el movimiento y el juego boca abajo en bebés.`
    }),
    crearJuguete({
        id: 149, num: 103,
        nombre: "Juego de Mesa Basta 3.0",
        precio: 45000,
        descripcion: `CARACTERÍSTICAS
- Versión electrónica del clásico juego de palabras con luces LED, sonido y temporizador.
- Diseño redondo y práctico para jugar en familia o entre amigos.`
    }),
    crearJuguete({
        id: 150, num: 104,
        nombre: "Maleta Pañalera con Cambiador",
        precio: 68000,
        descripcion: `CARACTERÍSTICAS
- Amplia maleta pañalera con compartimentos organizadores, bolsillos laterales y cambiador portátil incluido.
- Colores disponibles: azul claro, morada, negra y gris.
‼ Cómoda y resistente para salidas, viajes o uso diario.`
    }),
    crearJuguete({
        id: 151, num: 105,
        nombre: "Mini Lavadora de Brochas y Esponjas Maquillaje",
        precio: 34000,
        descripcion: `CARACTERÍSTICAS
- Mini lavadora compacta en plástico resistente (diseño en tono rosa) para limpiar brochas y esponjas de maquillaje.
- Ayuda a mantener las herramientas limpias y en buen estado.`
    }),
    crearJuguete({
        id: 152, num: 106,
        nombre: "Calentador de Biberon Bebes",
        precio: 28000,
        descripcion: `CARACTERÍSTICAS
- Calentador compacto y práctico para entibiar biberones y alimentos líquidos de bebé de forma uniforme.
- Fácil de usar en casa y de transportar en salidas o viajes.`
    }),
    crearJuguete({
        id: 153, num: 107,
        nombre: "Mini Consola de Videojuegos Game Boy SUP",
        precio: 46000,
        descripcion: `CARACTERÍSTICAS
- Consola portátil compacta con pantalla a color, botones clásicos y juegos retro integrados.
- Ligera y fácil de llevar en bolsillo o mochila para entretenimiento rápido.`
    }),
    crearJuguete({
        id: 154, num: 108,
        nombre: "Piscina de Pelotas",
        precio: 98000,
        descripcion: `CARACTERÍSTICAS
- Piscina hexagonal portátil de aprox. 1,2 m x 60 cm; incluye 30 pelotas en colores rojo, azul, rosado y verde.
- Apta para interiores y exteriores como espacio de juego seguro.`
    }),
    crearJuguete({
        id: 155, num: 109,
        nombre: "Cartuchera Multifuncion",
        precio: 36000,
        descripcion: `CARACTERÍSTICAS
- Estuche/cartuchera con compartimentos y cierres para organizar lápices, colores, marcadores y accesorios escolares o de oficina.
- Diseño práctico, resistente y fácil de llevar en maleta o morral.`
    }),
    crearJuguete({
        id: 156, num: 110,
        nombre: "Capibara Manilla Luz Sonido Movimiento",
        precio: 27000,
        descripcion: `CARACTERÍSTICAS
- Manilla/pulsera interactiva con figura de capibara, luces, sonidos y movimiento.
- Divertida y llamativa para niños y fans de este personaje.`
    }),

    // ================= TECNOLOGÍA (Onn Watch y T1 - T34) =================
    crearTecnologia({
        id: 157, num: 0,
        codigoPersonalizado: "Onn Watch",
        carpetaPersonalizada: "T0",
        letras: ["A", "B", "C"],
        nombre: "Onn Watch Convertidor Smart TV Video Streaming",
        precio: 160000,
        descripcion: `CARACTERÍSTICAS
- Convierte televisores o monitores con entrada HDMI en Smart TV con sistema Google TV / Android TV.
- Control remoto con comando de voz (Google Assistant) y accesos directos; Chromecast integrado.
- Conectividad Wi-Fi de doble banda y Bluetooth para parlantes, audífonos o controles.
‼ Listo para usar (Plug & Play) con aplicaciones instaladas como Magis, deportes y youtube sin anuncios.`
    }),
    crearTecnologia({
        id: 158, num: 1,
        nombre: "Lampara Exterior Solar LED Jortan 250W con Sensor",
        precio: 166900,
        descripcion: `CARACTERÍSTICAS
- Potencia de 250W con panel solar, sensor de movimiento, control automático y protección IP64.
- Medidas aprox.: 74 cm (largo) x 24 cm (ancho); instalación sin cableado.
‼ Ideal para patios, fachadas, garajes, jardines y senderos exteriores.`
    }),
    crearTecnologia({
        id: 159, num: 2,
        nombre: "Tablet Android de 7 Pulgadas con Estuche y Accesorios Nodizz NPAD702",
        precio: 268900,
        descripcion: `CARACTERÍSTICAS
- Pantalla de 7" con sistema Android y funda protectora con asa y soporte integrada.
- Incluye accesorios variados (lápiz óptico, cargador, adaptador tipo C, correa, stickers, reglas y mini carro).
‼ Pensada para aprendizaje, videos y actividades infantiles.`
    }),
    crearTecnologia({
        id: 160, num: 3,
        nombre: "Audifonos Bluetooth Inalambricos Earcuff Aibimy",
        precio: 55000,
        descripcion: `CARACTERÍSTICAS
- Diseño tipo earcuff en plástico ligero con respuesta de frecuencia 20 Hz - 20 kHz y alcance hasta 10 m.
- Estuche de carga de 300 mAh y auriculares de 30 mAh c/u con control táctil y reconexión rápida.`
    }),
    crearTecnologia({
        id: 161, num: 4,
        nombre: "Parlante Bluetooth Inalambrico RGB Aibimy 30W Impermeable MY362BT",
        precio: 147500,
        descripcion: `CARACTERÍSTICAS
- Potencia de 30W, medidas aprox. 17 x 17 cm, batería de 6000 mAh (aprox. 6 a 8 h de uso) y resistencia al agua IPX6.
- Conectividad Bluetooth, USB, tarjeta TF, AUX, iluminación RGB y función TWS.`
    }),
    crearTecnologia({
        id: 162, num: 5,
        nombre: "Parlante Bluetooth Inalambrico RGB Aibimy 120W Impermeable MY392BT",
        precio: 452800,
        descripcion: `CARACTERÍSTICAS
- Potencia de 120W con correa de transporte, medidas aprox. 40 x 15 cm, batería de 20800 mAh (aprox. 6 a 8 h) y protección IPX6.
- Conectividad Bluetooth, USB, tarjeta TF, AUX, luces RGB y emparejamiento TWS.`
    }),
    crearTecnologia({
        id: 163, num: 6,
        nombre: "Parlante Bluetooth Inalambrico RGB Aibimy 40W Impermeable MY373BT",
        precio: 139900,
        descripcion: `CARACTERÍSTICAS
- Potencia de 40W, medidas aprox. 24 x 8,5 cm, batería de 6000 mAh (aprox. 6 a 8 h) y resistencia IPX6.
- Bluetooth, USB, tarjeta TF, AUX, iluminación RGB y conexión TWS.`
    }),
    crearTecnologia({
        id: 164, num: 7,
        nombre: "Radio Parlante Bluetooth Mercedes Clasico Recargable WS-1934",
        precio: 79900,
        descripcion: `CARACTERÍSTICAS
- Estilo clásico tipo vehículo con salida de 10W, medidas aprox. 31 x 10 cm y autonomía hasta aprox. 4 h.
- Bluetooth, USB, AUX, tarjeta TF, radio FM, luces LED frontales y función TWS.`
    }),
    crearTecnologia({
        id: 165, num: 8,
        nombre: "Radio Parlante Bluetooth Tesla con Pantalla WS-580",
        precio: 88500,
        descripcion: `CARACTERÍSTICAS
- Potencia RMS de 15W, medidas aprox. 39 x 10 cm y autonomía hasta aprox. 5 h.
- Bluetooth, radio FM, USB, tarjeta TF, manos libres, luces LED y pantalla superior con efecto luminoso.`
    }),
    crearTecnologia({
        id: 166, num: 9,
        nombre: "Parlante Bluetooth 3 Pulgadas MS-T",
        precio: 28900,
        descripcion: `CARACTERÍSTICAS
- Parlante portátil de 3" y 5W con asa, luz RGB, Bluetooth, USB, radio FM y carga por puerto Tipo-C (incluye cable).`
    }),
    crearTecnologia({
        id: 167, num: 10,
        nombre: "Pulsera Manilla con GPS Para Niños Silicona Ajustable F2",
        precio: 37900,
        descripcion: `CARACTERÍSTICAS
- Manilla ajustable de silicona suave y resistente diseñada para alojar localizadores tipo AirTag o similares.
- Cómoda y ligera para uso diario de niños y adultos.`
    }),
    crearTecnologia({
        id: 168, num: 11,
        nombre: "Cargador de Bateria Inteligente Coche 6A",
        precio: 52500,
        descripcion: `CARACTERÍSTICAS
- Cargador inteligente de 12V y 6A (modelo S8CE6cs) compatible con baterías AGM y GEL de 2 a 100 Ah.
‼ Ideal para autos, motos y camiones.`
    }),
    crearTecnologia({
        id: 169, num: 12,
        nombre: "Camara de Seguridad Triple Lente Exterior Wifi 360° HM-TC258",
        precio: 169900,
        descripcion: `CARACTERÍSTICAS
- Cámara IP WiFi de 12 MP en ABS con cobertura panorámica, visión diurna y nocturna a color, audio bidireccional y detección de movimiento humano.
- Protección IP66 para exterior y soporte para tarjeta TF hasta 128 GB.`
    }),
    crearTecnologia({
        id: 170, num: 13,
        nombre: "Camara de Seguridad Mini Interior Wifi HD Fija HM-TC286",
        precio: 62900,
        descripcion: `CARACTERÍSTICAS
- Resolución Full HD 1920x1080, medidas aprox. 11 x 5 x 3,5 cm, visión nocturna infrarroja y detección de movimiento con alertas.
- Admite tarjeta TF hasta 256 GB para vigilancia en interiores.`
    }),
    crearTecnologia({
        id: 171, num: 14,
        nombre: "Set Intercomunicador Q58-Max Moto Casco X2 Piezas",
        precio: 110000,
        descripcion: `CARACTERÍSTICAS
- Par de intercomunicadores para casco con Bluetooth 5.3, alcance hasta 500 m, autonomía hasta 25 h, IP65 y radio FM.
‼ Ideal para rodar acompañado con comunicación clara.`
    }),
    crearTecnologia({
        id: 172, num: 15,
        nombre: "Camara de Seguridad Panoramica Interior Wifi 360° HM-TC83",
        precio: 79900,
        descripcion: `CARACTERÍSTICAS
- Video 2K, visión nocturna, WiFi 2,4 GHz / 5G, vista 360°, seguimiento automático, audio bidireccional y botón de llamada rápida.
- Almacenamiento hasta 128 GB.`
    }),
    crearTecnologia({
        id: 173, num: 16,
        nombre: "Camara de Seguridad Doble Lente Exterior con Panel Solar Wifi HM-V001",
        precio: 182900,
        descripcion: `CARACTERÍSTICAS
- Panel solar integrado y baterías internas con lente PTZ (rotación 355°), visión nocturna a color con reflectores LED, alertas de movimiento y protección IP66.
- Soporta Micro SD hasta 128 GB; ideal para zonas sin fácil acceso a cableado.`
    }),
    crearTecnologia({
        id: 174, num: 17,
        nombre: "TV Stick Convertidor Smart TV 4K Ultra HD",
        precio: 74000,
        descripcion: `CARACTERÍSTICAS
- Resolución hasta 4K Ultra HD, sistema Android TV, WiFi 2.4G / 5G y memoria indicada de 8 GB RAM + 128 GB almacenamiento.
- Formato compacto para conectar al puerto HDMI del televisor.`
    }),
    crearTecnologia({
        id: 175, num: 18,
        nombre: "Lampara Proyector Estrellas Star Master",
        precio: 27000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 14 x 12,7 x 11,4 cm; iluminación LED de 5V con alimentación por cable USB o 3 pilas AA (no incluidas).
‼ Ideal para ambientar habitaciones y acompañar el descanso.`
    }),
    crearTecnologia({
        id: 176, num: 19,
        nombre: "Audifonos AirPods Pro 2 con Estuche NX-PRO2",
        precio: 26900,
        descripcion: `CARACTERÍSTICAS
- Conexión Bluetooth 5.2 compatible con iPhone y Android, micrófono y cancelación de ruido ENC.
- Empaque aprox. 18 x 9 x 3 cm; autonomía aprox. de 4 a 6 horas de reproducción con estuche protector.`
    }),
    crearTecnologia({
        id: 177, num: 20,
        nombre: "Lampara Luz LED de Emergencia Magnetica 33 CM",
        precio: 24500,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 33 x 4 cm; batería recargable de 800 mAh con autonomía hasta aprox. 8 horas y hasta 450 lúmenes.
- Práctica para cortes de energía y espacios de trabajo.`
    }),
    crearTecnologia({
        id: 178, num: 21,
        nombre: "Localizador Bluetooth GPS Compatible con iOS y Android Redondo N6-2",
        precio: 44900,
        descripcion: `CARACTERÍSTICAS
- Compatible con redes de búsqueda en iOS y Android, con emisión de sonido para ubicar objetos cercanos.
- Compacto y ligero para llaves, bolsos, maletas o mascotas.`
    }),
    crearTecnologia({
        id: 179, num: 22,
        nombre: "Parlante Grande Peluche con IA y Ojos Interactivos CH-M910",
        precio: 118000,
        descripcion: `CARACTERÍSTICAS
- Combina parlante de audio con diseño de peluche y ojos interactivos expresivos.
- Ideal para decorar habitaciones, escritorios o regalar.`
    }),
    crearTecnologia({
        id: 180, num: 23,
        nombre: "Masajeador Electrico Corporal Ventosa Calor",
        precio: 58900,
        descripcion: `CARACTERÍSTICAS
- Masajeador portátil recargable en ABS y TPR con 6 niveles/engranajes, función de calor y succión.
- Ayuda a relajar y descargar zonas de tensión muscular.`
    }),
    crearTecnologia({
        id: 181, num: 24,
        nombre: "Audifonos Diadema Gamer Weibo G50 RGB Headset",
        precio: 86900,
        descripcion: `CARACTERÍSTICAS
- Conexión USB Plug & Play con sonido envolvente virtual 7.1, micrófono e iluminación RGB.
- Cómodos y resistentes para PC y portátiles.`
    }),
    crearTecnologia({
        id: 182, num: 25,
        nombre: "Audifonos Diadema Gamer Weibo G10 Headset",
        precio: 74900,
        descripcion: `CARACTERÍSTICAS
- Diadema over-ear ligera y ergonómica con conexión USB para PC y portátil, micrófono y luz LED.
- Ideal para partidas prolongadas, música o videollamadas.`
    }),
    crearTecnologia({
        id: 183, num: 26,
        nombre: "Memoria USB Metalica 64GB Duka 3.0 High Speed",
        precio: 45900,
        descripcion: `CARACTERÍSTICAS
- Capacidad de 64 GB con interfaz USB 3.0 de alta velocidad y cuerpo metálico giratorio con argolla para llavero.
- Resistente a salpicaduras, magnetismo y rayos X.`
    }),
    crearTecnologia({
        id: 184, num: 27,
        nombre: "Tarjeta de Memoria Micro SD 64GB Clase 10 Duka",
        precio: 47900,
        descripcion: `CARACTERÍSTICAS
- Capacidad de 64 GB Clase 10 con adaptador incluido; lectura hasta 100 MB/s y escritura hasta 60 MB/s.
- Temperatura de operación de -25°C a 85°C para cámaras, celulares y consolas.`
    }),
    crearTecnologia({
        id: 185, num: 28,
        nombre: "Estabilizador Tripode Luz LED RGB con Microfono AY-49RGB",
        precio: 32900,
        descripcion: `CARACTERÍSTICAS
- Kit en ABS y acrílico con soporte/estabilizador para celular, luz LED RGB ajustable y micrófono con reducción de ruido.
- Ideal para videos, transmisiones en vivo y videollamadas.`
    }),
    crearTecnologia({
        id: 186, num: 29,
        nombre: "Multi Cigarrera Cargador Puertos USB-C Carro Adaptador Encendedor 7 en 1",
        precio: 29900,
        descripcion: `CARACTERÍSTICAS
- Adaptador de 12V/24V con 2 puertos USB, 1 puerto Tipo-C y tomas adicionales para conectar varios dispositivos en el vehículo.
- Protección contra sobrecargas, sobrecalentamiento y cortocircuitos.`
    }),
    crearTecnologia({
        id: 187, num: 30,
        nombre: "Compresor de Aire Iniciador de Bateria Portatil 3 en 1",
        precio: 124900,
        descripcion: `CARACTERÍSTICAS
- Equipo portátil multifunción con arranque auxiliar, compresor de aire, carga de 15V, salida de 8A y potencia máxima de 120W.
‼ Práctico respaldo en carretera para autos y camionetas.`
    }),
    crearTecnologia({
        id: 188, num: 31,
        nombre: "Audifonos Inalambricos Bluetooth RGB Cat Ear SY-BT618",
        precio: 49900,
        descripcion: `CARACTERÍSTICAS
- Bluetooth V5.3 (alcance aprox. 10 m, rango 2.402 - 2.480 GHz) con orejas de gato iluminadas con LED multicolor.
- Almohadillas acolchadas y diadema ajustable para música, juegos o llamadas.`
    }),
    crearTecnologia({
        id: 189, num: 32,
        nombre: "Proyector HY300",
        precio: 129900,
        descripcion: `CARACTERÍSTICAS
- Tamaño aprox. 17 x 10 cm, peso neto aprox. 530 g, 110/220V, procesador quad-core, 1 GB RAM + 8 GB ROM.
- WiFi doble banda 2.4/5G y Bluetooth 5.0 (conecta un dispositivo Bluetooth a la vez) para proyectar desde celular o laptop.`
    }),
    crearTecnologia({
        id: 190, num: 33,
        nombre: "CarPlay Pantalla Para Moto Multimedia Smart",
        precio: 179900,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 147 x 86 x 66 mm; compatible de forma inalámbrica con CarPlay y Android Auto, Wi-Fi y Bluetooth dual.
- Navegación GPS, reproducción de música, manos libres y asistente de voz para moto.`
    }),
    crearTecnologia({
        id: 191, num: 34,
        nombre: "Diadema Auriculares Bluetooth AirPods Max",
        precio: 79900,
        descripcion: `CARACTERÍSTICAS
- Conexión Bluetooth, cancelación/supresión de ruido, puerto de carga Tipo-C y estuche incluido.
- Diseño circumaural cómodo para escuchar música, ver series o trabajar.`
    }),

    // ================= ARTE Y HOGAR (A1 - A37) =================
    crearArteHogar({
        id: 192, num: 1,
        nombre: "Mesita de Noche Organizador 3 Niveles Redonda DR013",
        precio: 162900,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 58 cm (alto) x 32 cm (diámetro) en plástico ABS resistente y fácil de limpiar.
- 3 cajones corredizos (aprox. 7" de alto c/u) y carga máxima recomendada hasta 165 lb.
‼ Ideal para dormitorio, sala o baño.`
    }),
    crearArteHogar({
        id: 193, num: 2,
        nombre: "Lampara de Mesa LED Multifuncional con Puertos Power",
        precio: 46900,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 18 x 7 cm; 110V–250V (50/60Hz) en estructura plástica; disponible en rosa, blanco y azul.
- Integra lámpara LED con tomas/puertos (3 sockets, 2 USB y 2 Tipo-C) para ahorrar enchufes en mesa o escritorio.`
    }),
    crearArteHogar({
        id: 194, num: 3,
        nombre: "Extension de Luces Navideñas con Panel Solar 60 Metros Multicolor",
        precio: 72900,
        descripcion: `CARACTERÍSTICAS
- Extensión de aprox. 60 metros con 600 bombillos LED multicolor RGB, panel solar, potencia máx. 1W y 8 modos de iluminación.
‼ Ideal para decoración exterior o interior sin depender de toma corriente.`
    }),
    crearArteHogar({
        id: 195, num: 4,
        nombre: "Kit de Cables de Luces RGB 3 M Decorativas X10",
        precio: 25400,
        descripcion: `CARACTERÍSTICAS
- Pack de 10 tiras de 3 metros cada una (30 LEDs por tira) con cable plateado y porta pilas AA.
‼ Perfectas para decorar habitaciones, ventanas, regalos o eventos.`
    }),
    crearArteHogar({
        id: 196, num: 5,
        nombre: "Utensilios de Cocina 19 PCS Caja Grande",
        precio: 68800,
        descripcion: `CARACTERÍSTICAS
- Kit de 19 piezas (empaque aprox. 36 x 21,5 x 13 cm) con silicona de grado alimenticio libre de BPA y acero inoxidable.
- Incluye base organizadora y tabla de picar a juego.`
    }),
    crearArteHogar({
        id: 197, num: 6,
        nombre: "Set de Cuchillos de Cocina Giratorio 9 PCS",
        precio: 71200,
        descripcion: `CARACTERÍSTICAS
- Set de 9 piezas (empaque aprox. 38 x 17 x 16 cm) con hojas de acero inoxidable, mangos ergonómicos y base giratoria con afilador.
‼ Cubre cortes diarios de carnes, vegetales y preparación de alimentos.`
    }),
    crearArteHogar({
        id: 198, num: 7,
        nombre: "Vaso de Cereal Recipiente Doble Tapa con Cuchara",
        precio: 23500,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 18 cm (alto) x 7 cm (largo) en polipropileno grado alimenticio libre de BPA (560 ml inferior y 310 ml superior).
- Mantiene ingredientes secos y líquidos separados; incluye cuchara/tenedor y asa.`
    }),
    crearArteHogar({
        id: 199, num: 8,
        nombre: "Set Condimenteros X6 Piezas de Vidrio Giratorio OT-107",
        precio: 44200,
        descripcion: `CARACTERÍSTICAS
- 6 frascos de vidrio con tapa y base giratoria de 1 nivel para mantener especias y condimentos a la mano.
- Ahorra espacio en mesones o cocinas compactas.`
    }),
    crearArteHogar({
        id: 200, num: 9,
        nombre: "Cinta LED Tira de Luz RGB 5 Metros con Bluetooth y Control",
        precio: 26000,
        descripcion: `CARACTERÍSTICAS
- Tira LED RGB de 5 metros a 5V DC con conexión USB, control y modo sensible al ritmo de la música.
‼ Ideal para televisores, repisas, escritorios y habitaciones.`
    }),
    crearArteHogar({
        id: 201, num: 10,
        nombre: "Trapeador Microfibra Escurridor Giratorio",
        precio: 52900,
        descripcion: `CARACTERÍSTICAS
- Mango ajustable con rotación de 360°, mopa de microfibra plegable de aprox. 40 cm y escurridor integrado.
- Ligero y práctico para la limpieza diaria de pisos.`
    }),
    crearArteHogar({
        id: 202, num: 11,
        nombre: "Organizador Estante Gabinetes 4 Niveles",
        precio: 131200,
        descripcion: `CARACTERÍSTICAS
- Estante organizador de 4 niveles (aprox. 50 x 8,3 x 13,4 in) en estructura plástica color crema con puertas acrílicas imantadas.
- Plegable, sin herramientas y con cierres laterales; ideal para espacios angostos, baño o cocina.`
    }),
    crearArteHogar({
        id: 203, num: 12,
        nombre: "Asiento de Baño Silla Para Bebes con Ventosa",
        precio: 44800,
        descripcion: `CARACTERÍSTICAS
- Fabricado en PP + TPR con respaldo ergonómico y 4 ventosas inferiores para mayor adherencia.
- Recomendado para bebés desde los 6 meses en ducha o bañera bajo supervisión adulta.`
    }),
    crearArteHogar({
        id: 204, num: 13,
        nombre: "Tapete Alfombra de Silicona Escurridor de Platos con Drenaje",
        precio: 23000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 43 x 36 cm en silicona flexible, resistente al calor y antideslizante.
- Canales elevados que facilitan el secado y bordes que ayudan a contener el agua.`
    }),
    crearArteHogar({
        id: 205, num: 14,
        nombre: "Kit de Accesorios Conjunto Para Baño X6 Piezas",
        precio: 65300,
        descripcion: `CARACTERÍSTICAS
- Conjunto de 6 piezas en plástico: dispensador de jabón, jabonera, portacepillos, vaso, bote de basura y escobilla con soporte.
- Diseño decorativo con relieve de hojas. Pocas unidades disponibles.`
    }),
    crearArteHogar({
        id: 206, num: 15,
        nombre: "Rejilla Escurridor Estante Para Cocina en Acero Inoxidable",
        precio: 34800,
        descripcion: `CARACTERÍSTICAS
- Rejilla expandible de aprox. 10 a 21" en acero inoxidable/cromado con topes antideslizantes y drenaje.
- Apta para usar sobre el fregadero o en mesón. Pocas unidades disponibles.`
    }),
    crearArteHogar({
        id: 207, num: 16,
        nombre: "Pocillo Taza Mug Portatil Mezcladora Electrica",
        precio: 33900,
        descripcion: `CARACTERÍSTICAS
- Mug de aprox. 15 oz con interior/cuerpo en acero inoxidable y mezcla automática con un botón.
- Se recomienda lavar a mano sin sumergir la base electrónica. Pocas unidades disponibles.`
    }),
    crearArteHogar({
        id: 208, num: 17,
        nombre: "Caja Fuerte de Seguridad Digital con Llave y PIN",
        precio: 72900,
        descripcion: `CARACTERÍSTICAS
- Caja fuerte compacta de aprox. 4 litros en acero resistente con apertura por código PIN (3 a 8 dígitos) y 2 llaves de emergencia.
- Bloqueo temporal tras intentos fallidos consecutivos; ideal para documentos, dinero o joyas.`
    }),
    crearArteHogar({
        id: 209, num: 18,
        nombre: "Termo de Acero Inoxidable Vacuum Pot Termico 1500ML",
        precio: 76400,
        descripcion: `CARACTERÍSTICAS
- Capacidad de 1500 ml, medidas aprox. 150 x 113 x 335 mm, interior en acero inoxidable, manija, vaso y correa/detalle de soga.
- Aislamiento térmico al vacío hasta aprox. 10 h; disponible en negro y verde.`
    }),
    crearArteHogar({
        id: 210, num: 19,
        nombre: "Platero Organizador Multifuncional 3 Gabinetes Extra Grande 155x99x42CM",
        precio: 277900,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 155 x 99 x 42 cm en estructura de hierro resistente con 3 gabinetes y puertas cerradas; disponible en blanco y negro.
- Amplio espacio para vajilla, utensilios, cafeteras o despensa.`
    }),
    crearArteHogar({
        id: 211, num: 20,
        nombre: "Estante Organizador Para Lavadora 3 Niveles Metalico",
        precio: 55800,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 160 cm (alto) x 47 cm (ancho) x 25 cm (profundidad) en hierro desmontable de 3 niveles.
- Diseñado para aprovechar el espacio vertical sobre la lavadora o en zona de ropas.`
    }),
{
        id: 212,
        codigo: "A21",
        nombre: "Juego Set Cuchillos Lujo 6 Piezas con Pelador",
        categoria: "arte-hogar",
        precio: 39900,
        descripcion: `CARACTERÍSTICAS
- Incluye 5 cuchillos en acero inoxidable (cocina 8", cocinero 7", pan 8", queso 5" y pelar 3,5") más 1 pelador.
- Mangos ergonómicos antideslizantes en PP + TPR.`,
        imagenes: [
            { principal: "img/ARTE Y HOGAR/A21/A20.A.png", alternativas: [], valida: true },
            { principal: "img/ARTE Y HOGAR/A21/A20.B.png", alternativas: [], valida: true },
            { principal: "img/ARTE Y HOGAR/A21/A20.C.png", alternativas: [], valida: true }
        ]
    },

    crearArteHogar({
        id: 213, num: 22,
        nombre: "Almohada Cervical Curva Apoyo de Cuello Massager",
        precio: 34000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 22 x 17,5 x 12,5 cm en poliuretano con contorno curvo ergonómico.
- Brinda soporte en cuello y hombros durante breves descansos.`
    }),
    crearArteHogar({
        id: 214, num: 23,
        nombre: "Almohada Cervical Ortopedica de Espuma Tipo Estrella",
        precio: 57700,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 24" x 16" en espuma viscoelástica con diseño ergonómico de amplio apoyo.
- Ayuda a acomodar cabeza, cuello y hombros durante el descanso.`
    }),
    crearArteHogar({
        id: 215, num: 24,
        nombre: "Zapatero Estante de Almacenamiento 5 Niveles",
        precio: 28000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 57 x 20 x 65,5 cm; tubos metálicos ligeros y entrepaños de tela; armado rápido sin herramientas.
- Disponible en negro, rosa, gris y blanco.`
    }),
    crearArteHogar({
        id: 216, num: 25,
        nombre: "Tapete Peludo Pie de Cama 60X150CM",
        precio: 39900,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 60 x 150 cm en textura suave tipo felpa/peludo para interiores.
- Aporta calidez y suavidad junto a la cama, sofá o sala.`
    }),
    crearArteHogar({
        id: 217, num: 26,
        nombre: "Organizador Zapatero Forro Tela Diseño Torre 10 Niveles",
        precio: 46800,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 58 cm (ancho) x 158 cm (alto) x 30 cm (profundidad) con 10 niveles, tubos metálicos, conectores y cubierta con cremallera.
- Permite retirar un nivel para calzado más alto como botas.`
    }),
    crearArteHogar({
        id: 218, num: 27,
        nombre: "Dispensador Esterilizador Cepillos Dientes UV",
        precio: 28000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 190 x 125 x 47 mm; organizador recargable con desinfección UV sin necesidad de enchufe permanente.
- Práctico para mantener cepillos organizados y protegidos en el baño.`
    }),
    crearArteHogar({
        id: 219, num: 28,
        nombre: "Cepillo Limpieza Multifuncional 9 en 1 Electrico",
        precio: 46900,
        descripcion: `CARACTERÍSTICAS
- Cepillo eléctrico recargable (batería 2000 mAh, carga USB ~3,5 h, autonomía aprox. 30–50 min) con 2 velocidades (400 y 480 RPM) y mango extensible de 61 a 120 cm.
- Incluye 9 cabezales intercambiables para pisos, juntas, baño, vidrios y rincones; cabezales resistentes al agua (IPX7, no sumergir todo el cuerpo).`
    }),
    crearArteHogar({
        id: 220, num: 29,
        nombre: "Pistola de Masajes Frio Calor Recargable",
        precio: 54900,
        descripcion: `CARACTERÍSTICAS
- Masajeador recargable por USB con vibración, niveles de intensidad, función frío/calor y 6 cabezales intercambiables.
- Ideal para relajar músculos tras ejercicio o jornadas extensas.`
    }),
    crearArteHogar({
        id: 221, num: 30,
        nombre: "Toldillo Mosquitero Plegable Cama 190 X 160 CM",
        precio: 50000,
        descripcion: `CARACTERÍSTICAS
- Medidas aprox.: 190 x 160 cm; estructura plegable y fácil de armar para proteger cama o sofá contra insectos sin usar químicos.`
    }),
    crearArteHogar({
        id: 222, num: 31,
        nombre: "Guadaña Podadora Cortadora Cesped 2 Baterias",
        precio: 92200,
        descripcion: `CARACTERÍSTICAS
- Guadaña eléctrica recargable con 2 baterías y cargador; incluye disco, cuchillas de metal y cuchillas plásticas para césped y maleza ligera.
- El color puede variar según disponibilidad.`
    }),
    crearArteHogar({
        id: 223, num: 32,
        nombre: "Batidora Electrica de Mano",
        precio: 34000,
        descripcion: `CARACTERÍSTICAS
- Batidora de mano práctica y ligera para mezclar y batir ingredientes en cocina y repostería.
- Fácil de limpiar y guardar.`
    }),
    crearArteHogar({
        id: 224, num: 33,
        nombre: "Raqueta Matamosquito recargable lampara uv",
        precio: 37900,
        descripcion: `CARACTERÍSTICAS
-Despídete de los molestos zancudos y moscas con nuestra raqueta eléctrica recargable. Potente, eficiente y fácil de usar, esta herramienta esencial te brinda protección contra insectos de manera rápida y efectiva. ¡Mantén tu hogar libre de plagas y disfruta de tus espacios al aire libre sin interrupciones!
-Raqueta Recargable
-Función de lampara uv`
    }),
    crearArteHogar({
        id: 225, num: 34,
        nombre: "Licuadora Personal Portatil",
        precio: 29900,
        descripcion: `CARACTERÍSTICAS
- Vaso licuador personal recargable por USB, compacto y fácil de llevar.
- Ideal para batidos, jugos y mezclas rápidas en casa, oficina o gimnasio.`
    }),
    crearArteHogar({
        id: 226, num: 35,
        nombre: "Afilador Electrico Pilas",
        precio: 27000,
        descripcion: `CARACTERÍSTICAS
- Afilador compacto a pilas para mantener el filo de cuchillos de uso cotidiano de forma rápida y sencilla.
- Base estable y manejo práctico en cocina.`
    }),
    crearArteHogar({
        id: 227, num: 36,
        nombre: "Mini Waflera Mickey",
        precio: 38900,
        descripcion: `CARACTERÍSTICAS
- Waflera compacta con diseño inspirado en Mickey para preparar waffles individuales en pocos minutos.
- Práctica para desayunos, meriendas y recetas infantiles.`
    }),
    crearArteHogar({
        id: 228, num: 37,
        nombre: "Mini Waflera Redonda",
        precio: 40900,
        descripcion: `CARACTERÍSTICAS
- Waflera redonda compacta para preparar porciones individuales de forma rápida y uniforme.
- Fácil de almacenar en cualquier cocina.`
    })
];

let carrito = [];
let productoActivoDetalleId = null;
let galeriaActual = [];
let indiceFotoActual = 0;

const LIMITE_PRODUCTOS_POR_LOTE = 32;
let listaActualCatalogo = [];
let limiteVisibleActual = LIMITE_PRODUCTOS_POR_LOTE;
let tituloActualCatalogo = "Catálogo";
let esBusquedaSinResultados = false;

const NUMERO_WHATSAPP = "573123125099";

const MASCOTA_BASE_RIGHT = "0px";
const MASCOTA_BASE_BOTTOM = "164px";

// ELEMENTOS DEL DOM
const contenedorProductos = document.getElementById("contenedor-productos");
const tituloSeccion = document.getElementById("titulo-seccion");
const contadorProductos = document.getElementById("contador-productos");
const mascota = document.getElementById("mascota-virtual");
const mascotaImg = document.getElementById("mascota-img");
const mascotaGlobo = document.getElementById("mascota-globo");

const modalDetalle = document.getElementById("modal-detalle");
const zonaFotoTactil = document.getElementById("zona-foto-tactil");
const detalleFotoPrincipal = document.getElementById("detalle-foto-principal");
const detalleMiniaturas = document.getElementById("detalle-miniaturas");
const contadorFotos = document.getElementById("contador-fotos");

const formatoPrecio = (valor) => Number(valor || 0).toLocaleString("es-CO");

function construirUrlWhatsAppDirecto(textoExtra = "") {
    const baseMsg = textoExtra ||
        "Hola, estuve revisando el catálogo de Distribuciones GEPS y me gustaría consultar disponibilidad y opciones de precio.";
    return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(baseMsg)}`;
}

function resetearMascota() {
    if (!mascota || !mascotaImg || !mascotaGlobo) return;
    mascota.style.left = "auto";
    mascota.style.right = MASCOTA_BASE_RIGHT;
    mascota.style.bottom = MASCOTA_BASE_BOTTOM;
    mascotaImg.src = "img/Mascota1.png";
    mascotaGlobo.textContent = "¡Listo para llevar tu pedido!";
}

function cerrarDetalleProducto() {
    productoActivoDetalleId = null;
    if (modalDetalle) {
        modalDetalle.classList.add("oculto");
    }
}

// RENDERIZAR PIE DE PAGINACIÓN ("VER MÁS") Y MENSAJE DE AYUDA / WHATSAPP
function renderizarPieCatalogo() {
    if (!contenedorProductos) return;

    const pieExistente = document.getElementById("pie-catalogo-dinamico");
    if (pieExistente) pieExistente.remove();

    const totalDisponibles = listaActualCatalogo.length;
    const restantes = Math.max(0, totalDisponibles - limiteVisibleActual);

    const pie = document.createElement("div");
    pie.id = "pie-catalogo-dinamico";
    pie.style.cssText = "width:100%; margin-top:24px; padding:18px 12px; display:flex; flex-direction:column; align-items:center; gap:14px; text-align:center;";

    if (!esBusquedaSinResultados && restantes > 0) {
        const btnVerMas = document.createElement("button");
        btnVerMas.type = "button";
        btnVerMas.id = "btn-ver-mas-productos";
        btnVerMas.className = "btn-ver-detalle";
        btnVerMas.style.cssText = "padding:12px 24px; font-size:0.95rem; font-weight:700; cursor:pointer;";
        btnVerMas.textContent = `Ver más productos`;
        btnVerMas.addEventListener("click", () => {
            limiteVisibleActual += LIMITE_PRODUCTOS_POR_LOTE;
            mostrarProductos(listaActualCatalogo, tituloActualCatalogo, { mantenerLimite: true });
        });
        pie.appendChild(btnVerMas);
    }

    const msgBox = document.createElement("div");
    msgBox.style.cssText = "max-width:680px; background:#f9fafb; border:1px solid #e5e7eb; border-radius:12px; padding:14px 16px; color:#374151; font-size:0.92rem; line-height:1.5;";
    msgBox.innerHTML = `
        <p style="margin:0 0 10px 0;">
            ¿No encuentras lo que necesitas o al precio que deseas? Sigue explorando nuestro catálogo o comunícate directamente con nosotros por el botón de WhatsApp; seguro tenemos lo que buscas y en el rango de precio que deseas.
        </p>
        <a href="${construirUrlWhatsAppDirecto()}" target="_blank" rel="noopener noreferrer"
           style="display:inline-flex; align-items:center; gap:6px; background:#16a34a; color:#fff; text-decoration:none; padding:9px 16px; border-radius:8px; font-weight:700; font-size:0.88rem;">
            Consultar por WhatsApp
        </a>
    `;
    pie.appendChild(msgBox);

    contenedorProductos.parentNode?.appendChild(pie);
}

// RENDERIZAR TARJETAS DE PRODUCTOS (MÁXIMO POR LOTE)
function mostrarProductos(lista, titulo = "Catálogo", opciones = {}) {
    if (!contenedorProductos) return;

    listaActualCatalogo = Array.isArray(lista) ? lista : [];
    tituloActualCatalogo = titulo;
    if (!opciones.mantenerLimite) {
        limiteVisibleActual = LIMITE_PRODUCTOS_POR_LOTE;
    }

    const totalEnLista = listaActualCatalogo.length;
    const visibles = listaActualCatalogo.slice(0, limiteVisibleActual);

    if (tituloSeccion) tituloSeccion.textContent = titulo;
    if (contadorProductos) {
        if (totalEnLista > LIMITE_PRODUCTOS_POR_LOTE) {
            contadorProductos.textContent = `Tenemos más de ${totalEnLista} productos para ti`;
        } else {
            contadorProductos.textContent = `${totalEnLista} producto${totalEnLista === 1 ? "" : "s"}`;
        }
    }

    contenedorProductos.innerHTML = "";
    esBusquedaSinResultados = false;

    if (!totalEnLista) {
        esBusquedaSinResultados = true;
        const termino = (inputBusqueda?.value || "").trim();
        contenedorProductos.innerHTML = `
            <div style="width:100%; max-width:680px; margin:20px auto; background:#fefce8; border:1px solid #fde68a; border-radius:12px; padding:20px; text-align:center; color:#374151; line-height:1.55;">
                <p style="margin:0 0 8px 0; font-weight:700; font-size:1rem; color:#111827;">
                    No encontramos productos que coincidan exactamente con ${termino ? `"${termino}"` : "tu búsqueda"}.
                </p>
                <p style="margin:0 0 14px 0; font-size:0.92rem;">
                    ¿No encuentras lo que necesitas o al precio que deseas? Sigue explorando nuestro catálogo o comunícate directamente con nosotros por WhatsApp; seguro tenemos lo que buscas y en el rango de precio que deseas.
                </p>
                <a href="${construirUrlWhatsAppDirecto(termino ? `Hola, busqué "${termino}" en el catálogo y quisiera saber si lo tienen disponible o alguna opción similar.` : "")}"
                   target="_blank" rel="noopener noreferrer"
                   style="display:inline-flex; align-items:center; gap:6px; background:#16a34a; color:#fff; text-decoration:none; padding:9px 16px; border-radius:8px; font-weight:700; font-size:0.88rem;">
                    Escríbenos por WhatsApp
                </a>
            </div>
        `;
        renderizarPieCatalogo();
        return;
    }

    const fragmento = document.createDocumentFragment();

    visibles.forEach(prod => {
        const card = document.createElement("article");
        card.className = "tarjeta-producto";

        const fotosDisponibles = (prod.imagenes && prod.imagenes.length > 0)
            ? prod.imagenes.filter(f => f && f.valida !== false)
            : (prod.imagen ? [prod.imagen] : []);
        const primeraFoto = fotosDisponibles[0] || (prod.imagenes && prod.imagenes[0]);

        card.innerHTML = `
            <div class="prod-foto-box" onclick="abrirDetalleProducto(${prod.id})">
                <img src="${obtenerUrlImagen(primeraFoto)}" alt="${prod.nombre}" class="prod-img" data-alt-idx="0" loading="lazy" decoding="async">
            </div>
            <div class="prod-cuerpo">
                <span class="prod-codigo">${prod.categoria} · ${prod.codigo}</span>
                <h3 class="prod-nombre" onclick="abrirDetalleProducto(${prod.id})">${prod.nombre}</h3>
                <div class="prod-precio">$${formatoPrecio(prod.precio)}</div>
                <div class="prod-acciones">
                    <button type="button" class="btn-ver-detalle" onclick="abrirDetalleProducto(${prod.id})">Ver detalle</button>
                    <button type="button" class="btn-agregar-carrito" onclick="agregarAlCarrito(${prod.id}, event)">Agregar</button>
                </div>
            </div>
        `;

        const imgEl = card.querySelector(".prod-img");
        if (imgEl && primeraFoto) {
            imgEl.addEventListener("load", () => {
                imgEl.style.opacity = "1";
                if (typeof primeraFoto === "object") {
                    primeraFoto._urlResuelta = imgEl.currentSrc || imgEl.src;
                    primeraFoto.valida = true;
                }
            }, { once: true });

            imgEl.addEventListener("error", () => {
                manejarErrorImagen(imgEl, primeraFoto, () => {
                    imgEl.style.opacity = "0.25";
                });
            });
        }

        fragmento.appendChild(card);
    });

    contenedorProductos.appendChild(fragmento);
    renderizarPieCatalogo();
}

// ACTUALIZAR CONTADOR Y FLECHAS SEGÚN IMÁGENES VÁLIDAS
function sincronizarControlesGaleria() {
    const btnPrev = document.getElementById("btn-foto-anterior");
    const btnNext = document.getElementById("btn-foto-siguiente");
    const total = galeriaActual.length;

    if (!total) {
        if (contadorFotos) contadorFotos.textContent = "0 / 0";
        if (btnPrev) btnPrev.style.display = "none";
        if (btnNext) btnNext.style.display = "none";
        return;
    }

    if (indiceFotoActual >= total) {
        indiceFotoActual = 0;
    }

    if (contadorFotos) contadorFotos.textContent = `${indiceFotoActual + 1} / ${total}`;
    const mostrarFlechas = total > 1;
    if (btnPrev) btnPrev.style.display = mostrarFlechas ? "" : "none";
    if (btnNext) btnNext.style.display = mostrarFlechas ? "" : "none";
}

// CAMBIAR FOTO EN EL MODAL DE DETALLE
function renderizarFotoActiva() {
    if (!galeriaActual.length || !detalleFotoPrincipal) return;

    const fotoObj = galeriaActual[indiceFotoActual];
    detalleFotoPrincipal.style.opacity = "1";
    detalleFotoPrincipal.dataset.altIdx = "0";
    detalleFotoPrincipal.onload = () => {
        if (typeof fotoObj === "object") {
            fotoObj._urlResuelta = detalleFotoPrincipal.currentSrc || detalleFotoPrincipal.src;
            fotoObj.valida = true;
        }
        sincronizarControlesGaleria();
    };
    detalleFotoPrincipal.onerror = () => {
        manejarErrorImagen(detalleFotoPrincipal, fotoObj, () => {
            const idxEliminado = indiceFotoActual;
            galeriaActual.splice(idxEliminado, 1);
            const miniaturaAEliminar = detalleMiniaturas?.children?.[idxEliminado];
            if (miniaturaAEliminar) {
                miniaturaAEliminar.remove();
            }
            if (!galeriaActual.length) {
                detalleFotoPrincipal.style.opacity = "0.25";
                sincronizarControlesGaleria();
                return;
            }
            indiceFotoActual = idxEliminado % galeriaActual.length;
            renderizarFotoActiva();
        });
    };
    detalleFotoPrincipal.src = obtenerUrlImagen(fotoObj);

    // Precargar las siguientes fotos en memoria para cambio instantáneo en celular
    if (galeriaActual.length > 1) {
        const sigIdx = (indiceFotoActual + 1) % galeriaActual.length;
        const antIdx = (indiceFotoActual - 1 + galeriaActual.length) % galeriaActual.length;
        [sigIdx, antIdx].forEach(i => {
            const urlPrecarga = obtenerUrlImagen(galeriaActual[i]);
            if (urlPrecarga) {
                const imgPre = new Image();
                imgPre.src = urlPrecarga;
            }
        });
    }

    sincronizarControlesGaleria();

    document.querySelectorAll(".miniatura-img").forEach((thumb, i) => {
        thumb.classList.toggle("activa", i === indiceFotoActual);
        if (i === indiceFotoActual) {
            thumb.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
    });
}

function cambiarFotoDetalle(paso) {
    if (!galeriaActual.length) return;
    indiceFotoActual = (indiceFotoActual + paso + galeriaActual.length) % galeriaActual.length;
    renderizarFotoActiva();
}

const btnFotoAnterior = document.getElementById("btn-foto-anterior");
const btnFotoSiguiente = document.getElementById("btn-foto-siguiente");

if (btnFotoAnterior) {
    btnFotoAnterior.addEventListener("click", (e) => {
        e.stopPropagation();
        cambiarFotoDetalle(-1);
    });
}

if (btnFotoSiguiente) {
    btnFotoSiguiente.addEventListener("click", (e) => {
        e.stopPropagation();
        cambiarFotoDetalle(1);
    });
}

// NAVEGACIÓN TÁCTIL Y POR ARRASTRE (SWIPE IZQUIERDA / DERECHA)
let inicioX = 0;
let rastreandoGesto = false;

function procesarGestoHorizontal(finX) {
    if (!rastreandoGesto) return;
    rastreandoGesto = false;
    const diferencia = finX - inicioX;
    if (Math.abs(diferencia) > 35) {
        if (diferencia < 0) {
            cambiarFotoDetalle(1);
        } else {
            cambiarFotoDetalle(-1);
        }
    }
}

if (zonaFotoTactil) {
    zonaFotoTactil.addEventListener("touchstart", (e) => {
        if (e.target.closest(".btn-flecha-foto")) return;
        inicioX = e.touches[0].clientX;
        rastreandoGesto = true;
    }, { passive: true });

    zonaFotoTactil.addEventListener("touchend", (e) => {
        if (!e.changedTouches.length) return;
        procesarGestoHorizontal(e.changedTouches[0].clientX);
    }, { passive: true });

    zonaFotoTactil.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") return;
        if (e.target.closest(".btn-flecha-foto")) return;
        inicioX = e.clientX;
        rastreandoGesto = true;
    });
}

window.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch") return;
    procesarGestoHorizontal(e.clientX);
});

// FORMATO DE DESCRIPCIÓN COMO LISTA
function formatearDescripcionLista(texto) {
    if (!texto) return "";
    const lineas = String(texto)
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);

    return lineas.map(linea => {
        if (/^CARACTER[ÍI]STICAS$/i.test(linea)) {
            return `<div class="desc-titulo" style="font-weight:700; margin-top:4px;">CARACTERÍSTICAS</div>`;
        }
        if (linea.startsWith("- ")) {
            return `<div class="desc-item" style="padding-left:8px;">• ${linea.slice(2).trim()}</div>`;
        }
        if (linea.startsWith("‼")) {
            return `<div class="desc-nota" style="margin-top:6px; padding:8px 10px; border-radius:8px; background:#fff8e7;">${linea}</div>`;
        }
        return `<div class="desc-linea">${linea}</div>`;
    }).join("");
}

let tokenDetalleActual = 0;

function obtenerPrimeraUrlCandidata(prod) {
    const fuente = (prod.imagenes && prod.imagenes.length > 0)
        ? prod.imagenes
        : (prod.imagen ? [prod.imagen] : []);
    const primera = fuente.find(f => f && f.valida !== false) || fuente[0];
    if (!primera) return "";
    if (typeof primera === "string") return primera;
    return primera._urlResuelta || primera.principal || "";
}

function probarImagenRapida(url, timeoutMs = 450) {
    return new Promise(resolve => {
        if (!url) return resolve(null);
        const img = new Image();
        let resuelto = false;

        const timer = setTimeout(() => {
            if (!resuelto) {
                resuelto = true;
                img.src = "";
                resolve(null);
            }
        }, timeoutMs);

        img.onload = () => {
            if (!resuelto) {
                resuelto = true;
                clearTimeout(timer);
                resolve(img.currentSrc || img.src || url);
            }
        };

        img.onerror = () => {
            if (!resuelto) {
                resuelto = true;
                clearTimeout(timer);
                resolve(null);
            }
        };

        img.decoding = "async";
        img.src = url;
    });
}

async function resolverFotosValidas(prod, token) {
    const fuenteFotos = (prod.imagenes && prod.imagenes.length > 0)
        ? prod.imagenes
        : (prod.imagen ? [prod.imagen] : []);

    const resultados = await Promise.all(fuenteFotos.map(async (fotoObj) => {
        if (token !== tokenDetalleActual) return null;
        if (!fotoObj || fotoObj.valida === false) return null;

        if (typeof fotoObj === "string") {
            const ok = await probarImagenRapida(fotoObj);
            return ok ? ok : null;
        }

        if (fotoObj._urlResuelta) {
            return fotoObj;
        }

        const candidatos = [fotoObj.principal, ...(fotoObj.alternativas || [])].filter(Boolean);
        // Probar en grupos paralelos rápidos para respuesta inmediata en celular
        for (let i = 0; i < candidatos.length; i += 6) {
            if (token !== tokenDetalleActual) return null;
            const lote = candidatos.slice(i, i + 6);
            const cargadas = await Promise.all(lote.map(u => probarImagenRapida(u, 450)));
            const encontrada = cargadas.find(Boolean);
            if (encontrada) {
                fotoObj._urlResuelta = encontrada;
                fotoObj.valida = true;
                return fotoObj;
            }
        }

        fotoObj.valida = false;
        return null;
    }));

    return resultados.filter(Boolean);
}

// ABRIR MODAL DE DETALLE CON RESPUESTA INMEDIATA
async function abrirDetalleProducto(idProducto) {
    const prod = productos.find(p => p.id === idProducto);
    if (!prod) return;

    const miToken = ++tokenDetalleActual;
    productoActivoDetalleId = prod.id;
    indiceFotoActual = 0;

    const elCat = document.getElementById("detalle-categoria");
    const elNombre = document.getElementById("detalle-nombre");
    const elPrecio = document.getElementById("detalle-precio");
    const elDesc = document.getElementById("detalle-descripcion");

    if (elCat) elCat.textContent = `${prod.categoria} · ${prod.codigo}`;
    if (elNombre) elNombre.textContent = prod.nombre;
    if (elPrecio) elPrecio.textContent = `$${formatoPrecio(prod.precio)}`;
    if (elDesc) {
        elDesc.style.display = "flex";
        elDesc.style.flexDirection = "column";
        elDesc.style.gap = "8px";
        elDesc.style.lineHeight = "1.45";
        elDesc.innerHTML = formatearDescripcionLista(prod.descripcion);
    }

    // Mostrar la primera foto de inmediato sin esperar el escaneo
    const urlInicial = obtenerPrimeraUrlCandidata(prod);
    galeriaActual = urlInicial ? [urlInicial] : [];

    if (detalleFotoPrincipal) {
        detalleFotoPrincipal.onload = null;
        detalleFotoPrincipal.onerror = null;
        detalleFotoPrincipal.alt = prod.nombre;
        detalleFotoPrincipal.style.opacity = "1";
        if (urlInicial) {
            detalleFotoPrincipal.src = urlInicial;
        } else {
            detalleFotoPrincipal.removeAttribute("src");
            detalleFotoPrincipal.style.opacity = "0.25";
        }
    }

    if (detalleMiniaturas) {
        detalleMiniaturas.innerHTML = "";
    }
    if (contadorFotos) {
        contadorFotos.textContent = urlInicial ? "1 / ..." : "0 / 0";
    }

    const btnPrev = document.getElementById("btn-foto-anterior");
    const btnNext = document.getElementById("btn-foto-siguiente");
    if (btnPrev) btnPrev.style.display = "none";
    if (btnNext) btnNext.style.display = "none";

    if (modalDetalle) modalDetalle.classList.remove("oculto");

    // Resolver todas las fotos de la galería en segundo plano
    const fotosValidas = await resolverFotosValidas(prod, miToken);
    if (miToken !== tokenDetalleActual || productoActivoDetalleId !== prod.id) return;

    if (fotosValidas.length > 0) {
        galeriaActual = fotosValidas;
        indiceFotoActual = 0;

        if (detalleMiniaturas) {
            detalleMiniaturas.innerHTML = "";
            galeriaActual.forEach((fotoObj, idx) => {
                const thumb = document.createElement("img");
                thumb.src = obtenerUrlImagen(fotoObj);
                thumb.alt = `${prod.nombre} foto ${idx + 1}`;
                thumb.className = `miniatura-img ${idx === 0 ? "activa" : ""}`;
                thumb.loading = "eager";
                thumb.decoding = "async";
                thumb.addEventListener("click", () => {
                    indiceFotoActual = idx;
                    renderizarFotoActiva();
                });
                detalleMiniaturas.appendChild(thumb);
            });
        }

        renderizarFotoActiva();
    } else if (!urlInicial && detalleFotoPrincipal) {
        detalleFotoPrincipal.style.opacity = "0.25";
        sincronizarControlesGaleria();
    }
}

// BOTONES DENTRO DEL MODAL DE DETALLE (CERRAR Y AGREGAR AL CARRITO)
function accionAgregarDetalleActual(e) {
    if (productoActivoDetalleId === null || productoActivoDetalleId === undefined) return;
    const cajaDetalle = document.querySelector(".modal-detalle-box");
    let destinoEvento = e;

    if (cajaDetalle) {
        const rect = cajaDetalle.getBoundingClientRect();
        destinoEvento = {
            clientX: rect.left + rect.width * 0.45,
            clientY: rect.top + Math.min(rect.height * 0.4, 240)
        };
    }

    agregarAlCarrito(productoActivoDetalleId, destinoEvento);
}

const btnCerrarDetalle = document.getElementById("btn-cerrar-detalle");
const btnVolverExplorar = document.getElementById("btn-volver-explorar");
const btnDetalleAgregar = document.getElementById("btn-detalle-agregar");

if (btnCerrarDetalle) btnCerrarDetalle.addEventListener("click", cerrarDetalleProducto);
if (btnVolverExplorar) btnVolverExplorar.addEventListener("click", cerrarDetalleProducto);
if (btnDetalleAgregar) btnDetalleAgregar.addEventListener("click", accionAgregarDetalleActual);

// Delegación de respaldo por si el HTML del modal se inyecta dinámicamente
document.addEventListener("click", (e) => {
    if (e.target.closest("#btn-cerrar-detalle, #btn-volver-explorar")) {
        cerrarDetalleProducto();
        return;
    }
    if (e.target.closest("#btn-detalle-agregar")) {
        accionAgregarDetalleActual(e);
    }
});

// MEZCLA ALEATORIA PARA SECCIÓN "EXPLORA"
function cargarExplora() {
    const mezclados = [...productos].sort(() => Math.random() - 0.5);
    mostrarProductos(mezclados, "✨ Explora (Selección aleatoria)");
}

// CAMBIO DE CATEGORÍAS
document.querySelectorAll(".cat-item").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".cat-item").forEach(b => b.classList.remove("activo"));
        btn.classList.add("activo");

        const cat = btn.dataset.categoria;
        if (cat === "explora") {
            cargarExplora();
        } else {
            const filtrados = productos.filter(p => p.categoria === cat);
            const nombreCat = btn.querySelector("span")?.textContent || cat;
            mostrarProductos(filtrados, `Categoría: ${nombreCat}`);
        }
    });
});

// BUSCADOR
const boxBusqueda = document.getElementById("barra-busqueda-box");
const inputBusqueda = document.getElementById("input-busqueda");
const btnToggleBuscador = document.getElementById("btn-toggle-buscador");
const btnCerrarBusqueda = document.getElementById("btn-cerrar-busqueda");

if (btnToggleBuscador && boxBusqueda && inputBusqueda) {
    btnToggleBuscador.addEventListener("click", () => {
        boxBusqueda.classList.toggle("oculto");
        inputBusqueda.focus();
    });
}

if (btnCerrarBusqueda && boxBusqueda && inputBusqueda) {
    btnCerrarBusqueda.addEventListener("click", () => {
        boxBusqueda.classList.add("oculto");
        inputBusqueda.value = "";
        cargarExplora();
    });
}

if (inputBusqueda) {
    inputBusqueda.addEventListener("input", (e) => {
        const texto = e.target.value.toLowerCase().trim();
        if (!texto) {
            cargarExplora();
            return;
        }
        const resultados = productos.filter(p =>
            p.nombre.toLowerCase().includes(texto) ||
            p.codigo.toLowerCase().includes(texto) ||
            p.descripcion.toLowerCase().includes(texto) ||
            (p.descripcionPDF && p.descripcionPDF.toLowerCase().includes(texto))
        );
        mostrarProductos(resultados, `Resultados para "${e.target.value}"`);
    });
}

// FUNCIÓN ÚNICA DE AGREGAR AL CARRITO
function agregarAlCarrito(idProducto, evento) {
    const producto = productos.find(p => p.id === idProducto);
    if (!producto) return;

    const existente = carrito.find(item => item.id === idProducto);
    if (existente) {
        existente.cantidad++;
    } else {
        carrito.push({ ...producto, cantidad: 1 });
    }

    if (mascota && mascotaImg && mascotaGlobo) {
        const x = (evento && typeof evento.clientX === "number" && evento.clientX > 0)
            ? evento.clientX
            : window.innerWidth * 0.5;
        const y = (evento && typeof evento.clientY === "number" && evento.clientY > 0)
            ? evento.clientY
            : window.innerHeight * 0.45;

        mascota.style.right = "auto";
        mascota.style.left = `${Math.min(Math.max(x - 51, 12), window.innerWidth - 115)}px`;
        mascota.style.bottom = `${Math.min(Math.max(window.innerHeight - y - 51, 90), window.innerHeight - 140)}px`;
        mascotaImg.src = "img/Mascota2.png";
        mascotaGlobo.textContent = `¡Voy por ${producto.nombre.substring(0, 14)}...!`;

        setTimeout(() => {
            mascota.style.left = "auto";
            mascota.style.right = MASCOTA_BASE_RIGHT;
            mascota.style.bottom = MASCOTA_BASE_BOTTOM;
            mascotaImg.src = "img/Mascota3.png";
            mascotaGlobo.textContent = "¡Llevándolo al carrito!";
            actualizarCarritoUI();
        }, 950);

        setTimeout(() => {
            resetearMascota();
        }, 2450);
    } else {
        actualizarCarritoUI();
    }
}

// ACTUALIZAR UI DEL CARRITO
function actualizarCarritoUI() {
    const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
    const contadorCarritoEl = document.getElementById("contador-carrito");
    if (contadorCarritoEl) contadorCarritoEl.textContent = totalItems;

    const listaCarrito = document.getElementById("lista-carrito");
    if (!listaCarrito) return;
    listaCarrito.innerHTML = "";
    let totalPrecio = 0;

    if (carrito.length === 0) {
        listaCarrito.innerHTML = "<p style='text-align:center; color:#6b7280; padding:15px;'>Tu carrito está vacío.</p>";
    }

    carrito.forEach(item => {
        totalPrecio += item.precio * item.cantidad;
        const div = document.createElement("div");
        div.className = "item-carrito";
        div.innerHTML = `
            <div>
                <strong>${item.nombre}</strong><br>
                <small>$${formatoPrecio(item.precio)} c/u</small>
            </div>
            <div class="controles-cant">
                <button type="button" onclick="cambiarCantidad(${item.id}, -1)">-</button>
                <span style="margin:0 8px; font-weight:700;">${item.cantidad}</span>
                <button type="button" onclick="cambiarCantidad(${item.id}, 1)">+</button>
            </div>
        `;
        listaCarrito.appendChild(div);
    });

    const totalCarritoEl = document.getElementById("total-carrito");
    if (totalCarritoEl) totalCarritoEl.textContent = formatoPrecio(totalPrecio);
}

function cambiarCantidad(id, delta) {
    const index = carrito.findIndex(i => i.id === id);
    if (index === -1) return;

    carrito[index].cantidad += delta;
    if (carrito[index].cantidad <= 0) {
        carrito.splice(index, 1);
    }
    actualizarCarritoUI();
}

// ABRIR Y CERRAR MODAL CARRITO
const modalCarrito = document.getElementById("modal-carrito");
const btnAbrirCarrito = document.getElementById("btn-abrir-carrito");
const btnCerrarCarrito = document.getElementById("btn-cerrar-carrito");

if (btnAbrirCarrito && modalCarrito) {
    btnAbrirCarrito.addEventListener("click", () => {
        actualizarCarritoUI();
        modalCarrito.classList.remove("oculto");
    });
}

if (btnCerrarCarrito && modalCarrito) {
    btnCerrarCarrito.addEventListener("click", () => {
        modalCarrito.classList.add("oculto");
    });
}

// ENVIAR PEDIDO A WHATSAPP
const formPedido = document.getElementById("form-pedido");
if (formPedido) {
    formPedido.addEventListener("submit", (e) => {
        e.preventDefault();
        if (carrito.length === 0) {
            alert("Agrega al menos un producto al carrito antes de enviar el pedido.");
            return;
        }

        const nombre = document.getElementById("cliente-nombre")?.value.trim() || "";
        const direccion = document.getElementById("cliente-direccion")?.value.trim() || "";
        const pago = document.getElementById("cliente-pago")?.value || "";

        let detalleProductos = "";
        let total = 0;

        carrito.forEach((item, index) => {
            const subtotal = item.precio * item.cantidad;
            total += subtotal;
            detalleProductos +=
                `${index + 1}. *${item.nombre}* (${item.codigo})\n` +
                `   ↳ Cant: ${item.cantidad}  |  Unit: $${formatoPrecio(item.precio)}  |  *Sub: $${formatoPrecio(subtotal)}*\n\n`;
        });

        const mensaje =
            `📦 *NUEVO PEDIDO - DISTRIBUCIONES GEPS*\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `👤 *Cliente:* ${nombre}\n` +
            `📍 *Envío:* ${direccion}\n` +
            `💳 *Pago:* ${pago}\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `🛒 *DETALLE DE PRODUCTOS:*\n\n` +
            `${detalleProductos.trimEnd()}\n` +
            `━━━━━━━━━━━━━━━━━━━━\n` +
            `💰 *TOTAL ESTIMADO: $${formatoPrecio(total)}*`;

        const urlWhatsApp = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
        window.open(urlWhatsApp, "_blank");
    });
}

// INICIAR CATÁLOGO
resetearMascota();
cargarExplora();
setTimeout(() => {
    cargarDetallesDesdePDF();
}, 1200);