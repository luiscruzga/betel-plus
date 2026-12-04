/** Tipos del contrato de la API (docs/API.md). Mantener sincronizados con apps/api. */

export type Role = 'admin' | 'user' | 'viewer';
export type User = { id: string; schoolHost: string; username: string; firstName: string; lastName: string; avatarUrl: string | null; role: Role; createdAt: string; lastSeenAt: string };
export type Settings = {
  theme: 'light' | 'dark' | 'system';
  notifyGrades: boolean;
  notifyAnnotations: boolean;
  notifyTardies: boolean;
  notifyMessages: boolean;
  notifyEvents: boolean;
  quietFrom: string | null;
  quietTo: string | null;
  /** Días de anticipación de los recordatorios de pruebas y eventos (0 = el mismo día). */
  eventReminderDays: number[];
  /** Hora local (HH:MM:SS) a la que llegan esos recordatorios. */
  eventReminderTime: string;
  /** Resumen del domingo con la semana que viene. */
  digestWeekly: boolean;
  /** "Mañana toca": la víspera de cada día de clases. */
  digestTomorrow: boolean;
  /** Hora local (HH:MM:SS) de ambos resúmenes. */
  digestTime: string;
};
export type Profile = {
  id: string;
  alias: string;
  schoolHost: string;
  username: string;
  studentName: string;
  studentRun: string;
  courseName: string;
  schoolYear: number;
  color: string;
  avatar: string | null;
  sortOrder: number;
  schoolLat: number | null;
  schoolLng: number | null;
  lastSyncAt: string | null;
  lastSyncStatus: 'never' | 'ok' | 'error' | 'running';
  lastSyncError: string | null;
  createdAt: string;
};
export type Period = { id: string; betelId: string; year: number; name: string; startsOn: string | null; endsOn: string | null; sortOrder: number; isCurrent: boolean };
export type Grade = {
  id: string;
  year: number;
  periodBetelId: string;
  periodName: string;
  subjectName: string;
  position: number;
  value: number | null;
  raw: string;
  description: string;
  gradedOn: string | null;
  firstSeenAt: string;
  isNew: boolean;
};
export type SubjectRow = { subjectName: string; parentName: string | null; countsInAverage: boolean; isComposite: boolean; sortOrder: number; average: number | null; averageRaw: string; grades: Grade[] };
export type Annotation = { id: string; year: number; subjectName: string; kind: 'positive' | 'negative' | 'neutral'; title: string; description: string; notedOn: string | null; firstSeenAt: string };
export type Tardy = { id: string; year: number; occurredOn: string; arrivedAt: string | null; note: string; firstSeenAt: string };
export type MessageTask = { status: 'pending' | 'done'; label: string; dueOn: string | null };
export type Message = { id: string; year: number; subjectName: string; title: string; sentAt: string | null; senderName: string | null; senderRole: string | null; readAt: string | null; hasDetail: boolean; task: MessageTask | null };
export type ActionKind = 'sign' | 'bring' | 'pay' | 'deliver' | 'meeting' | 'study';
/** Algo que la comunicación pide hacer, detectado por reglas en la API. */
export type DetectedAction = { kind: ActionKind; label: string; dueOn: string | null; items: string[] };
export type MessageDetail = Message & { bodyHtml: string; attachments: { name: string; url: string }[]; actions: DetectedAction[] };
export type CalendarEvent = { id: string; kind: 'event' | 'class'; title: string; description: string; startsAt: string; endsAt: string | null; color: string | null };
/** Comunicación que probablemente anuncia el evento: `strong` comparte asignatura y tema; `possible`, solo la asignatura. */
export type RelatedMessage = { message: Message; strength: 'strong' | 'possible'; daysBefore: number; shared: string[] };
export type EventDetail = { event: CalendarEvent; related: RelatedMessage[] };
export type NotificationKind = 'grade' | 'annotation' | 'tardy' | 'message' | 'event' | 'system' | 'digest';
export type AppNotification = { id: string; profileId: string | null; profileAlias: string | null; kind: NotificationKind; title: string; body: string; payload: Record<string, unknown>; createdAt: string; readAt: string | null };

export type Paged<T> = { items: T[]; page: number; pageSize: number; total: number; totalPages: number };
export type ValueRaw = { value: number | null; raw: string };

export type Summary = {
  profile: Profile;
  year: number;
  years: number[];
  periods: Period[];
  averages: {
    currentPeriod: ({ periodName: string } & ValueRaw) | null;
    annual: ValueRaw | null;
    byPeriod: ({ periodBetelId: string; periodName: string } & ValueRaw)[];
  };
  subjects: { subjectName: string; parentName: string | null; countsInAverage: boolean; periodAverages: ({ periodBetelId: string } & ValueRaw)[]; annual: number | null; annualRaw: string }[];
  counts: { grades: number; redGrades: number; annotationsPositive: number; annotationsNegative: number; annotationsNeutral: number; tardies: number; unreadMessages: number; upcomingEvents: number };
  recentGrades: Grade[];
  recentAnnotations: Annotation[];
  recentMessages: Message[];
  upcomingEvents: CalendarEvent[];
  todayClasses: CalendarEvent[];
  gradeTimeline: { month: string; average: number | null; count: number }[];
  gradeDistribution: { bucket: string; count: number }[];
  tardiesByMonth: { month: string; count: number }[];
  tardiesByWeekday: { weekday: number; count: number }[];
};

export type GradeMatrix = { period: Period; general: ValueRaw; subjects: SubjectRow[] };
export type GradeDetail = {
  grade: Grade;
  kind: 'simple' | 'composite';
  type: string | null;
  items: { description: string; date: string | null; value: number | null; coefficient: string; percentage: string }[];
  finalAverage: number | null;
};
export type Me = { user: User; settings: Settings; profilesCount: number; unreadNotifications: number };
export type PublicConfig = { webPushPublicKey: string | null; schools: { host: string; name: string }[] };
export type AdminProfile = {
  id: string;
  alias: string;
  studentName: string;
  courseName: string;
  schoolHost: string;
  color: string;
  avatar: string | null;
  lastSyncAt: string | null;
  lastSyncStatus: 'never' | 'ok' | 'error' | 'running';
  lastSyncError: string | null;
};
export type AdminUser = User & { profilesCount: number; profiles: AdminProfile[] };
export type AdminStats = { users: number; profiles: number; notifications7d: number; syncErrors: number; byRole: { role: Role; count: number }[]; signupsByDay: { day: string; count: number }[] };
export type AuditEntry = { id: string; actorId: string; actorUsername?: string | null; action: string; targetId: string | null; detail: Record<string, unknown>; createdAt: string };

// ── Rendimiento, patrones y agenda ───────────────────────────────────────────

export type PromotionStatus = 'ok' | 'tight' | 'exception' | 'fail' | 'unknown';
export type Promotion = { status: PromotionStatus; failing: string[]; close: string[]; generalAverage: number | null; title: string; detail: string };
export type Trend = 'up' | 'down' | 'flat' | 'unknown';
export type SubjectAlert = 'red' | 'near' | 'down' | 'lastRed' | 'falling';
export type SubjectInsight = {
  subjectName: string;
  parentName: string | null;
  decides: boolean;
  annual: number | null;
  current: number | null;
  periodGrades: number[];
  recentGrades: number[];
  trend: Trend;
  alerts: SubjectAlert[];
  goal: number | null;
  goalStatus: 'none' | 'reached' | 'reachable' | 'unreachable';
  needed: number | null;
};
export type Insights = {
  year: number;
  period: { betelId: string; name: string } | null;
  promotion: Promotion;
  general: { annual: number | null; current: number | null; goal: number | null; goalReached: boolean };
  subjects: SubjectInsight[];
};
export type TardyPatterns = {
  total: number;
  entryTime: string;
  averageArrival: string | null;
  averageMinutesLate: number | null;
  byWeekday: { weekday: number; count: number }[];
  byDelay: { label: string; count: number }[];
  last30: number;
  prev30: number;
  streakWeeks: number;
  insights: string[];
};
type KindCount = { positive: number; negative: number; neutral: number };
export type AnnotationTrend = { totals: KindCount; byMonth: ({ month: string } & KindCount)[]; bySubject: ({ subjectName: string } & KindCount)[]; last30: KindCount; prev30: KindCount; insights: string[] };
export type BringItem = { item: string; source: 'horario' | 'comunicacion'; subjectName: string | null; messageId: string | null; details: string[] };
export type Suggestion = DetectedAction & { messageId: string; messageTitle: string; subjectName: string };
export type StudySession = { eventId: string; eventTitle: string; subjectName: string; eventOn: string; step: string; minutes: number };
export type StudyDay = { date: string; sessions: StudySession[]; evaluations: { eventId: string; title: string }[] };
export type Agenda = {
  today: string;
  next: { date: string; classes: CalendarEvent[]; evaluations: CalendarEvent[]; events: CalendarEvent[]; bring: BringItem[]; tasks: Message[] };
  week: {
    from: string;
    to: string;
    evaluations: CalendarEvent[];
    events: CalendarEvent[];
    unread: { count: number; items: Message[] };
    lastWeek: { grades: Grade[]; tardies: number; annotations: KindCount };
  };
  tasks: Message[];
  suggestions: Suggestion[];
  studyPlan: StudyDay[];
  meeting: { event: CalendarEvent; daysAway: number } | null;
};
export type MeetingPrep = {
  event: CalendarEvent | null;
  since: string;
  general: Insights['general'];
  promotion: Promotion;
  focus: { subjectName: string; average: number | null; trend: Trend; alerts: SubjectAlert[] }[];
  strengths: string[];
  newGrades: number;
  redGrades: Grade[];
  annotations: { positive: number; negative: number; negatives: Annotation[] };
  tardies: number;
  pendingTasks: number;
  questions: string[];
};
export type Report = {
  student: { alias: string; name: string; course: string; school: string };
  year: number;
  period: { betelId: string; name: string; startsOn: string | null; endsOn: string | null };
  periods: { betelId: string; name: string }[];
  general: ValueRaw;
  subjects: { subjectName: string; parentName: string | null; countsInAverage: boolean; average: number | null; averageRaw: string; grades: Grade[] }[];
  annotations: Annotation[];
  tardies: Tardy[];
  generatedAt: string;
};
export type CalendarLink = { url: string | null; webcalUrl: string | null };
/** Prueba, evento o pendiente para copiar al calendario del teléfono: fechas si es de día completo (fin exclusivo), si no instantes UTC. */
export type DeviceCalendarItem = { uid: string; title: string; description: string; allDay: boolean; start: string; end: string };
export type WidgetData = { items: { profileId: string; alias: string; color: string; average: number | null; averageRaw: string; nextEvaluation: { title: string; startsAt: string } | null; unread: number }[]; updatedAt: string };
