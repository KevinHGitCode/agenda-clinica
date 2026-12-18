# Recordatorios con n8n

Cada 15 minutos n8n pide las citas de las próximas 24 horas, envía el correo y reporta el resultado.

## Configurar

1. Genera el token (usa el correo de un administrador). Se muestra una sola vez y reemplaza al anterior:

   ```
   php artisan reminders:token correo@del-admin
   ```

2. En n8n, importa `recordatorios.json`.
3. Crea una credencial **Header Auth**: nombre `Authorization`, valor `Bearer <token>`. Asígnala a los tres nodos HTTP.
4. Crea una credencial **SMTP** para "Enviar correo" y cambia el remitente `citas@example.com`.
5. Cambia `http://localhost:8000` por la URL de la aplicación (si n8n corre en Docker: `http://host.docker.internal:8000`).

## API

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/api/reminders` | Avisos pendientes: `id`, `to`, `subject`, `message` |
| PATCH | `/api/reminders/{id}` | `status`: `sent` o `failed`; `error` opcional |

Los avisos fallidos quedan registrados y no se reintentan.

**Datos de prueba:** los correos de los pacientes son ficticios. Usa un SMTP de pruebas (por ejemplo Mailpit) para no enviar nada real.
