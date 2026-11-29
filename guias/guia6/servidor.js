// ===== 1. Módulos y configuración =====
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const PUERTO = 3000;
const CARPETA_PUBLICA = path.join(__dirname, 'publico');
const ARCHIVO_PEDIDOS = path.join(__dirname, 'datos', 'pedidos.json');

const TIPOS = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
};

// ===== 2. Responder con una página HTML sencilla =====
function escapar(texto) {
    return String(texto)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function responder(res, codigo, titulo, mensaje) {
    res.writeHead(codigo, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>${titulo}</title>
<link rel="stylesheet" href="/css/estilos.css"></head>
<body><main><h1>${titulo}</h1><p>${mensaje}</p>
<p><  href="/">Volver al inicio</a></p></main></body>
</html>`);
}
// ===== 3. Servir archivos estáticos de /publico =====
async function servirArchivo(res, rutaUrl) {
    try {
        const relativa = rutaUrl === '/' ? 'index.html' : decodeURIComponent(rutaUrl);
        const rutaArchivo = path.join(CARPETA_PUBLICA, relativa);
        if (!rutaArchivo.startsWith(CARPETA_PUBLICA + path.sep)) {
            return responder(res, 403, 'Acceso no permitido', 'Esa ruta no es pública.');
        }
        const contenido = await fs.readFile(rutaArchivo);
        const tipo = TIPOS[path.extname(rutaArchivo)] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': tipo });
        res.end(contenido);
    } catch {
        responder(res, 404, 'Página no encontrada', 'Revisa la dirección.');
    }
}
// ===== 4. Leer los datos de un formulario (POST) =====
function leerFormulario(req) {
    return new Promise((resolve, reject) => {
        let cuerpo = '';
        req.on('data', (trozo) => {
            cuerpo += trozo;
            if (cuerpo.length > 10000) req.destroy();   // límite: 10 KB
        });
        req.on('end', () => resolve(new URLSearchParams(cuerpo)));
        req.on('error', reject);
    });
}

// ===== 5. Guardar el pedido en datos/pedidos.json =====
async function guardarPedido(pedido) {
    let pedidos = [];
    try {
        pedidos = JSON.parse(await fs.readFile(ARCHIVO_PEDIDOS, 'utf8'));
    } catch {
        // La primera vez el archivo todavía no existe.
    }
    pedidos.push(pedido);
    await fs.mkdir(path.dirname(ARCHIVO_PEDIDOS), { recursive: true });
    await fs.writeFile(ARCHIVO_PEDIDOS, JSON.stringify(pedidos, null, 2));
}
// ===== 6. El servidor: una función para cada petición =====
const servidor = http.createServer(async (req, res) => {
    console.log(new Date().toLocaleTimeString('es-PE'), req.method, req.url);
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'POST' && url.pathname === '/pedidos') {
        const datos = await leerFormulario(req);
        const pedido = {
            nombre: (datos.get('nombre') || '').trim(),
            celular: (datos.get('celular') || '').replace(/\s/g, ''),
            producto: datos.get('producto') || '',
            cantidad: Number(datos.get('cantidad')),
            fecha: datos.get('fecha') || '',
            notas: datos.get('notas') || '',
            consentimiento: datos.get('consentimiento') === 'on',
            recibido: new Date().toISOString(),
        };
        await guardarPedido(pedido);
        return responder(res, 201, 'Pedido recibido',
            `Gracias, ${escapar(pedido.nombre)}. Te confirmaremos por WhatsApp.`);
    }

    if (req.method === 'GET') {
        return servirArchivo(res, url.pathname);
    }

    responder(res, 405, 'Método no permitido', 'Solo aceptamos GET y POST.');
});

servidor.listen(PUERTO, () => {
    console.log(`Panadería Santa Rosa en http://localhost:${PUERTO}`);
});
