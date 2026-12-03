import { createElement, useMemo } from 'react';
import { Linking, Platform, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { T } from '@/ui';

type Run = { text: string; bold?: boolean; italic?: boolean; href?: string };
type Block = { runs: Run[]; bullet?: boolean };

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&aacute;': 'á', '&eacute;': 'é', '&iacute;': 'í', '&oacute;': 'ó', '&uacute;': 'ú', '&ntilde;': 'ñ', '&Ntilde;': 'Ñ', '&iquest;': '¿', '&iexcl;': '¡', '&uuml;': 'ü', '&ordm;': 'º', '&deg;': '°' };
const decode = (s: string) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&[a-zA-Z#0-9]+;/g, (m) => ENTITIES[m] ?? ' ');

/** Convierte el HTML ya saneado por la API en párrafos con negrita, cursiva, viñetas y enlaces. */
export function htmlToBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  let current: Block = { runs: [] };
  const state = { bold: 0, italic: 0, href: undefined as string | undefined };
  const flush = () => {
    if (current.runs.some((r) => r.text.trim())) blocks.push(current);
    current = { runs: [] };
  };
  const re = /<\/?([a-zA-Z0-9]+)([^>]*)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[3] !== undefined) {
      const text = decode(m[3]).replace(/\s+/g, ' ');
      if (text) current.runs.push({ text, bold: state.bold > 0, italic: state.italic > 0, href: state.href });
      continue;
    }
    const tag = m[1].toLowerCase();
    const closing = m[0][1] === '/';
    if (['p', 'div', 'tr', 'h1', 'h2', 'h3', 'h4', 'h5', 'ul', 'ol', 'table', 'blockquote'].includes(tag)) flush();
    else if (tag === 'br') flush();
    else if (tag === 'li') {
      flush();
      if (!closing) current.bullet = true;
    } else if (tag === 'b' || tag === 'strong') state.bold += closing ? -1 : 1;
    else if (tag === 'i' || tag === 'em') state.italic += closing ? -1 : 1;
    else if (tag === 'a') state.href = closing ? undefined : /href="(https?:[^"]+)"/i.exec(m[2])?.[1];
    else if (tag === 'td' || tag === 'th') current.runs.push({ text: '  ' });
  }
  flush();
  return blocks;
}

/** Cuerpo de una comunicación. En web se inserta el HTML saneado; en Android se dibuja con texto nativo. */
export function HtmlBody({ html }: { html: string }) {
  const { c } = useTheme();
  const blocks = useMemo(() => (Platform.OS === 'web' ? [] : htmlToBlocks(html)), [html]);

  if (Platform.OS === 'web') {
    return createElement('div', {
      className: 'bp-html',
      style: { fontFamily: fonts.body, fontSize: 16, lineHeight: 1.6, color: c.ink, maxWidth: '70ch', overflowWrap: 'anywhere' },
      dangerouslySetInnerHTML: { __html: html },
    });
  }

  return (
    <View style={{ gap: 10 }}>
      {blocks.map((b, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          {b.bullet ? <T color="inkFaint">•</T> : null}
          <T style={{ flex: 1, fontSize: 16, lineHeight: 25 }} selectable>
            {b.runs.map((r, j) => (
              <T
                key={j}
                onPress={r.href ? () => Linking.openURL(r.href!) : undefined}
                accessibilityRole={r.href ? 'link' : undefined}
                style={{ fontSize: 16, lineHeight: 25, fontFamily: r.bold ? fonts.bodySemi : r.italic ? fonts.displayItalic : fonts.body, color: r.href ? c.blue : c.ink, textDecorationLine: r.href ? 'underline' : 'none' }}>
                {r.text}
              </T>
            ))}
          </T>
        </View>
      ))}
    </View>
  );
}
