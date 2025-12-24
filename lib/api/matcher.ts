// lib/api/matcher.ts

import { MatchResponse } from "../types"

const MATCH_API_URL =
  process.env.NEXT_PUBLIC_MATCH_API_URL ?? "http://localhost:8000/match"

export async function matchItem(
  ocrText: string
): Promise<MatchResponse> {
  const res = await fetch(MATCH_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ocr_text: ocrText,
    }),
  })

  if (!res.ok) {
    throw new Error(`Matcher API failed: ${res.status}`)
  }

  return res.json()
}
