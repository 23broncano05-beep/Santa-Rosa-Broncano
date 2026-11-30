// ===== 3. Estado del pedido y utilidades =====
const pedido = []; // cada ítem: { nombre, precio, cantidad }
 
const lista = document.getElementById('lista-pedido');
const totalTexto = document.getElementById('total');
const mensajeVacio = document.getElementById('pedido-vacio');
const aviso = document.getElementById('aviso');
const tituloPedido = document.getElementById('titulo-pedido');
const btnVaciar = document.getElementById('btn-vaciar');
const btnContinuar = document.getElementById('btn-continuar');
const sugerenciaMantequilla = document.getElementById('sugerencia-mantequilla');
const btnSugerencia = document.getElementById('btn-sugerencia');
 
function soles(monto) {
  return 'S/ ' + monto.toFixed(2);
}
 
function calcularTotal() {
  return pedido.reduce((suma, item) => suma + item.precio * item.cantidad, 0);
}
 
function anunciar(mensaje) {
  aviso.textContent = mensaje;
}

// ===== 4. Dibujar la lista con el DOM =====
function render() {
  lista.replaceChildren(); // borra los <li> anteriores
 
  for (const item of pedido) {
    const li = document.createElement('li');
 
    const texto = document.createElement('span');
    const subtotal = soles(item.precio * item.cantidad);
    texto.textContent = `${item.cantidad} × ${item.nombre} · ${subtotal}`;

    const controles = document.createElement('div');
    controles.className = 'controles-item';

    const restarBtn = document.createElement('button');
    restarBtn.type = 'button';
    restarBtn.className = 'btn-restar';
    restarBtn.dataset.nombre = item.nombre;
    restarBtn.textContent = '−';
    restarBtn.setAttribute('aria-label', `Restar un ${item.nombre}`);

    const sumarBtn = document.createElement('button');
    sumarBtn.type = 'button';
    sumarBtn.className = 'btn-sumar';
    sumarBtn.dataset.nombre = item.nombre;
    sumarBtn.textContent = '+';
    sumarBtn.setAttribute('aria-label', `Sumar un ${item.nombre}`);
 
    const quitarBtn = document.createElement('button');
    quitarBtn.type = 'button';
    quitarBtn.className = 'btn-quitar';
    quitarBtn.dataset.nombre = item.nombre;
    quitarBtn.textContent = 'Quitar';
    quitarBtn.setAttribute('aria-label', `Quitar ${item.nombre}`);
 
    controles.append(restarBtn, sumarBtn, quitarBtn);
    li.append(texto, controles);
    lista.append(li);
  }
 
  totalTexto.textContent = soles(calcularTotal());
  mensajeVacio.hidden = pedido.length > 0;
  btnVaciar.hidden = pedido.length === 0;
  if (btnContinuar) {
    btnContinuar.hidden = pedido.length === 0;
  }

  const hayPan = pedido.some((item) => item.nombre.toLowerCase().includes('pan'));
  sugerenciaMantequilla.hidden = !hayPan;
}

// ===== 5. Añadir y quitar =====
function agregar(nombre, precio) {
  const existente = pedido.find((item) => item.nombre === nombre);
  if (existente) {
    existente.cantidad++;
  } else {
    pedido.push({ nombre, precio, cantidad: 1 });
  }
  render();
  anunciar(`Se añadió ${nombre}. Total: ${soles(calcularTotal())}.`);
}

function cambiarCantidad(nombre, delta) {
  const posicion = pedido.findIndex((item) => item.nombre === nombre);
  if (posicion === -1) return;
  pedido[posicion].cantidad += delta;
  if (pedido[posicion].cantidad <= 0) {
    quitar(nombre);
    return;
  }
  render();
  const accion = delta > 0 ? 'Se sumó' : 'Se restó';
  anunciar(`${accion} una unidad de ${nombre}. Total: ${soles(calcularTotal())}.`);
}
 
function quitar(nombre) {
  const posicion = pedido.findIndex((item) => item.nombre === nombre);
  if (posicion === -1) return;
  pedido.splice(posicion, 1);
  render();
  anunciar(`Se quitó ${nombre}. Total: ${soles(calcularTotal())}.`);
  tituloPedido.focus(); // el foco no se pierde
}

function vaciar() {
  if (pedido.length === 0) return;
  if (!confirm('¿Estás seguro de que deseas vaciar todo tu pedido?')) return;
  pedido.length = 0;
  render();
  anunciar('Se vació todo el pedido. Total: S/ 0.00.');
  tituloPedido.focus();
}
 
// Delegación: un solo oyente para todos los botones "Añadir"
document.querySelector('.catalogo').addEventListener('click', (evento) => {
  const boton = evento.target.closest('.btn-anadir');
  if (!boton) return;
  const producto = boton.closest('.producto');
  agregar(producto.dataset.nombre, Number(producto.dataset.precio));
});
 
// Delegación: un solo oyente para todos los botones "Quitar", "+" y "−"
lista.addEventListener('click', (evento) => {
  const botonSumar = evento.target.closest('.btn-sumar');
  if (botonSumar) {
    cambiarCantidad(botonSumar.dataset.nombre, 1);
    return;
  }

  const botonRestar = evento.target.closest('.btn-restar');
  if (botonRestar) {
    cambiarCantidad(botonRestar.dataset.nombre, -1);
    return;
  }

  const botonQuitar = evento.target.closest('.btn-quitar');
  if (!botonQuitar) return;
  quitar(botonQuitar.dataset.nombre);
});

btnVaciar.addEventListener('click', vaciar);

btnSugerencia.addEventListener('click', () => {
  agregar('Mantequilla', 2.50);
});
 
render();