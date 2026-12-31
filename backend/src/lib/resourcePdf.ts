import { createHash } from "node:crypto";
import sharp from "sharp";

async function initPdfium() {
  const { PDFiumLibrary } = await import("@hyzyla/pdfium/inline");
  return PDFiumLibrary.init({ disableBase64Warning: true });
}
let engine: ReturnType<typeof initPdfium> | undefined;
async function openPdf(bytes: Uint8Array) {
  engine ??= initPdfium().catch((error) => {
    engine = undefined;
    throw error;
  });
  const library = await engine;
  return library.loadDocument(bytes);
}

export async function isReadablePdf(bytes: Uint8Array) {
  const doc = await openPdf(bytes).catch(() => null);
  if (!doc) return false;
  try {
    return doc.getPageCount() > 0;
  } finally {
    doc.destroy();
  }
}

// Stroke lettering keeps the stamp legible on servers without installed fonts.
const strokes: Record<string, string> = {
  S: "M7 0H0V5H7V10H0",
  U: "M0 0V10H7V0",
  V: "M0 0L3.5 10L7 0",
  A: "M0 10L3.5 0L7 10M2 6H5",
  K: "M0 0V10M7 0L0 5L7 10",
  T: "M0 0H7M3.5 0V10",
  0: "M0 0H7V10H0ZM0 10L7 0",
  1: "M1 3L4 0V10M1 10H7",
  2: "M0 0H7V5H0V10H7",
  3: "M0 0H7V10H0M1 5H7",
  4: "M0 0V6H7M6 0V10",
  5: "M7 0H0V5H7V10H0",
  6: "M7 0H0V10H7V5H0",
  7: "M0 0H7L3 10",
  8: "M0 0H7V10H0ZM0 5H7",
  9: "M7 5H0V0H7V10H0",
};
function watermark(userId: string, width: number, height: number) {
  const digest = createHash("sha256").update(userId).digest();
  const code = String(digest.readUInt32BE() % 100_000_000).padStart(8, "0");
  const paths = Array.from("SUVAKTA " + code, (char, i) =>
    char === " " ? "" : `<path transform="translate(${i * 11} 0)" d="${strokes[char]}"/>`,
  ).join("");
  const tile = Math.min(460, width, height);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tile}" height="${Math.max(1, Math.floor(tile * 0.55))}" viewBox="0 0 300 165">
    <defs><g id="mark" fill="none" stroke-linejoin="round" stroke-linecap="round" transform="translate(64 77) rotate(-26 86 5)">${paths}</g></defs>
    <use href="#mark" stroke="white" stroke-width="3" opacity=".19"/>
    <use href="#mark" stroke="#0b4044" stroke-width="1.5" opacity=".17"/>
  </svg>`;
  return { input: Buffer.from(svg), tile: true };
}

export async function renderResourcePage(bytes: Uint8Array, number: number, userId: string) {
  const doc = await openPdf(bytes);
  try {
    const count = doc.getPageCount();
    if (!Number.isInteger(number) || number < 1 || number > count) return null;
    const page = doc.getPage(number - 1);
    const { originalWidth, originalHeight } = page.getOriginalSize();
    if (![originalWidth, originalHeight].every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error("Invalid page size");
    }
    const scale = 1920 / Math.max(originalWidth, originalHeight);
    const { data, width, height } = await page.render({
      width: Math.max(1, Math.round(originalWidth * scale)),
      height: Math.max(1, Math.round(originalHeight * scale)),
      colorSpace: "RGBA",
      render: "bitmap",
    });
    const image = await sharp(data, { raw: { width, height, channels: 4 } })
      .composite([watermark(userId, width, height)])
      .webp({ quality: 86 })
      .toBuffer();
    return { count, image };
  } finally {
    // PDFium also closes the document's open pages.
    doc.destroy();
  }
}
