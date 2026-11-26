export const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const

export function recordNumberParts(index: number): { han: string; figures: string } {
  const number = index + 1
  if (number < 10) return { han: NUMERALS[index] ?? String(number), figures: '' }
  const figures = String(number)
  const units = number % 10
  const tens = Math.floor(number / 10)
  const han = tens < 10
    ? (tens === 1 ? '' : NUMERALS[tens - 1]) + '拾' + (units ? NUMERALS[units - 1] : '')
    : Array.from(figures, digit => NUMERALS[Number(digit) - 1] ?? '零').join('')
  return { han, figures }
}

export function numeralAt(index: number): string {
  const { han, figures } = recordNumberParts(index)
  return figures ? `${han} ${figures}` : han
}
