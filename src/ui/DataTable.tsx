import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from 'lucide-react-native';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { fmtNumber } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

import { EmptyState } from './Bits';
import { IconButton } from './Button';
import { Select } from './Select';
import { Skeleton } from './Skeleton';
import { T } from './Text';
import { useLayout } from './useLayout';

export type Column<Row> = {
  key: string;
  title: string;
  /** Ancho inicial en px. */
  width: number;
  minWidth?: number;
  /** Campo que se envía a la API en `sort`; si falta, la columna no se ordena. */
  sortKey?: string;
  align?: 'left' | 'right' | 'center';
  render: (row: Row) => ReactNode;
};

export type SortState = { key: string; order: 'asc' | 'desc' };

export type DataTableProps<Row> = {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  loading?: boolean;
  sort: SortState;
  onSort: (next: SortState) => void;
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onRowPress?: (row: Row) => void;
  /** En teléfonos cada fila se dibuja como ficha en vez de tabla con scroll horizontal. */
  renderCard?: (row: Row) => ReactNode;
  emptyTitle?: string;
  emptyMessage?: string;
  /** Marca visual de fila (novedad). */
  isHighlighted?: (row: Row) => boolean;
};

const PAGE_SIZES = [10, 20, 50, 100];

function ResizeHandle({ onDrag, onEnd }: { onDrag: (dx: number) => void; onEnd: () => void }) {
  const { c } = useTheme();
  const [active, setActive] = useState(false);
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => setActive(true),
      onPanResponderMove: (_, g) => onDrag(g.dx),
      onPanResponderRelease: () => { setActive(false); onEnd(); },
      onPanResponderTerminate: () => { setActive(false); onEnd(); },
    }),
  ).current;
  return (
    <View {...responder.panHandlers} accessibilityLabel="Ajustar ancho de columna" style={[styles.handle, Platform.OS === 'web' && ({ cursor: 'col-resize' } as object)]}>
      <View style={{ width: active ? 2 : 1, height: '60%', backgroundColor: active ? c.blue : c.line }} />
    </View>
  );
}

/**
 * Tabla de datos del sistema: orden por columna, columnas de ancho ajustable (arrastrar el borde del encabezado),
 * paginación en servidor y tamaño de página. Los filtros van encima, en la pantalla que la usa.
 */
export function DataTable<Row>({ columns, rows, rowKey, loading, sort, onSort, page, pageSize, total, onPage, onPageSize, onRowPress, renderCard, emptyTitle = 'Sin resultados', emptyMessage = 'Prueba con otros filtros.', isHighlighted }: DataTableProps<Row>) {
  const { c } = useTheme();
  const { isPhone } = useLayout();
  const [widths, setWidths] = useState<Record<string, number>>({});
  const dragBase = useRef<Record<string, number>>({});
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const cards = isPhone && !!renderCard;

  const widthOf = (col: Column<Row>) => widths[col.key] ?? col.width;
  const tableWidth = useMemo(() => columns.reduce((sum, col) => sum + (widths[col.key] ?? col.width), 0), [columns, widths]);

  const toggleSort = (col: Column<Row>) => {
    if (!col.sortKey) return;
    onSort(sort.key === col.sortKey ? { key: col.sortKey, order: sort.order === 'asc' ? 'desc' : 'asc' } : { key: col.sortKey, order: 'asc' });
  };

  const sortable = columns.filter((col) => col.sortKey);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  const footer = (
    <View style={[styles.footer, { borderTopColor: c.line }]}>
      <T v="small" color="inkSoft" tabular style={{ flexGrow: 1 }}>
        {total === 0 ? 'Sin registros' : `${fmtNumber(from)} a ${fmtNumber(to)} de ${fmtNumber(total)}`}
      </T>
      <Select compact title="Filas por página" value={pageSize} onChange={onPageSize} options={PAGE_SIZES.map((n) => ({ value: n, label: `${n} por página` }))} style={{ width: 150 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <IconButton icon={ChevronLeft} label="Página anterior" size={36} onPress={() => page > 1 && onPage(page - 1)} color={page > 1 ? c.ink : c.line} />
        <T v="smallStrong" tabular>
          {page} / {totalPages}
        </T>
        <IconButton icon={ChevronRight} label="Página siguiente" size={36} onPress={() => page < totalPages && onPage(page + 1)} color={page < totalPages ? c.ink : c.line} />
      </View>
    </View>
  );

  if (cards) {
    return (
      <View>
        {sortable.length ? (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <Select compact title="Ordenar por" value={sort.key} onChange={(key) => onSort({ key, order: sort.order })} options={sortable.map((col) => ({ value: col.sortKey!, label: `Orden: ${col.title}` }))} style={{ flex: 1 }} />
            <IconButton icon={sort.order === 'asc' ? ArrowUp : ArrowDown} label={sort.order === 'asc' ? 'Orden ascendente' : 'Orden descendente'} size={36} onPress={() => onSort({ key: sort.key, order: sort.order === 'asc' ? 'desc' : 'asc' })} style={{ borderWidth: 1, borderColor: c.line }} />
          </View>
        ) : null}
        {loading && !rows.length ? (
          <View style={{ gap: 14, paddingVertical: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={64} round={radius.md} delay={i * 80} />
            ))}
          </View>
        ) : rows.length === 0 ? (
          <EmptyState title={emptyTitle} message={emptyMessage} />
        ) : (
          <View style={{ opacity: loading ? 0.5 : 1 }}>
            {rows.map((row) => (
              <Pressable key={rowKey(row)} onPress={onRowPress ? () => onRowPress(row) : undefined} disabled={!onRowPress} style={({ pressed }) => [{ borderBottomWidth: 1, borderBottomColor: c.line, paddingVertical: 12 }, pressed && { backgroundColor: c.sunken }]}>
                {renderCard!(row)}
              </Pressable>
            ))}
          </View>
        )}
        {footer}
      </View>
    );
  }

  return (
    <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: radius.lg, backgroundColor: c.surface, overflow: 'hidden' }}>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: '100%' }}>
        <View style={{ minWidth: tableWidth, flexGrow: 1 }} accessibilityRole={Platform.OS === 'web' ? ('table' as never) : undefined}>
          <View style={[styles.headRow, { borderBottomColor: c.line, backgroundColor: c.sunken }]}>
            {columns.map((col, i) => {
              const active = !!col.sortKey && sort.key === col.sortKey;
              const Icon = active ? (sort.order === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown;
              const last = i === columns.length - 1;
              return (
                <View key={col.key} style={[{ width: widthOf(col), flexDirection: 'row' }, last && { flexGrow: 1 }]}>
                  <Pressable
                    onPress={() => toggleSort(col)}
                    disabled={!col.sortKey}
                    accessibilityRole="button"
                    accessibilityLabel={col.sortKey ? `Ordenar por ${col.title}${active ? (sort.order === 'asc' ? ', ascendente' : ', descendente') : ''}` : col.title}
                    style={[styles.headCell, { justifyContent: col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start' }]}>
                    <T v="label" color={active ? 'ink' : 'inkSoft'} numberOfLines={1}>
                      {col.title}
                    </T>
                    {col.sortKey ? <Icon size={13} color={active ? c.blue : c.inkFaint} /> : null}
                  </Pressable>
                  <ResizeHandle
                    onDrag={(dx) => {
                      const base = (dragBase.current[col.key] ??= widthOf(col));
                      setWidths((w) => ({ ...w, [col.key]: Math.max(col.minWidth ?? 72, Math.round(base + dx)) }));
                    }}
                    onEnd={() => delete dragBase.current[col.key]}
                  />
                </View>
              );
            })}
          </View>

          {loading && !rows.length ? (
            Array.from({ length: 6 }).map((_, r) => (
              <View key={r} style={[styles.row, { borderBottomColor: c.line }]}>
                {columns.map((col, i) => (
                  <View key={col.key} style={[styles.cell, { width: widthOf(col) }, i === columns.length - 1 && { flexGrow: 1 }]}>
                    <Skeleton width={`${55 + ((r + i) % 3) * 15}%`} delay={r * 60} />
                  </View>
                ))}
              </View>
            ))
          ) : rows.length === 0 ? (
            <EmptyState title={emptyTitle} message={emptyMessage} />
          ) : (
            rows.map((row, r) => (
              <Pressable
                key={rowKey(row)}
                onPress={onRowPress ? () => onRowPress(row) : undefined}
                disabled={!onRowPress}
                style={(s) => [
                  styles.row,
                  { borderBottomColor: c.line, opacity: loading ? 0.5 : 1 },
                  r === rows.length - 1 && { borderBottomWidth: 0 },
                  isHighlighted?.(row) && { backgroundColor: c.name === 'light' ? '#FFF8D6' : '#2A2A12' },
                  onRowPress && ((s as { hovered?: boolean }).hovered || s.pressed) && { backgroundColor: c.sunken },
                ]}>
                {columns.map((col, i) => (
                  <View key={col.key} style={[styles.cell, { width: widthOf(col), alignItems: col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start' }, i === columns.length - 1 && { flexGrow: 1 }]}>
                    {col.render(row)}
                  </View>
                ))}
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 14 }}>{footer}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', borderBottomWidth: 1 },
  headCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 42 },
  handle: { width: 14, alignItems: 'center', justifyContent: 'center', marginRight: -7, zIndex: 2 },
  row: { flexDirection: 'row', borderBottomWidth: 1, minHeight: 52 },
  cell: { paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', paddingVertical: 10, borderTopWidth: 1 },
});
