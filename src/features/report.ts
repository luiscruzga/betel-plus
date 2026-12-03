import type { Report } from '@/data/types';
import { fmtDate, fmtDateTime, fmtGrade, fmtTime, titleCase } from '@/lib/format';
import { palettes } from '@/theme/tokens';

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);

/**
 * Informe del periodo como documento HTML imprimible (A4). Usa la paleta clara "Cuaderno": notas azules y rojas,
 * tinta azul oscura sobre papel. Todo el texto pasa por `esc`.
 */
export function reportHtml(r: Report): string {
  const p = palettes.light;
  const grade = (v: number | null, raw?: string) => `<span class="g ${v !== null && v < 4 ? 'red' : 'blue'}">${esc(fmtGrade(v, raw))}</span>`;
  const subjects = r.subjects.filter((s) => s.grades.length || s.average !== null);
  const pos = r.annotations.filter((a) => a.kind === 'positive').length;
  const neg = r.annotations.filter((a) => a.kind === 'negative').length;
  const obs = r.annotations.length - pos - neg;
  const kind = { positive: 'Positiva', negative: 'Negativa', neutral: 'Observación' } as const;
  const name = titleCase(r.student.name || r.student.alias);

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(`Informe ${r.period.name} · ${name}`)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: ${p.ink}; margin: 0; font-size: 11pt; line-height: 1.4; }
  .sans { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; }
  header { border-bottom: 2px solid ${p.ink}; padding-bottom: 8px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  h1 { font-size: 20pt; margin: 0; }
  h2 { font-size: 13pt; margin: 18px 0 6px; }
  .muted { color: ${p.inkSoft}; }
  .faint { color: ${p.inkFaint}; font-size: 9pt; }
  .g { font-weight: 700; font-variant-numeric: tabular-nums; }
  .blue { color: ${p.blue}; } .red { color: ${p.red}; }
  .figure { font-size: 26pt; line-height: 1; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; }
  th { text-align: left; font-weight: 600; color: ${p.inkSoft}; border-bottom: 1px solid ${p.line}; padding: 4px 6px; }
  td { border-bottom: 1px solid ${p.rule}; padding: 5px 6px; vertical-align: top; }
  td.avg { text-align: right; width: 56px; }
  .grades span { display: inline-block; min-width: 26px; margin-right: 4px; }
  .sub td:first-child { padding-left: 18px; }
  .row { display: flex; gap: 28px; }
  footer { margin-top: 22px; border-top: 1px solid ${p.line}; padding-top: 6px; }
</style></head>
<body class="sans">
<header>
  <div>
    <div class="faint">Betel+ · Informe de notas</div>
    <h1 style="font-family: Georgia, serif">${esc(name)}</h1>
    <div class="muted">${esc(titleCase(r.student.course))} · ${esc(titleCase(r.period.name))}${r.period.startsOn && r.period.endsOn ? ` (${esc(fmtDate(r.period.startsOn))} a ${esc(fmtDate(r.period.endsOn))})` : ''}</div>
  </div>
  <div style="text-align:right">
    <div class="figure">${grade(r.general.value, r.general.raw)}</div>
    <div class="faint">Promedio general</div>
  </div>
</header>

<div class="row">
  <div><span class="g">${r.annotations.length}</span> anotaciones <span class="muted">(${pos} positivas, ${neg} negativas, ${obs} observaciones)</span></div>
  <div><span class="g">${r.tardies.length}</span> ${r.tardies.length === 1 ? 'atraso' : 'atrasos'}</div>
</div>

<h2>Calificaciones</h2>
<table>
  <thead><tr><th>Asignatura</th><th>Notas</th><th style="text-align:right">Promedio</th></tr></thead>
  <tbody>
  ${subjects
    .map(
      (s) => `<tr class="${s.parentName ? 'sub' : ''}"><td>${esc(titleCase(s.subjectName))}${s.countsInAverage ? '' : ' <span class="faint">(no promedia)</span>'}</td>
      <td class="grades">${s.grades.map((g) => `<span>${grade(g.value, g.raw)}</span>`).join('') || '<span class="faint">Sin notas</span>'}</td>
      <td class="avg">${grade(s.average, s.averageRaw)}</td></tr>`,
    )
    .join('')}
  </tbody>
</table>

${
  r.annotations.length
    ? `<h2>Hoja de vida</h2><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Asignatura</th><th>Detalle</th></tr></thead><tbody>
  ${r.annotations
    .map((a) => `<tr><td style="white-space:nowrap">${esc(fmtDate(a.notedOn))}</td><td class="${a.kind === 'negative' ? 'red' : ''}">${kind[a.kind]}</td><td>${esc(titleCase(a.subjectName) || '—')}</td><td>${esc([a.title, a.description].filter(Boolean).join(': '))}</td></tr>`)
    .join('')}
  </tbody></table>`
    : ''
}

${
  r.tardies.length
    ? `<h2>Atrasos</h2><table><thead><tr><th>Fecha</th><th>Hora de llegada</th><th>Observación</th></tr></thead><tbody>
  ${r.tardies.map((t) => `<tr><td>${esc(fmtDate(t.occurredOn))}</td><td>${esc(fmtTime(t.arrivedAt))}</td><td>${esc(t.note || '—')}</td></tr>`).join('')}
  </tbody></table>`
    : ''
}

<footer class="faint">Generado con Betel+ el ${esc(fmtDateTime(r.generatedAt))} a partir de los datos del portal del colegio. Betel+ no tiene relación con Betel Colegios.</footer>
</body></html>`;
}
