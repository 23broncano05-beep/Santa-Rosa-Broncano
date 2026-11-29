# Panadería Santa Rosa

Proyecto del curso Programación Web (UPN, 2026-2).
Autor: Juan Raul Broncano Lahua

## Cómo ejecutarlo
1. npm install
2. Copia .env.example como .env y escribe una clave larga.
3. npm run dev y abre http://localhost:3000

## Rutas de la API
| Método | Ruta                 | Acceso              |
|--------|----------------------|---------------------|
| GET    | /api/productos       | Pública             |
| GET    | /api/productos/:id   | Pública             |
| POST   | /api/pedidos         | Pública (validada)  |
| GET    | /api/pedidos         | Solo con la clave   |

## Decisiones de accesibilidad y ética
- Los estados y errores del envío y del panel se anuncian mediante role="status" y se escriben con textContent para evitar la ejecución de HTML o scripts maliciosos en entradas del usuario.
- Los datos personales de los clientes se solicitan con consentimiento explícito, se protegen en GET /api/pedidos mediante CLAVE_ADMIN en .env, y se excluyen datos/ y .env de la entrega.
