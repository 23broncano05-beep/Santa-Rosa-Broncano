// ===== 1. Módulos y configuración =====
const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const app = express();
const PUERTO = process.env.PUERTO || 3000;
const CLAVE_ADMIN = process.env.CLAVE_ADMIN;   // viene del archivo .env
const ARCHIVO_PEDIDOS = path.join(__dirname, 'datos', 'pedidos.json');

const PRODUCTOS = [
    { id: 1, nombre: 'Pan francés', precio: 0.30 },
    { id: 2, nombre: 'Pan de yema', precio: 0.50 },
    { id: 3, nombre: 'Chancay', precio: 0.60 },
    { id: 4, nombre: 'Torta de chocolate', precio: 45.00 },
];

// ===== 2. Middleware: se ejecutan en orden, antes de las rutas =====
app.use((req, res, next) => {
    const hora = new Date().toLocaleTimeString('es-PE');
    console.log(hora, req.method, req.url);
    next();
});
app.use(express.static(path.join(__dirname, 'publico')));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));
// ===== 3. Funciones de apoyo: datos y validación =====
async function leerPedidos() {
    try {
        return JSON.parse(await fs.readFile(ARCHIVO_PEDIDOS, 'utf8'));
    } catch {
        return [];   // la primera vez el archivo no existe
    }
}

async function guardarPedidos(pedidos) {
    await fs.mkdir(path.dirname(ARCHIVO_PEDIDOS), { recursive: true });
    await fs.writeFile(ARCHIVO_PEDIDOS, JSON.stringify(pedidos, null, 2));
}

function validarCliente(datos) {
    const errores = [];
    const nombre = String(datos.nombre || '').trim();
    const celular = String(datos.celular || '').replace(/\s/g, '');
    if (nombre.length < 2) errores.push('El nombre debe tener al menos 2 letras.');
    if (!/^9\d{8}$/.test(celular)) {
        errores.push('El celular debe tener 9 dígitos y empezar con 9.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(datos.fecha || ''))) {
        errores.push('La fecha no es válida.');
    }
    if (datos.consentimiento !== true && datos.consentimiento !== 'on') {
        errores.push('Falta la autorización para usar los datos.');
    }
    return errores;
}

// El precio SIEMPRE sale de PRODUCTOS, nunca de lo que envía el navegador
function revisarItems(items) {
    const errores = [];
    const lineas = [];
    if (!Array.isArray(items) || items.length === 0 || items.length > 20) {
        const error = 'El pedido está vacío o es demasiado grande.';
        return { errores: [error], lineas, total: 0 };
    }
    for (const item of items) {
        const producto = PRODUCTOS.find((p) => p.nombre === item.nombre);
        const cantidad = Number(item.cantidad);
        if (!producto) {
            errores.push('Hay un producto que no existe.');
        } else if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) {
            errores.push(`La cantidad de ${producto.nombre} debe ser de 1 a 100.`);
        } else {
            lineas.push({ nombre: producto.nombre, precio: producto.precio, cantidad });
        }
    }
    const suma = lineas.reduce((total, l) => total + l.precio * l.cantidad, 0);
    return { errores, lineas, total: Math.round(suma * 100) / 100 };
}

function crearPedido(datos, carrito) {
    return {
        id: crypto.randomUUID(),
        nombre: String(datos.nombre).trim(),
        celular: String(datos.celular).replace(/\s/g, ''),
        fecha: datos.fecha,
        items: carrito.lineas,
        total: carrito.total,
        estado: 'pendiente',
        recibido: new Date().toISOString(),
    };
}

// ===== 4. API pública: productos =====
app.get('/api/productos', (req, res) => {
    res.json(PRODUCTOS);
});

app.get('/api/productos/:id', (req, res) => {
    const producto = PRODUCTOS.find((p) => p.id === Number(req.params.id));
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado.' });
    res.json(producto);
});
// ===== 5. API de pedidos: registrar un carrito =====
async function registrar(datos, items) {
    const carrito = revisarItems(items);
    const errores = [...validarCliente(datos), ...carrito.errores];
    if (errores.length > 0) return { errores };
    const pedido = crearPedido(datos, carrito);
    const pedidos = await leerPedidos();
    pedidos.push(pedido);
    await guardarPedidos(pedidos);
    return { pedido };
}

app.post('/api/pedidos', async (req, res) => {
    const { errores, pedido } = await registrar(req.body, req.body.items);
    if (errores) return res.status(400).json({ errores });
    const { id, total } = pedido;
    res.status(201).json({ id, total, mensaje: 'Pedido recibido.' });
});

// ===== 6. El formulario de pedidos.html usa la misma lógica =====
app.post('/pedidos', async (req, res) => {
    const items = [{ nombre: req.body.producto, cantidad: req.body.cantidad }];
    const { errores } = await registrar(req.body, items);
    if (errores) return res.status(400).send('Revisa tu pedido: ' + errores.join(' '));
    res.status(201).send('Pedido recibido. Te confirmaremos por WhatsApp.');
});

// ===== 7. Control de acceso: solo doña Rosa lee los pedidos =====
function soloAdmin(req, res, next) {
    const enviada = req.get('Authorization') || '';
    if (!CLAVE_ADMIN || enviada !== `Bearer ${CLAVE_ADMIN}`) {
        return res.status(401).json({ error: 'No autorizado.' });
    }
    next();
}

app.get('/api/pedidos', soloAdmin, async (req, res) => {
    res.json(await leerPedidos());
});

// ===== 8. Rutas inexistentes y errores =====
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada.' });
});

app.use((err, req, res, next) => {
    const codigo = err.status || 500;
    if (codigo === 500) console.error(err);
    const mensajes = {
        400: 'El JSON no es válido.',
        413: 'Los datos son demasiado grandes.',
    };
    res.status(codigo).json({ error: mensajes[codigo] || 'Error en el servidor.' });
});

// ===== 9. Iniciar (siempre al final) =====
app.listen(PUERTO, () => {
    console.log(`Panadería Santa Rosa en http://localhost:${PUERTO}`);
});