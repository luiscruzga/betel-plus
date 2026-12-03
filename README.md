# Betel+

La libreta de notas del portal **Betel Colegios**, sin esperar la reunión de apoderados.

Betel+ es una app para apoderados, más rápida y clara que el portal escolar
`https://www.<colegio>.betelcolegios.cl`. **Se entra con el mismo usuario y clave del portal**, sin crear otra
cuenta. Funciona en **Android** (APK) y en la **web**.

> Betel+ es un proyecto independiente, sin relación con Betel Colegios ni con los establecimientos.

## Qué tiene

- **Varios alumnos por cuenta**, de cualquier colegio Betel, con cambio instantáneo desde la cabecera.
- **Promedio del semestre y del año siempre a la vista.**
- **Calificaciones** en libreta (por periodo y anual) y en listado con filtros, con el detalle de cada nota.
- **Hoja de vida, atrasos y comunicaciones** con sus adjuntos.
- **Calendario** de pruebas y eventos con su detalle completo. Cada evento se vincula con las comunicaciones que lo
  anuncian. También muestra el horario semanal.
- **Notificaciones** de notas, anotaciones, atrasos, comunicaciones y eventos nuevos, con horas de silencio.
- **Recordatorios de pruebas**, configurables: 5, 3, 2 y 1 días antes y el mismo día, a la hora que elijas.
- **Gráficos**: evolución del año, ramos que suben y bajan, reparto de notas y atrasos por día.
- **Tema claro "Cuaderno" (por defecto) y oscuro "Pizarrón".**
- **Actualización automática** del APK desde los *releases* de este repositorio.

La app solo habla con la API de Betel+ por HTTP. La API vive en un repositorio privado aparte; su contrato está en
[`docs/API.md`](docs/API.md).

## Instalar en Android

1. Abre la página de [*Releases*](https://github.com/luiscruzga/betel-plus/releases/latest) desde el teléfono y
   descarga `betel-plus-vX.Y.Z.apk`.
2. Ábrelo. La primera vez Android pide permitir "instalar aplicaciones desconocidas" para tu navegador.
3. Entra con tu colegio, el usuario del portal (RUN del alumno sin puntos, guion ni dígito verificador) y su clave.

**Actualizaciones.** Al abrir la app y al volver a ella, se revisa el último *release*, como máximo una vez por hora.
Si hay una versión nueva, se descarga en segundo plano y se ofrece **Instalar ahora**. Android siempre pide una
confirmación final. Se puede desactivar en **Ajustes → Versión**, donde también está "Buscar ahora".

## Desarrollo

Requisitos: Node 22 y, para Android, Android Studio o un teléfono con Expo.

```bash
npm install
cp .env.example .env      # EXPO_PUBLIC_API_URL apunta a la API (local: http://localhost:8787)
npm run web               # http://localhost:8081
npm run android           # emulador o dispositivo
```

Para probar sin datos reales, elige el **Colegio de demostración**: la clave es igual al usuario.

| Comando | Qué hace |
| --- | --- |
| `npm run web` / `npm run android` | App en desarrollo |
| `npm run typecheck` | Tipos |
| `npm run build:web` | Exporta la web a `dist/` |
| `npm run icons` | Regenera iconos, *splash* y favicons desde `assets/brand/` |

Variables (todas públicas: quedan dentro del APK y del bundle web, **nunca pongas secretos**):

| Variable | Para qué |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | URL de la API |
| `EXPO_PUBLIC_GITHUB_REPO` | `dueño/repo` cuyos releases publican el APK (por defecto `luiscruzga/betel-plus`) |

Estructura: rutas en `src/app/`. El resto está en `src/ui` (componentes), `src/features`, `src/data` (hooks de
TanStack Query), `src/services` (notificaciones, actualizaciones, ubicación), `src/charts`, `src/theme`, `src/auth`
y `src/lib`. Las reglas visuales están en [`STYLES.md`](STYLES.md) y el contexto de producto en
[`PRODUCT.md`](PRODUCT.md).

## Web en Vercel

[`vercel.json`](vercel.json) exporta la web (`npm run build:web`) y la sirve como SPA. En el proyecto de Vercel define
`EXPO_PUBLIC_API_URL` con la URL de la API, y agrega la URL de la web a `CORS_ORIGINS` en la API. Debe servirse por
HTTPS para que funcionen las notificaciones y la ubicación.

## Publicar una versión del APK

El workflow [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml) compila el APK con
`eas build --local`, que no consume builds de EAS, y lo publica como *release*. De ahí lo toma la actualización
automática, por eso este repositorio es público.

Secrets necesarios (*Settings → Secrets and variables → Actions*):

| Secret | Contenido |
| --- | --- |
| `EXPO_TOKEN` | Token de acceso de expo.dev (*Account settings → Access tokens*) |
| `APP_DOTENV` | Contenido del `.env` de producción: `EXPO_PUBLIC_API_URL=https://…` y `EXPO_PUBLIC_GITHUB_REPO=luiscruzga/betel-plus` |
| `GOOGLE_SERVICES_JSON` | Opcional: `google-services.json` de Firebase para push remoto. Sin él, la app avisa con el sondeo en segundo plano. |

El proyecto de EAS ya está enlazado en `app.json` (`extra.eas.projectId`).

```bash
# 1. Sube "version" en app.json y package.json (deben coincidir)
git commit -am "Versión 1.1.0"
git tag v1.1.0            # v + la versión de app.json
git push && git push --tags
```

El workflow verifica que el tag coincida con la versión, compila, arma las notas con los commits desde el tag anterior
y adjunta `betel-plus-vX.Y.Z.apk` al *release*. También se puede lanzar a mano (*Run workflow*) para obtener el APK
como artefacto sin publicarlo.

## Marca y créditos

- Isotipo: el **+** en tinta azul encerrado con lápiz rojo. Vectores en `assets/brand/`.
- Tipografías [Fraunces](https://fonts.google.com/specimen/Fraunces) y
  [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) (SIL Open Font License).
- Avatares de [DiceBear](https://www.dicebear.com/licenses/); cada estilo conserva la licencia de su autor.
- Iconos [Lucide](https://lucide.dev) (ISC).

## Privacidad

- El dispositivo guarda solo el token de sesión (Keystore en Android); nunca la clave del portal.
- La clave del portal viaja una vez a la API, que la guarda cifrada para sincronizar.
- La ubicación se pide solo al usarla (marcar el colegio, calcular la distancia) y no se guarda el recorrido.
- Los datos son de menores de edad: no se usan datos reales en pruebas, capturas ni documentación.
