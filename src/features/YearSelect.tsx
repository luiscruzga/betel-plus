import { Select } from '@/ui';

export function YearSelect({ years, value, onChange }: { years: number[]; value: number; onChange: (y: number) => void }) {
  if (years.length < 2) return null;
  return <Select compact title="Año escolar" value={value} onChange={onChange} options={years.map((y) => ({ value: y, label: `Año ${y}` }))} style={{ width: 120 }} />;
}
