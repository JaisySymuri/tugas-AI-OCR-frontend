// lib/ocr/mockOCR.ts

import { OCRLine } from "../types"

export const mockOCRLines: OCRLine[] = [
  {
    text: "VINILEX 5000 GALON BASE P",
    bbox: { x: 10, y: 20, width: 300, height: 40 }
  },
  {
    text: "192.000 x1",
    bbox: { x: 350, y: 20, width: 120, height: 40 }
  },
  {
    text: "THINNER A SPECIAL",
    bbox: { x: 10, y: 70, width: 300, height: 40 }
  },
  {
    text: "75.000",
    bbox: { x: 350, y: 70, width: 120, height: 40 }
  }
]
