import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    // Client will send many "files" fields
    const fileEntries = formData.getAll("files");

    const files = fileEntries.filter(
      (entry): entry is File => entry instanceof File
    );

    if (!files.length) {
      return NextResponse.json(
        { error: "No files uploaded" },
        { status: 400 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const urls: string[] = [];

    for (const file of files) {
      // Server-side type check
      if (!file.type.startsWith("image/")) {
        return NextResponse.json(
          { error: `File "${file.name}" is not an image` },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const safeFileName = file.name.replace(/\s+/g, "_");
      const fileName = `${Date.now()}-${Math.random()
        .toString(16)
        .slice(2)}-${safeFileName}`;
      const filePath = path.join(uploadsDir, fileName);

      await writeFile(filePath, buffer);

      const publicUrl = `/uploads/${fileName}`;
      urls.push(publicUrl);
    }

    return NextResponse.json({
      message: "Files uploaded successfully",
      urls,
    });
  } catch (err) {
    console.error("Error uploading files:", err);
    return NextResponse.json(
      { error: "Something went wrong while uploading the files" },
      { status: 500 }
    );
  }
}
