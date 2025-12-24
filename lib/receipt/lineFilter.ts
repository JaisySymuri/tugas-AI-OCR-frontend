// lib/receipt/lineFilter.ts

/**
 * Normalize OCR text for downstream processing
 */
export function normalizeLine(text: string): string {
  return text
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Detect price / quantity patterns
 * Examples:
 *  - "192.000 x1"
 *  - "12,500"
 *  - "2 x 10.000"
 */
export function isPriceLine(text: string): boolean {
  const t = normalizeLine(text)

  const priceRegexes = [
    /\d+[.,]\d{3}/,        // 12.000 or 12,000
    /\d+\s*X\s*\d+/,       // 2 x 1
    /\d+[.,]\d{3}\s*X/,    // 12.000 x
    /TOTAL/i
  ]

  return priceRegexes.some(r => r.test(t))
}

/**
 * Item lines are:
 * - not price lines
 * - long enough
 * - contain letters
 */
export function isItemLine(text: string): boolean {
  const t = normalizeLine(text)

  if (t.length < 3) return false
  if (!/[A-Z]/.test(t)) return false
  if (isPriceLine(t)) return false

  return true
}

/**
 * Split OCR lines into item vs price lines
 */
export function splitLines(lines: { text: string }[]) {
  const items: string[] = []
  const prices: string[] = []

  for (const line of lines) {
    if (isPriceLine(line.text)) {
      prices.push(normalizeLine(line.text))
    } else if (isItemLine(line.text)) {
      items.push(normalizeLine(line.text))
    }
  }

  return { items, prices }
}
