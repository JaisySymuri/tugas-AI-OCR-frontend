"use client";

import React, { useState, ChangeEvent, FormEvent } from "react";

import ImageCropper from "@/components/ImageCropper";
import LineInspector from "@/components/LineInspector";

import { groupLinesBBox } from "@/lib/receipt/lineGrouperBBox";
import { runOCR } from "@/lib/ocr/runOCR";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

type PreviewItem = {
  file: File;
  name: string;
  previewUrl: string;
};

const HomePage: React.FC = () => {
  const [previews, setPreviews] = useState<PreviewItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null);
  const [isProcessingOCR, setIsProcessingOCR] = useState(false);

  const [groupedLines, setGroupedLines] = useState<any[]>([]);

  /* ----------------------------------------
   * Explicit OCR runner (NO useEffect)
   * ---------------------------------------- */
  async function runScan(blob: Blob) {
    console.log("🚀 runScan called with blob:", blob);
    setIsProcessingOCR(true);
    setGroupedLines([]); // reset previous results

    try {
      const ocrLines = await runOCR(blob);
      console.log("OCR lines:", ocrLines);

      const grouped = groupLinesBBox(ocrLines);
      console.log("Grouped lines:", grouped);

      setGroupedLines(grouped);
    } catch (err) {
      console.error("OCR failed:", err);
      setError("OCR processing failed. Please try again.");
    } finally {
      setIsProcessingOCR(false);
    }
  }

  /* ----------------------------------------
   * File handling
   * ---------------------------------------- */
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;

    setError(null);
    setCroppedBlob(null);
    setGroupedLines([]);

    if (!fileList || fileList.length === 0) {
      setPreviews([]);
      return;
    }

    const selectedFiles = Array.from(fileList);
    const validFiles: File[] = [];
    const errors: string[] = [];

    selectedFiles.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        errors.push(`"${file.name}" is larger than 5 MB.`);
        return;
      }
      if (!file.type.startsWith("image/")) {
        errors.push(`"${file.name}" is not an image file.`);
        return;
      }
      validFiles.push(file);
    });

    if (!validFiles.length) {
      setPreviews([]);
      setError(errors.join(" "));
      return;
    }

    if (errors.length) {
      setError(errors.join(" "));
    }

    const newPreviews: PreviewItem[] = [];

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        newPreviews.push({
          file,
          name: file.name,
          previewUrl: reader.result as string,
        });

        if (newPreviews.length === validFiles.length) {
          setPreviews(newPreviews);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  /* ----------------------------------------
   * Upload (optional, unchanged)
   * ---------------------------------------- */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-lg p-6 space-y-6">
        <h1 className="text-3xl font-semibold text-slate-900 text-center">
          Receipt OCR Demo
        </h1>

        {/* Upload */}
        {!croppedBlob && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label
              htmlFor="images"
              className="
                flex flex-col items-center justify-center
                w-full rounded-xl border-2 border-dashed
                border-slate-300 bg-slate-50
                px-6 py-10 cursor-pointer
                hover:border-slate-400 hover:bg-slate-100 transition
              "
            >
              <span className="text-base font-medium text-slate-800">
                Upload receipt image
              </span>

              <input
                id="images"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}
          </form>
        )}

        {/* Cropper */}
        {previews.length > 0 && !croppedBlob && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">
                Step 2: Crop receipt
              </h2>
              <span className="text-sm text-slate-500">
                Drag & resize the box
              </span>
            </div>

            <div className="rounded-xl border bg-white p-4">
              <ImageCropper
                imageUrl={previews[0].previewUrl}
                onCropComplete={(blob) => {
                  console.log("🟢 onCropComplete fired", blob);
                  setCroppedBlob(blob);
                  runScan(blob); // 🔥 OCR happens HERE
                }}
              />
            </div>
          </div>
        )}

        {/* OCR Loading */}
        {isProcessingOCR && (
          <p className="text-center text-sm text-slate-600">
            Running OCR…
          </p>
        )}

        {/* Empty state */}
        {!isProcessingOCR && croppedBlob && groupedLines.length === 0 && (
          <p className="text-center text-sm text-slate-500">
            No receipt lines detected. Try cropping only the item list area.
          </p>
        )}

        {/* Line Inspector */}
        {!isProcessingOCR && groupedLines.length > 0 && (
          <LineInspector groupedLines={groupedLines} />
        )}
      </div>
    </main>
  );
};

export default HomePage;
