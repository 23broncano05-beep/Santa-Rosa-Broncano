// ===== Semana 8: panel de doña Rosa =====
const formClave = document.getElementById('form-clave');
const estadoAdmin = document.getElementById('estado-admin');
const tabla = document.getElementById('tabla');
const filas = document.getElementById('filas');

function celda(texto) {
  const td = document.createElement('td');
  td.textContent = texto; // el nombre del cliente nunca se ejecuta
  return td;
}

function dibujar(pedidos) {
  filas.replaceChildren();
  for (const p of pedidos.toReversed()) {
    const productos = p.items.map((i) => `${i.cantidad} × ${i.nombre}`).join(', ');
    const tr = document.createElement('tr');
    tr.append(celda(p.fecha), celda(p.nombre), celda(p.celular),
      celda(productos), celda('S/ ' + p.total.toFixed(2)));
    filas.append(tr);
  }
  tabla.hidden = pedidos.length === 0;
  estadoAdmin.textContent = `Hay ${pedidos.length} pedido(s).`;
}

formClave.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const clave = document.getElementById('clave').value;
  try {
    const respuesta = await fetch('/api/pedidos', {
      headers: { Authorization: `Bearer ${clave}` },
    });
    if (!respuesta.ok) {
      tabla.hidden = true;
      estadoAdmin.textContent = 'Clave incorrecta. No se muestran datos.';
      return;
    }
    dibujar(await respuesta.json());
  } catch {
    estadoAdmin.textContent = 'No se pudo conectar con el servidor.';
  }
});
