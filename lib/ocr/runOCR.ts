import { createWorker, OEM } from "tesseract.js";
import type { OCRLine } from "@/lib/types";

type TesseractWord = {
  text: string;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
};

let worker: any | null = null;

async function getWorker() {
  if (worker) return worker;

  // ✅ v5 API: language loaded HERE
  worker = await createWorker(
    "eng+ind",      // English + Indonesian
    OEM.DEFAULT,   // OCR Engine Mode
    {
      // ❌ no logger (avoids DataCloneError)
    }
  );

  return worker;
}

export async function runOCR(image: Blob): Promise<OCRLine[]> {
  console.log("OCR started");

  const w = await getWorker();
  const result = await w.recognize(image);

  console.log("RAW OCR RESULT:", result.data);

  const lines: OCRLine[] = [];

  // ----------------------------
  // WORD-BASED OCR (if available)
  // ----------------------------
  const words = (result.data as any).words as TesseractWord[] | undefined;

  if (Array.isArray(words) && words.length > 0) {
    for (const word of words) {
      if (!word.text?.trim()) continue;

      lines.push({
        text: word.text.trim(),
        bbox: {
          x: word.bbox.x0,
          y: word.bbox.y0,
          width: word.bbox.x1 - word.bbox.x0,
          height: word.bbox.y1 - word.bbox.y0,
        },
      });
    }

    return lines;
  }

  // ----------------------------
  // TEXT-ONLY FALLBACK (YOUR CASE)
  // ----------------------------
  const text: string = result.data.text;

  if (!text || !text.trim()) {
    return [];
  }

  const rawLines: string[] = text
    .split("\n")
    .map((l: string) => l.trim())
    .filter((l: string) => l.length > 0);

  rawLines.forEach((line: string, idx: number) => {
    lines.push({
      text: line,
      bbox: {
        x: 0,
        y: idx * 22,
        width: 1000,
        height: 20,
      },
    });
  });

  return lines;
}
