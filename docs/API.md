# API de Betel+ (`apps/api`) · contrato v1

Base: `http://localhost:8787` en local. Todas las rutas bajo `/v1` devuelven JSON y, salvo las marcadas como públicas, exigen `Authorization: Bearer <token>` (token de sesión que entrega `POST /v1/auth/sign-in`).

## Convenciones

- Errores: `{ "error": { "code": "snake_case", "message": "Texto en español para mostrar" } }` con el status HTTP correspondiente (400 validación, 401 sin sesión, 403 sin permiso, 404, 409, 422, 429, 502 portal caído).
- Listas paginadas: query `page` (desde 1), `pageSize` (por defecto 20, máximo 100), `sort` (campo permitido por la ruta), `order` (`asc`/`desc`), más filtros propios. Respuesta: `{ "items": [...], "page": 1, "pageSize": 20, "total": 134, "totalPages": 7 }`.
- Fechas en ISO: `YYYY-MM-DD`, horas `HH:MM:SS`, instantes `YYYY-MM-DDTHH:MM:SS` (hora local de Chile cuando vienen del portal) o ISO con zona para marcas del sistema. El formato DD-MM-YYYY lo aplica la app.
- Las notas viajan como número (`6.1`) más `raw` (`"6,1"` o `"B"`).
- Todo recurso de un perfil verifica que el perfil pertenezca al usuario autenticado; si no, 404.
- camelCase en JSON.

## Tipos

```ts
type Role = 'admin' | 'user' | 'viewer';
type User = { id: string; schoolHost: string; username: string; firstName: string; lastName: string; avatarUrl: string | null; role: Role; createdAt: string; lastSeenAt: string };
type Settings = { theme: 'light'|'dark'|'system'; notifyGrades: boolean; notifyAnnotations: boolean; notifyTardies: boolean; notifyMessages: boolean; notifyEvents: boolean; quietFrom: string|null; quietTo: string|null; eventReminderDays: number[]; eventReminderTime: string };
type Profile = { id: string; alias: string; schoolHost: string; username: string; studentName: string; studentRun: string; courseName: string; schoolYear: number; color: string; avatar: string|null; sortOrder: number; schoolLat: number|null; schoolLng: number|null; lastSyncAt: string|null; lastSyncStatus: 'never'|'ok'|'error'|'running'; lastSyncError: string|null; createdAt: string };
type Period = { id: string; betelId: string; year: number; name: string; startsOn: string|null; endsOn: string|null; sortOrder: number; isCurrent: boolean };
type Grade = { id: string; year: number; periodBetelId: string; periodName: string; subjectName: string; position: number; value: number|null; raw: string; description: string; gradedOn: string|null; firstSeenAt: string; isNew: boolean };
type SubjectRow = { subjectName: string; parentName: string|null; countsInAverage: boolean; isComposite: boolean; sortOrder: number; average: number|null; averageRaw: string; grades: Grade[] };
type Annotation = { id: string; year: number; subjectName: string; kind: 'positive'|'negative'|'neutral'; title: string; description: string; notedOn: string|null; firstSeenAt: string };
type Tardy = { id: string; year: number; occurredOn: string; arrivedAt: string|null; note: string; firstSeenAt: string };
type Message = { id: string; year: number; subjectName: string; title: string; sentAt: string|null; senderName: string|null; senderRole: string|null; readAt: string|null; hasDetail: boolean };
type MessageDetail = Message & { bodyHtml: string; attachments: { name: string; url: string }[] };
type CalendarEvent = { id: string; kind: 'event'|'class'; title: string; description: string; startsAt: string; endsAt: string|null; color: string|null };
type Notification = { id: string; profileId: string|null; profileAlias: string|null; kind: 'grade'|'annotation'|'tardy'|'message'|'event'|'system'; title: string; body: string; payload: Record<string, unknown>; createdAt: string; readAt: string|null };
```

`isNew` en una nota: `firstSeenAt` dentro de los últimos 7 días y posterior a la primera sincronización del perfil.

## Públicas

- `GET /health` → `{ ok: true, version, db: 'pglite'|'postgres', time }`.
- `GET /v1/config` → `{ webPushPublicKey: string|null, schools: [{ host: 'sanagustin', name: 'Colegio San Agustín' }, { host: 'demo', name: 'Colegio de demostración' }] }`.

## Autenticación (credenciales del portal Betel)

No hay registro ni contraseñas propias: se entra con el colegio, el usuario y la clave del portal Betel. La identidad de una cuenta de Betel+ es el par `(schoolHost, username)`.

- `POST /v1/auth/sign-in` (pública) `{ schoolHost, username, password }` → `{ token, user }`.
  - La API inicia sesión en el portal (o en el proveedor `demo`) con esos datos. Si el portal los rechaza: 422 `betel_login_failed` con el mensaje para mostrar.
  - Primera vez: crea el `app_users` (rol `admin` si es el primer usuario del sistema o si `schoolHost:username` está en `ADMIN_USERS`; si no `user`), sus ajustes y su primer perfil de alumno con esas credenciales, y lanza la primera sincronización igual que `POST /v1/profiles` (espera hasta 25 s).
  - Siguientes veces: actualiza la clave cifrada del perfil de ingreso (por si cambió en el portal) y limpia su error de sincronización.
  - Si el portal no responde (`betel_unavailable`) y la cuenta ya existe, se acepta el ingreso cuando la clave coincide con la guardada; si no coincide o la cuenta no existe, 502 `betel_unavailable`.
  - Límite: 10 intentos por IP y usuario cada 10 minutos (429 `rate_limited`).
- `POST /v1/auth/sign-out` → 204. Invalida todos los tokens emitidos hasta ese momento para el usuario.

Token: JWT HS256 firmado con `SESSION_SECRET`, 30 días de vida.

## Usuario

- `GET /v1/me` → `{ user: User, settings: Settings, profilesCount: number, unreadNotifications: number }`.
- `PATCH /v1/me` `{ firstName?, lastName?, avatarUrl? }` → `User`. `avatarUrl`: URL https, data URI PNG/JPEG/WebP (máx. 200 KB) o `null`.
- `PATCH /v1/me/settings` `Partial<Settings>` → `Settings`. `eventReminderDays`: subconjunto de `[0, 1, 2, 3, 5, 7]` (0 = el mismo día; por defecto `[5, 3, 2, 1, 0]`). `eventReminderTime`: `HH:MM` (por defecto `07:30:00`).

Recordatorios: cada 5 minutos (y en `POST /v1/internal/sync-all`) la API revisa los eventos del calendario de cada alumno. Si faltan exactamente N días para uno, N está en `eventReminderDays`, ya pasó `eventReminderTime` en hora de Chile y `notifyEvents` está activo, crea una notificación `kind: 'event'` con `payload: { type: 'event', reminder: true, daysBefore, eventId, startsAt, profileId }` y envía push (respeta las horas de silencio). Cada evento y anticipación se avisa una sola vez.
- `DELETE /v1/me` → 204. Borra la cuenta con sus perfiles, datos y notificaciones. 409 `last_admin` si es el único administrador y existen otros usuarios.

## Perfiles de alumno

- `GET /v1/profiles` → `{ items: Profile[] }` (máximo 12 por usuario, sin paginar).
- `POST /v1/profiles` `{ alias?, schoolHost, username, password, color?, avatar? }` → `Profile`. Valida las credenciales contra el portal antes de guardar (422 `betel_login_failed` con el motivo). Lanza la primera sincronización sin crear notificaciones. `schoolHost` solo acepta `[a-z0-9-]{2,40}`.
- `PATCH /v1/profiles/:id` `{ alias?, color?, avatar?, sortOrder?, password?, schoolLat?, schoolLng? }` → `Profile`.
- `DELETE /v1/profiles/:id` → 204. El perfil de ingreso (el que coincide con `user.schoolHost` y `user.username`) no se puede quitar: 409 `login_profile`; para eso está `DELETE /v1/me`.
- `POST /v1/profiles/:id/sync` → `{ profile: Profile, created: { grades, annotations, tardies, messages, events } }`. Máximo una vez por minuto por perfil (429).
- `POST /v1/profiles/sync` → `{ profiles: Profile[], created: { grades, annotations, tardies, messages, events }, results: { profileId, status: 'ok' | 'error' | 'skipped', created }[] }`. Sincroniza a todos los alumnos del usuario, uno tras otro; `created` suma lo nuevo de todos. Se saltan (`skipped`) los que ya se sincronizaron en el último minuto o tienen una sincronización en curso. Máximo una vez por minuto por usuario (429).
- `PUT /v1/profiles/order` `{ ids: string[] }` → 204.

## Datos de un perfil (`/v1/profiles/:id/...`)

- `GET /summary?year=` →
  ```ts
  {
    profile: Profile; year: number; years: number[]; periods: Period[];
    averages: { currentPeriod: { periodName: string; value: number|null; raw: string } | null; annual: { value: number|null; raw: string } | null; byPeriod: { periodBetelId: string; periodName: string; value: number|null; raw: string }[] };
    subjects: { subjectName: string; parentName: string|null; countsInAverage: boolean; periodAverages: { periodBetelId: string; value: number|null; raw: string }[]; annual: number|null; annualRaw: string }[];
    counts: { grades: number; redGrades: number; annotationsPositive: number; annotationsNegative: number; annotationsNeutral: number; tardies: number; unreadMessages: number; upcomingEvents: number };
    recentGrades: Grade[];            // 8 más recientes por fecha
    recentAnnotations: Annotation[];  // 3
    recentMessages: Message[];        // 4
    upcomingEvents: CalendarEvent[];  // próximos 6 (kind 'event')
    todayClasses: CalendarEvent[];    // horario de hoy
    gradeTimeline: { month: string; average: number|null; count: number }[]; // 'YYYY-MM'
    gradeDistribution: { bucket: string; count: number }[]; // '1-1.9', '2-2.9', ... '7'
    tardiesByMonth: { month: string; count: number }[];
    tardiesByWeekday: { weekday: number; count: number }[]; // 1 lunes ... 5 viernes
  }
  ```
- `GET /periods?year=` → `{ items: Period[] }`.
- `GET /grades/matrix?year=&period=<betelId>` → `{ period: Period; general: { value, raw }; subjects: SubjectRow[] }`.
- `GET /grades` paginada. Filtros: `year`, `period`, `subject`, `q` (descripción), `from`, `to`, `min`, `max`, `onlyRed=true`. Orden: `gradedOn` (defecto desc), `value`, `subjectName`, `firstSeenAt`.
- `GET /grades/:gradeId/detail` → `{ grade: Grade; kind: 'simple'|'composite'; type: string|null; items: { description: string; date: string|null; value: number|null; coefficient: string; percentage: string }[]; finalAverage: number|null }`. Consulta el portal en vivo.
- `GET /annotations` paginada. Filtros: `year`, `kind`, `subject`, `q`, `from`, `to`. Orden: `notedOn` (defecto desc), `subjectName`, `kind`. Añade `summary: { positive, negative, neutral }` a la respuesta.
- `GET /tardies` paginada. Filtros: `year`, `from`, `to`. Orden: `occurredOn` (defecto desc), `arrivedAt`. Añade `summary: { total, averageMinutesLate: number|null }` (respecto de las 08:00).
- `GET /messages` paginada. Filtros: `year`, `subject`, `q`, `unread=true`, `from`, `to`. Orden: `sentAt` (defecto desc), `subjectName`, `title`.
- `GET /messages/:messageId` → `MessageDetail`. Trae el detalle del portal la primera vez, lo guarda, y marca `readAt`. El HTML se sanea en el servidor (lista blanca de etiquetas, sin scripts ni atributos `on*`).
- `GET /events?kind=event|class&from=YYYY-MM-DD&to=YYYY-MM-DD` → `{ items: CalendarEvent[] }` (rango máximo 62 días; tope 500).
- `GET /events/:eventId` → `{ event: CalendarEvent, related: { message: Message, strength: 'strong'|'possible', daysBefore: number, shared: string[] }[] }`. El portal no vincula eventos con comunicaciones: se infiere entre las enviadas desde 30 días antes hasta 2 días después del evento, por asignatura, palabras en común del título y del cuerpo (si ya se abrió) y cercanía de fecha (`src/lib/match.ts`). `strong` = misma asignatura y tema; `possible` = solo la asignatura. Máximo 5; vacío para clases del horario.
- `GET /subjects?year=` → `{ items: { name: string; parentName: string|null }[] }`.

## Notificaciones

- `GET /v1/notifications` paginada. Filtros: `unread=true`, `kind`, `profileId`. Orden fijo por `createdAt desc`.
- `GET /v1/notifications/unread-count` → `{ count }`.
- `POST /v1/notifications/read` `{ ids: string[] }` (máx. 100) → `{ updated }`.
- `POST /v1/notifications/read-all` `{ profileId? }` → `{ updated }`.
- `POST /v1/push/subscriptions` `{ channel: 'expo'|'webpush', token, keys?: { p256dh, auth }, deviceName? }` → 201 `{ id }` (upsert).
- `DELETE /v1/push/subscriptions` `{ token }` → 204.
- `POST /v1/push/test` → `{ sent: number }`. Crea una notificación `system` y la envía a los dispositivos del usuario.

## Administración (rol `admin`)

- `GET /v1/admin/users` paginada. Filtros: `q` (nombre o usuario), `role`. Orden: `createdAt` (defecto desc), `lastSeenAt`, `username`, `firstName`, `role`. Cada item: `User & { profilesCount: number, profiles: AdminProfile[] }`, con `AdminProfile = { id, alias, studentName, courseName, schoolHost, color, avatar, lastSyncAt, lastSyncStatus, lastSyncError }` (sin credenciales ni RUN).
- `PATCH /v1/admin/users/:id` `{ role }` → `User`. No permite quitarse a sí mismo el rol admin ni dejar el sistema sin administradores (409).
- `GET /v1/admin/stats` → `{ users, profiles, notifications7d, syncErrors, byRole: { role, count }[], signupsByDay: { day, count }[] }`.
- `GET /v1/admin/audit` paginada, orden `createdAt desc`.

## Interna

- `POST /v1/internal/sync-all` con header `x-cron-secret: $CRON_SECRET` → `{ profiles, ok, failed }`. Para un cron externo. Además el servidor Node corre el mismo ciclo cada `SYNC_INTERVAL_MINUTES` (defecto 30; 0 lo desactiva).
