import { OCRLine, BoundingBox } from "../types"
import { isItemLine, isPriceLine, normalizeLine } from "./lineFilter"

export type GroupedLine = {
  item: string
  itemBox: BoundingBox
  price: string | null
  priceBox: BoundingBox | null
  confidence: number | null
}

const MAX_VERTICAL_GAP_RATIO = 1.5
const MIN_ACCEPT_SCORE = 0.3

function verticalDistance(a: BoundingBox, b: BoundingBox) {
  return b.y - (a.y + a.height)
}

function horizontalOverlapRatio(a: BoundingBox, b: BoundingBox) {
  const left = Math.max(a.x, b.x)
  const right = Math.min(a.x + a.width, b.x + b.width)
  const overlap = Math.max(0, right - left)
  return overlap / Math.min(a.width, b.width)
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v))
}

export function groupLinesBBox(lines: OCRLine[]): GroupedLine[] {
  const items = lines.filter(l => isItemLine(l.text))
  const prices = lines.filter(l => isPriceLine(l.text))

  const usedPrices = new Set<number>()
  const grouped: GroupedLine[] = []

  for (const item of items) {
    const itemBox = item.bbox

    let bestMatch: { idx: number; score: number } | undefined

    for (let idx = 0; idx < prices.length; idx++) {
      if (usedPrices.has(idx)) continue

      const price = prices[idx]
      const priceBox = price.bbox

      const vDist = verticalDistance(itemBox, priceBox)
      if (vDist < -itemBox.height * 0.3) continue

      const vScore = clamp01(
        1 - vDist / (itemBox.height * MAX_VERTICAL_GAP_RATIO)
      )

      const hOverlap = horizontalOverlapRatio(itemBox, priceBox)
      const isRightAligned =
        priceBox.x > itemBox.x + itemBox.width * 0.6

      const hScore = isRightAligned ? 1 : clamp01(hOverlap)

      const score = vScore * 0.7 + hScore * 0.3

      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { idx, score }
      }
    }

    if (bestMatch && bestMatch.score >= MIN_ACCEPT_SCORE) {
      const price = prices[bestMatch.idx]
      usedPrices.add(bestMatch.idx)

      grouped.push({
        item: normalizeLine(item.text),
        itemBox,
        price: normalizeLine(price.text),
        priceBox: price.bbox,
        confidence: Number(bestMatch.score.toFixed(2))
      })
    } else {
      grouped.push({
        item: normalizeLine(item.text),
        itemBox,
        price: null,
        priceBox: null,
        confidence: 0
      })
    }
  }

  return grouped
}
