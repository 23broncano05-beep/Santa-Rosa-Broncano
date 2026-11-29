// ===== Semana 8: enviar el carrito al servidor con fetch =====
const formCliente = document.getElementById('form-cliente');
const resultado = document.getElementById('resultado');
const botonEnviar = formCliente.querySelector('button[type="submit"]');

function mostrar(mensajes, esError) {
  resultado.replaceChildren();
  resultado.classList.toggle('con-error', esError);
  for (const texto of mensajes) {
    const p = document.createElement('p');
    p.textContent = texto; // nunca innerHTML con datos
    resultado.append(p);
  }
}

function armarDatos() {
  return {
    nombre: formCliente.nombre.value,
    celular: formCliente.celular.value,
    fecha: formCliente.fecha.value,
    consentimiento: formCliente.consentimiento.checked,
    // solo nombre y cantidad: el precio lo pone el servidor
    items: pedido.map((item) => ({ nombre: item.nombre, cantidad: item.cantidad })),
  };
}

formCliente.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (pedido.length === 0) {
    mostrar(['Tu pedido está vacío. Añade productos del catálogo.'], true);
    return;
  }
  botonEnviar.disabled = true;
  mostrar(['Enviando tu pedido…'], false);
  try {
    const respuesta = await fetch('/api/pedidos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(armarDatos()),
    });
    const cuerpo = await respuesta.json();
    if (!respuesta.ok) {
      mostrar(cuerpo.errores || [cuerpo.error], true);
      return;
    }
    mostrar([`Pedido recibido. Total: ${soles(cuerpo.total)}.`,
      'Te escribiremos por WhatsApp para confirmar.'], false);
    pedido.length = 0; // vaciar el carrito
    render();
    formCliente.reset();
  } catch {
    mostrar(['No hay conexión con la panadería. Inténtalo de nuevo.'], true);
  } finally {
    botonEnviar.disabled = false;
  }
});
