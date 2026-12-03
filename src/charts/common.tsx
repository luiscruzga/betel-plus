import { useEffect, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

/** Mide el ancho disponible y se lo entrega al gráfico. */
export function Measured({ height, children, style }: { height?: number; children: (width: number) => ReactNode; style?: StyleProp<ViewStyle> }) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w !== width) setWidth(w);
  };
  return (
    <View onLayout={onLayout} style={[{ width: '100%', height }, style]}>
      {width > 0 ? children(width) : null}
    </View>
  );
}

/** Progreso 0→1 al montar, para dibujar el gráfico una sola vez. */
export function useDrawProgress(duration = 900, delay = 80) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration, easing: Easing.bezier(0.16, 1, 0.3, 1) }));
  }, [delay, duration, progress]);
  return progress;
}

/** Escala de notas chilena. */
export const GRADE_MIN = 1;
export const GRADE_MAX = 7;
export const gradeRatio = (v: number) => Math.min(1, Math.max(0, (v - GRADE_MIN) / (GRADE_MAX - GRADE_MIN)));
