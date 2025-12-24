// lib/types.ts

export type BoundingBox = {
  x: number
  y: number
  width: number
  height: number
}

export type OCRLine = {
  text: string
  bbox: BoundingBox
}

export type MatchedItem = {
  query: string
  match: string | null
  score: number | null
}

export type MatchResponse = {
  item: string | null
  score: number
}
