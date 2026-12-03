/**
 * Nota mínima en cada una de las `remaining` evaluaciones que quedan para que el promedio simple, redondeado a un
 * decimal, llegue a `target`. `null` si no se alcanza ni con 7,0; 1,0 si sirve cualquier nota.
 * Misma regla que `neededGrade` de la API (apps/api/src/lib/academic.ts).
 */
export function neededGrade(grades: number[], target: number, remaining = 1): number | null {
  const k = Math.max(1, Math.floor(remaining));
  const sum = grades.reduce((a, v) => a + v, 0);
  const raw = ((target - 0.05) * (grades.length + k) - sum) / k;
  const needed = Math.ceil(raw * 10 - 1e-9) / 10;
  if (needed > 7) return null;
  return Math.max(1, needed);
}

export const simpleAverage = (grades: number[]) => (grades.length ? Math.round((grades.reduce((a, v) => a + v, 0) / grades.length) * 10 + 1e-9) / 10 : null);

export const GOAL_PRESETS = [4.0, 5.0, 5.5, 6.0, 6.5, 7.0];
