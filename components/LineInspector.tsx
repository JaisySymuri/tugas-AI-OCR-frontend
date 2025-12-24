"use client";

import { useEffect, useMemo, useState } from "react";
import { GroupedLine } from "@/lib/receipt/lineGrouperBBox";
import { matchItem } from "@/lib/api/matcher";

type MatchResult = {
  query: string;
  match: string | null;
  score: number;
};

type Props = {
  groupedLines: GroupedLine[];
};

/* ----------------------------------------
 * Helpers
 * ---------------------------------------- */

// "192.000 X1 192.000" → 192000
function parsePrice(text?: string | null): number {
  if (!text) return 0;
  const matches = text.match(/(\d{1,3}(?:\.\d{3})+)/g);
  if (!matches || matches.length === 0) return 0;
  return Number(matches[matches.length - 1].replace(/\./g, ""));
}

function formatIDR(value: number): string {
  return value.toLocaleString("id-ID");
}

function formatNumberForClipboard(value: number): string {
  // Excel-friendly raw number
  return String(value);
}

function buildClipboardTable(
  rows: { product: string; price: number; subtotal: number }[],
  total: number
): string {
  const header = "Product name\tPrice\tSubtotal";

  const body = rows
    .map(
      (r) =>
        `${r.product}\t${formatNumberForClipboard(
          r.price
        )}\t${formatNumberForClipboard(r.subtotal)}`
    )
    .join("\n");

  const footer = `TOTAL\t\t${formatNumberForClipboard(total)}`;

  return [header, body, footer].join("\n");
}

export default function LineInspector({ groupedLines }: Props) {
  const [matches, setMatches] = useState<Record<string, MatchResult>>({});
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  /* ----------------------------------------
   * Run AI matching
   * ---------------------------------------- */
  useEffect(() => {
    async function runMatching() {
      if (groupedLines.length === 0) return;

      setLoading(true);

      try {
        const results = await Promise.all(
          groupedLines.map(async (g) => {
            const res = await matchItem(g.item);
            return {
              query: g.item,
              match: res.item,
              score: res.score,
            } as MatchResult;
          })
        );

        const map: Record<string, MatchResult> = {};
        results.forEach((r) => {
          map[r.query] = r;
        });

        setMatches(map);
      } finally {
        setLoading(false);
      }
    }

    runMatching();
  }, [groupedLines]);

  /* ----------------------------------------
   * Build table rows
   * ---------------------------------------- */
  const rows = useMemo(() => {
    return groupedLines.map((g) => {
      const match = matches[g.item];
      const subtotal = parsePrice(g.price);

      return {
        product: match?.match ?? g.item,
        price: subtotal, // assuming x1
        subtotal,
      };
    });
  }, [groupedLines, matches]);

  const total = useMemo(
    () => rows.reduce((sum, r) => sum + r.subtotal, 0),
    [rows]
  );

  /* ----------------------------------------
   * Copy to clipboard
   * ---------------------------------------- */
  function copyToClipboard() {
    const text = buildClipboardTable(rows, total);
    navigator.clipboard.writeText(text);

    setCopied(true);

    // reset after 2 seconds (optional but recommended)
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  return (
    <div className="space-y-6">
      {/* ----------------------------------------
       * Header
       * ---------------------------------------- */}
      <div className="flex items-center justify-between border-b pb-2">
        <h2 className="text-lg font-semibold text-slate-900">
          Detected Receipt Lines
        </h2>
      </div>

      {/* ----------------------------------------
       * Raw line cards (existing UI)
       * ---------------------------------------- */}
      <div className="space-y-4">
        {groupedLines.map((g, idx) => {
          const match = matches[g.item];

          return (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-white p-4 space-y-1"
            >
              <div className="flex justify-between items-start">
                <span className="font-medium text-slate-900">{g.item}</span>

                {g.price ? (
                  <span className="text-slate-900 font-medium">{g.price}</span>
                ) : (
                  <span className="italic text-slate-900 text-sm">
                    No price detected
                  </span>
                )}
              </div>

              <div className="text-sm text-slate-600">
                Pairing confidence:{" "}
                {g.confidence !== null
                  ? `${Math.round(g.confidence * 100)}%`
                  : "—"}
              </div>

              <div className="text-sm">
                {loading && <span className="text-slate-500">Matching…</span>}

                {!loading && match && (
                  <>
                    {match.match ? (
                      <span className="text-slate-700">
                        Matched:{" "}
                        <strong className="text-slate-900">
                          {match.match}
                        </strong>{" "}
                        ({Math.round(match.score * 100)}%)
                      </span>
                    ) : (
                      <span className="text-red-600 font-medium">
                        No match found
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ----------------------------------------
       * Structured table
       * ---------------------------------------- */}
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border bg-white text-slate-900">
          <table className="w-full text-sm text-slate-900">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-4 py-2 text-left">Product name</th>
                <th className="px-4 py-2 text-right">Price</th>
                <th className="px-4 py-2 text-right">Subtotal</th>
              </tr>
            </thead>

            <tbody className="text-slate-900">
              {rows.map((row, idx) => (
                <tr key={idx} className="border-t">
                  <td className="px-4 py-2">{row.product}</td>
                  <td className="px-4 py-2 text-right">
                    {formatIDR(row.price)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {formatIDR(row.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot className="border-t bg-slate-50 font-semibold">
              <tr>
                <td colSpan={2} className="px-4 py-2 text-right">
                  TOTAL
                </td>
                <td className="px-4 py-2 text-right">{formatIDR(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* ----------------------------------------
         * Copy button (below table)
         * ---------------------------------------- */}
        <div className="flex justify-end">
          <button
            onClick={copyToClipboard}
            className={`
    rounded-lg
    px-4 py-2
    text-sm
    font-medium
    transition
    ${
      copied
        ? "bg-emerald-600 text-white"
        : "bg-indigo-600 text-white hover:bg-indigo-700"
    }
  `}
            disabled={copied}
          >
            {copied ? "✅ Copied" : "📋 Copy table to clipboard"}
          </button>
        </div>
      </div>
    </div>
  );
}
