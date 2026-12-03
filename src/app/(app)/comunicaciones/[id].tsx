import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Download, ExternalLink } from 'lucide-react-native';
import { Linking, Platform, Pressable, View } from 'react-native';

import { useActiveProfile } from '@/data/ActiveProfile';
import { useMessage } from '@/data/hooks';
import { HtmlBody } from '@/features/HtmlBody';
import { MessageTasks } from '@/features/MessageTasks';
import { errorMessage } from '@/lib/api';
import { fmtDateTime, titleCase } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Button, Divider, ErrorState, Screen, Skeleton, SkeletonLines, T, Tag } from '@/ui';

function openUrl(url: string) {
  if (Platform.OS === 'web') window.open(url, '_blank', 'noopener');
  else void Linking.openURL(url);
}

export default function MessageScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { active } = useActiveProfile();
  const { data, isLoading, error, refetch } = useMessage(active?.id, id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/comunicaciones'));

  return (
    <Screen maxWidth={760}>
      <Button label="Comunicaciones" icon={ArrowLeft} variant="ghost" size="sm" onPress={back} style={{ marginLeft: -8 }} />
      {isLoading ? (
        <View style={{ gap: 20 }}>
          <Skeleton width="80%" height={30} />
          <Skeleton width="45%" />
          <SkeletonLines lines={6} gap={14} />
        </View>
      ) : error || !data ? (
        <ErrorState message={error ? errorMessage(error) : 'No encontramos esta comunicación.'} onRetry={() => void refetch()} />
      ) : (
        <View style={{ gap: 20 }}>
          <View style={{ gap: 10 }}>
            <Tag label={titleCase(data.subjectName) || 'Sin asignatura'} tone="blue" />
            <T v="h1" accessibilityRole="header" selectable>
              {data.title || 'Sin asunto'}
            </T>
            <T color="inkSoft" tabular>
              {data.senderName ? `${titleCase(data.senderName)}${data.senderRole ? ` (${data.senderRole.toLowerCase()})` : ''} · ` : ''}
              {fmtDateTime(data.sentAt, { seconds: true })}
            </T>
          </View>
          {active ? <MessageTasks profileId={active.id} message={data} /> : null}
          <Divider />
          {data.bodyHtml.trim() ? <HtmlBody html={data.bodyHtml} /> : <T color="inkSoft">Esta comunicación no trae texto.</T>}
          {data.attachments.length ? (
            <View style={{ gap: 8 }}>
              <T v="h3">
                {data.attachments.length} {data.attachments.length === 1 ? 'archivo adjunto' : 'archivos adjuntos'}
              </T>
              {data.attachments.map((file) => (
                <Pressable key={file.url} onPress={() => openUrl(file.url)} accessibilityRole="link" accessibilityLabel={`Abrir adjunto ${file.name}`} style={(s) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderColor: c.line, borderRadius: radius.md, backgroundColor: c.surface }, (s.pressed || (s as { hovered?: boolean }).hovered) && { borderColor: c.blue }]}>
                  <Download size={18} color={c.blue} />
                  <T v="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
                    {file.name}
                  </T>
                  <ExternalLink size={15} color={c.inkFaint} />
                </Pressable>
              ))}
              <T v="small" color="inkFaint">
                Los adjuntos se abren desde el portal del colegio.
              </T>
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}
