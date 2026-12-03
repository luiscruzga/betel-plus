import { useRouter } from 'expo-router';
import { CalendarDays, ChevronDown, ChevronUp, ClipboardList, Clock, ExternalLink, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useEventDetail, useMessage } from '@/data/hooks';
import type { CalendarEvent, RelatedMessage } from '@/data/types';
import { HtmlBody } from '@/features/HtmlBody';
import { MeetingPrepDialog } from '@/features/MeetingPrepDialog';
import { errorMessage } from '@/lib/api';
import { fmtDate, fmtTime, titleCase, toDate, WEEKDAYS } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, Dialog, Divider, ErrorState, Skeleton, SkeletonLines, T, Tag } from '@/ui';

export const isTestEvent = (title: string) => /prueba|evaluaci|control|examen|disertaci/i.test(title);

const ago = (days: number) => (days === 0 ? 'el mismo día' : days === 1 ? '1 día antes' : days > 1 ? `${days} días antes` : days === -1 ? '1 día después' : `${-days} días después`);

/**
 * Detalle completo de un evento del calendario y las comunicaciones que probablemente lo anuncian.
 * El portal no las vincula: la API las infiere por asignatura, tema y fecha.
 */
export function EventDetailDialog({ profileId, eventId, preview, onClose }: { profileId: string | null | undefined; eventId: string | null; preview?: CalendarEvent | null; onClose: () => void }) {
  const { c } = useTheme();
  const { data, isLoading, error, refetch } = useEventDetail(profileId, eventId);
  const event = data?.event ?? preview ?? null;
  const strong = data?.related.filter((r) => r.strength === 'strong') ?? [];
  const possible = data?.related.filter((r) => r.strength === 'possible') ?? [];
  const day = event ? toDate(event.startsAt) : null;
  const time = event ? fmtTime(event.startsAt.slice(11)) : '';
  const allDay = event?.startsAt.slice(11, 16) === '00:00';
  const [prep, setPrep] = useState(false);
  const meeting = !!event && /reuni[oó]n de (apoderados|padres)/i.test(event.title);

  if (prep && eventId && profileId) {
    return (
      <MeetingPrepDialog
        profileId={profileId}
        eventId={eventId}
        visible
        onClose={() => {
          setPrep(false);
          onClose();
        }}
      />
    );
  }

  return (
    <Dialog visible={!!eventId} onClose={onClose} title={event?.title ?? 'Evento'} width={640}>
      {!event ? (
        <View style={{ gap: 12 }}>
          <Skeleton width="60%" />
          <SkeletonLines lines={4} gap={12} />
        </View>
      ) : (
        <View style={{ gap: 18 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Tag label={isTestEvent(event.title) ? 'Prueba o evaluación' : 'Evento del curso'} tone={isTestEvent(event.title) ? 'red' : 'blue'} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CalendarDays size={15} color={c.inkSoft} />
              <T v="small" color="inkSoft" tabular>
                {day ? `${titleCase(WEEKDAYS[day.getDay()])} ${fmtDate(event.startsAt)}` : fmtDate(event.startsAt)}
              </T>
            </View>
            {allDay ? null : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Clock size={15} color={c.inkSoft} />
                <T v="small" color="inkSoft" tabular>
                  {time}
                  {event.endsAt ? ` a ${fmtTime(event.endsAt.slice(11))}` : ''}
                </T>
              </View>
            )}
          </View>
          {meeting ? <Button label="Preparar la reunión" icon={ClipboardList} onPress={() => setPrep(true)} style={{ alignSelf: 'flex-start' }} /> : null}

          {event.description ? (
            <View style={{ backgroundColor: c.sunken, borderRadius: radius.md, padding: 16, gap: 6 }}>
              {event.description.split('\n').map((line, i) => (
                <T key={i} selectable>
                  {line}
                </T>
              ))}
            </View>
          ) : (
            <T color="inkSoft">El colegio no agregó una descripción a este evento.</T>
          )}

          <Divider />

          <View style={{ gap: 10 }}>
            <T v="h3">Comunicaciones relacionadas</T>
            {isLoading ? (
              <View style={{ gap: 10 }}>
                <Skeleton height={56} round={radius.md} />
                <Skeleton height={56} round={radius.md} delay={80} />
              </View>
            ) : error ? (
              <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
            ) : strong.length + possible.length === 0 ? (
              <T color="inkSoft">No encontramos comunicaciones de esta asignatura en las cuatro semanas anteriores.</T>
            ) : (
              <>
                {strong.length ? (
                  <View style={{ gap: 8 }}>
                    <T v="small" color="inkSoft">
                      {strong.length === 1 ? 'Probablemente es la comunicación de este evento:' : 'Probablemente hablan de este evento:'}
                    </T>
                    {strong.map((r, i) => (
                      // Solo se despliega sola si ya se había abierto: abrirla por primera vez la marca como revisada en el portal.
                      <RelatedRow key={r.message.id} item={r} profileId={profileId} initiallyOpen={i === 0 && r.message.hasDetail} onNavigate={onClose} />
                    ))}
                  </View>
                ) : null}
                {possible.length ? (
                  <View style={{ gap: 8, marginTop: strong.length ? 6 : 0 }}>
                    <T v="small" color="inkSoft">
                      {strong.length ? 'Otras de la misma asignatura cerca de esa fecha:' : 'De la misma asignatura cerca de esa fecha (puede que no sea de este evento):'}
                    </T>
                    {possible.map((r) => (
                      <RelatedRow key={r.message.id} item={r} profileId={profileId} onNavigate={onClose} />
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </View>
        </View>
      )}
    </Dialog>
  );
}

/** Una comunicación vinculada: se lee ahí mismo al desplegarla, o se abre completa con sus adjuntos. */
function RelatedRow({ item, profileId, initiallyOpen = false, onNavigate }: { item: RelatedMessage; profileId: string | null | undefined; initiallyOpen?: boolean; onNavigate: () => void }) {
  const { c } = useTheme();
  const router = useRouter();
  const [open, setOpen] = useState(initiallyOpen);
  const m = item.message;
  // Pedir el detalle lo marca como revisado en el portal: solo se hace al desplegarla.
  const detail = useMessage(open ? profileId : null, open ? m.id : null);
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View style={{ borderWidth: 1, borderColor: open ? c.blue : c.line, borderRadius: radius.md, backgroundColor: c.surface, overflow: 'hidden' }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${m.title}, ${titleCase(m.subjectName)}, enviada ${ago(item.daysBefore)}`}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, opacity: pressed ? 0.85 : 1 })}>
        <Mail size={18} color={m.readAt ? c.inkFaint : c.blue} />
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
          <T v="bodyStrong" numberOfLines={2}>
            {m.title || 'Sin asunto'}
          </T>
          <T v="small" color="inkSoft" numberOfLines={1} tabular>
            {titleCase(m.subjectName) || 'Sin asignatura'} · {fmtDate(m.sentAt)} · {ago(item.daysBefore)}
          </T>
        </View>
        <Chevron size={18} color={c.inkFaint} />
      </Pressable>
      {open ? (
        <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 12 }}>
          <Divider />
          {detail.isLoading ? (
            <SkeletonLines lines={4} gap={10} />
          ) : detail.error ? (
            <ErrorState message={errorMessage(detail.error)} onRetry={() => void detail.refetch()} />
          ) : detail.data?.bodyHtml.trim() ? (
            <HtmlBody html={detail.data.bodyHtml} />
          ) : (
            <T color="inkSoft">Esta comunicación no trae texto.</T>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Button
              label={detail.data?.attachments.length ? `Abrir con ${detail.data.attachments.length === 1 ? 'su adjunto' : `sus ${detail.data.attachments.length} adjuntos`}` : 'Abrir comunicación'}
              icon={ExternalLink}
              variant="secondary"
              size="sm"
              onPress={() => {
                onNavigate();
                router.push({ pathname: '/comunicaciones/[id]', params: { id: m.id } });
              }}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}
