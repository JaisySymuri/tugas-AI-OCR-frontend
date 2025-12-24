import { OCRLine } from "../types"
import { isItemLine, isPriceLine, normalizeLine } from "./lineFilter"

export type GroupedLine = {
  item: string
  price: string | null
}

export function groupLines(lines: OCRLine[]): GroupedLine[] {
  const result: GroupedLine[] = []
  let currentItem: string | null = null

  for (const line of lines) {
    const text = normalizeLine(line.text)

    if (isItemLine(text)) {
      currentItem = text
      result.push({ item: text, price: null })
      continue
    }

    if (isPriceLine(text) && currentItem) {
      // attach price to last item
      result[result.length - 1].price = text
      currentItem = null
    }
  }

  return result
}
