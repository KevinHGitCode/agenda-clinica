# Publicar la demo en Hostinger

Requiere **PHP 8.4** (hPanel → Configuración de PHP), MySQL y acceso SSH.

## Antes de subir (en tu equipo)

`public/build` no va en Git. Genéralo y súbelo al servidor:

    npm run build

## En el servidor

1. Clona el repositorio fuera de `public_html` y deja `public_html` apuntando a su carpeta `public`
   (enlace simbólico, o la raíz del sitio si tu plan permite cambiarla).
2. Sube `public/build` a esa carpeta `public`.
3. Crea la base de datos MySQL en hPanel.
4. Ejecuta:

        composer install --no-dev --optimize-autoloader
        cp .env.production.example .env
        # edita .env: APP_URL y los datos de la base
        php artisan key:generate
        php artisan demo:reset
        php artisan optimize

5. Activa SSL y la redirección a HTTPS en hPanel.
6. Crea un cron diario (08:00 UTC = 3:00 a. m. en Colombia), con la ruta real del proyecto:

        cd /home/USUARIO/agenda-clinica && php artisan demo:reset

`demo:reset` **borra toda la base** y la vuelve a sembrar; solo funciona con `APP_DEMO=true`.
En una instalación para un cliente usa `APP_DEMO=false`, `php artisan migrate --force` y no crees ese cron.

## Actualizar

    git pull
    composer install --no-dev --optimize-autoloader
    php artisan migrate --force
    php artisan optimize

y vuelve a subir `public/build`.
