<p align="center">
  <img src="public/images/consultorio.webp" alt="La recepcionista de Amis en su escritorio" width="520">
</p>

<h1 align="center">Amis, tu recepcionista</h1>

<p align="center">
  Agenda, pacientes y consulta en un solo lugar, para consultorios y clínicas pequeñas.<br>
  <b>Laravel 13 · React 19 · TypeScript · Inertia · Tailwind · MySQL</b>
</p>

<p align="center">
  <img src="docs/img/recorrido.gif" alt="Recorrido por la aplicación" width="640">
</p>

## Hola

Soy Kevin y construí Amis para resolver algo muy concreto: en un consultorio pequeño la agenda suele vivir en un cuaderno o en un chat, y ahí las citas se cruzan, los datos se pierden y el médico atiende sin la historia a la mano.

Amis reúne ese día de trabajo para tres personas distintas: **recepción** agenda y confirma llegadas, el **médico** atiende su fila y escribe sus notas, y el **administrador** gestiona el equipo y saca los reportes.

Este repositorio es mi carta de presentación: diseño, base de datos, interfaz, API, pruebas y despliegue de un producto completo. **Todos los datos que ves son ficticios.**

## Recepción

**La agenda del día**, por médico y sede, sin cruces de horario y con las horas libres a la vista.

<img src="docs/img/agenda.webp" alt="Agenda del día con tres profesionales" width="100%">

**La cita a un clic:** datos del paciente para copiar, historial y cambio de estado.

<img src="docs/img/cita.webp" alt="Ventana con los datos de una cita" width="100%">

## Consulta

**La fila del médico**, con quién ya está en sala.

<img src="docs/img/fila.webp" alt="Fila de pacientes del médico" width="100%">

**La historia antes de atender:** sus notas anteriores al lado de los datos del paciente.

<img src="docs/img/atencion.webp" alt="Vista de atención con notas anteriores" width="100%">

**Notas con formato** (títulos, negrita y listas). El borrador se guarda solo y la app avisa antes de salir.

<img src="docs/img/nota.webp" alt="Editor de la nota de consulta" width="100%">

## Administración

**Reportes** de citas, inasistencias, ocupación e ingresos estimados, con descarga en PDF y CSV.

<img src="docs/img/reportes.webp" alt="Reportes de citas" width="100%">

## En el celular y en la portada

<p>
  <img src="docs/img/movil.webp" alt="La agenda en un celular" width="30%">
  <img src="docs/img/portada.webp" alt="Portada de Amis" width="68%">
</p>

## Lo que hay por dentro

- **Roles y permisos** para administrador, recepción y médico.
- **Modo demo:** entrada de un clic, cuentas protegidas y restablecimiento de datos con un comando.
- **Recordatorios por correo** mediante una API con Sanctum pensada para [n8n](docs/n8n/README.md).
- **Modo claro y oscuro.**
- **Calidad:** pruebas con Pest, análisis estático con PHPStan y formato con Pint.

## Probarlo en tu equipo

Necesitas PHP 8.4, Composer, Node y MySQL.

```bash
composer install
npm install
cp .env.example .env   # completa la base de datos y pon APP_DEMO=true
php artisan key:generate
php artisan migrate --seed
npm run build
php artisan serve
```

Abre `http://localhost:8000` y entra con **Probar la demo**. Las pruebas corren con `php artisan test`.

Para publicarlo en un servidor, sigue [DEPLOY.md](DEPLOY.md).

## Licencia

Código bajo [PolyForm Noncommercial 1.0.0](LICENSE): puedes leerlo, probarlo y aprender de él, pero **no usarlo con fines comerciales** sin mi permiso. Los logos, ilustraciones y retratos no están cubiertos por esa licencia; no los reutilices.

## ¿Lo quieres para tu consultorio?

El sistema está a la venta y lo puedo adaptar a tu forma de trabajar. Escríbeme desde mi perfil de GitHub: [@KevinHGitCode](https://github.com/KevinHGitCode).
