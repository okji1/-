import { useEffect, useState, type ComponentProps } from 'react';
import { currentPayYear, PAY_YEARS, yearOptions, type PayYear } from '../data/pay-rates';
import { FormTool, type Field } from './FormTool';

export const yearField: Field = { name: 'year', label: '적용 연도', type: 'segment', options: yearOptions };

/** 적용 연도 칸이 있는 도구. 미리 만든 페이지가 해를 넘겨도 오늘의 연도로 시작한다. */
export function YearFormTool({ initial, ...rest }: ComponentProps<typeof FormTool>) {
  const [year, setYear] = useState<PayYear>(PAY_YEARS[0]!);
  useEffect(() => setYear(currentPayYear()), []);
  return <FormTool key={year} {...rest} initial={{ ...initial, year }} />;
}
