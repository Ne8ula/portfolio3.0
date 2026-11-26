export const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const
export const numeralAt = (index: number): string => NUMERALS[index] ?? String(index + 1)
