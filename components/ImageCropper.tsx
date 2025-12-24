"use client";

import React, { useState, useRef } from "react";
import ReactCrop, { Crop, PixelCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";

type Props = {
  imageUrl: string;
  onCropComplete: (blob: Blob) => void;
};

export default function ImageCropper({ imageUrl, onCropComplete }: Props) {
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [crop, setCrop] = useState<Crop>({
    unit: "px",
    x: 40,
    y: 120,
    width: 300,
    height: 300,
  });

  const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);

  async function handleCrop() {
    console.log("🟡 Crop button clicked");

    if (!completedCrop) {
      console.warn("❌ completedCrop is null");
      return;
    }

    if (!imgRef.current) {
      console.warn("❌ imgRef is null");
      return;
    }

    const blob = await createCroppedImage(imgRef.current, completedCrop);

    console.log("🟢 Cropped blob created:", blob);

    onCropComplete(blob);
  }

  const isCropValid =
    completedCrop && completedCrop.width > 50 && completedCrop.height > 50;

  console.log("ImageCropper rendered");

  return (
    <div className="relative">
      {/* Crop area */}
      <ReactCrop
        crop={crop}
        onChange={(c) => setCrop(c)}
        onComplete={(c) => setCompletedCrop(c)}
      >
        <img
          ref={imgRef}
          src={imageUrl}
          alt="Crop source"
          className="max-w-full rounded-lg"
        />
      </ReactCrop>

      {/* Helper text */}
      <p className="mt-2 text-center text-sm text-slate-500">
        Crop only the <b>item list area</b> for better OCR accuracy
      </p>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 mt-4 bg-white pt-3">
        <button
          onClick={handleCrop}
          disabled={!isCropValid}
          className={`
            w-full rounded-xl py-3 text-lg font-semibold shadow-md transition
            ${
              isCropValid
                ? "bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800"
                : "bg-slate-300 text-slate-500 cursor-not-allowed"
            }
          `}
        >
          ✂️ Crop & Run OCR
        </button>
      </div>
    </div>
  );
}

/* ----------------------------------------
 * Canvas crop helper
 * ---------------------------------------- */
async function createCroppedImage(
  image: HTMLImageElement,
  crop: PixelCrop
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;

  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;

  canvas.width = crop.width;
  canvas.height = crop.height;

  ctx.drawImage(
    image,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    crop.width,
    crop.height
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), "image/png");
  });
}
