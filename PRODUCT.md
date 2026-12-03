# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

delegated por el usuario en el brief: React Native con Expo (Android + web responsive) en `apps/app`, API Node/Hono separada en `apps/api`, ingreso con las credenciales del portal Betel (sin proveedor externo de identidad), Supabase (Postgres) en producción y PGlite embebido en local.

## Users

Apoderados chilenos (madres, padres, tutores) de alumnos de colegios que usan la plataforma Betel Colegios. Revisan desde el celular, en momentos cortos, las notas, atrasos, anotaciones y comunicaciones de uno o más hijos. Varios tienen más de un alumno y hoy deben cerrar sesión y volver a entrar para cambiar de hijo.

## Product Purpose

Betel+ es una cáscara más rápida y clara sobre el portal Betel Colegios. Lee los mismos datos del portal (el apoderado entrega el RUN y la clave del alumno) y los presenta mejor: promedios del semestre y del año siempre a la vista, cambio instantáneo entre alumnos y avisos cuando aparece una nota, anotación, atraso, comunicación o evento nuevo. Éxito: el apoderado se entera de las novedades sin tener que entrar a buscarlas.

## Positioning

No reemplaza al portal ni guarda información propia del colegio: la refleja. Lo que el portal no puede ofrecer es memoria (qué cambió desde la última vez), varios alumnos a la vez y notificaciones.

## Operating Context

- Fuente de datos: `https://www.<colegio>.betelcolegios.cl` (Laravel, páginas HTML + endpoints AJAX internos). Ver `docs/BETEL_PORTAL.md`.
- Escala chilena de notas 1,0 a 7,0; se aprueba con 4,0. "Nota azul" es aprobada, "nota roja" reprobada.
- Año escolar en dos semestres (marzo a junio, julio a diciembre).
- Vocabulario del portal que se conserva: Calificaciones, Hoja de vida (anotaciones positivas, negativas y observaciones), Atrasos, Comunicaciones, Entrevistas, Calendario de eventos, Horario.
- Uso principal en Android; web responsive para PC y tablet.

## Capabilities and Constraints

- Perfiles de alumno guardados (colegio + RUN + clave), cambio rápido entre ellos.
- Sincronización periódica en el servidor y detección de novedades.
- Notificaciones nativas en Android y navegador.
- Ingreso con colegio, usuario y clave del portal Betel; sin registro propio.
- Roles de usuario (admin, user, viewer) guardados en la base, administrables desde la app.
- Fechas DD-MM-YYYY, horas en 24 h, miles con punto, montos en pesos chilenos.
- Sin Supabase configurado la app funciona con base PGlite local y un colegio de demostración.
- No se envían mensajes ni se modifica nada en el portal en esta versión: solo lectura.

## Brand Commitments

Nombre elegido por el usuario: **Betel+**. Es un proyecto independiente, no oficial de Betel Digital; no usa su logo ni su mascota.

## Evidence on Hand

Estructura real del portal del Colegio San Agustín documentada en `docs/BETEL_PORTAL.md`. No hay testimonios, cifras de uso ni clientes: no inventarlos.

## Product Principles

1. Lo nuevo primero: cada pantalla responde "¿qué cambió?" antes que "¿qué hay?".
2. El promedio siempre a un vistazo, el detalle a un toque.
3. Fiel al portal: mismos datos y mismos nombres, sin interpretar de más.
4. Rápido con mala señal: lo último sincronizado se muestra al instante.
5. Las credenciales del alumno son delicadas: cifradas, nunca devueltas al cliente.
