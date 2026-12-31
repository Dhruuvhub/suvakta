import assert from "node:assert/strict";
import test from "node:test";
import { isReadablePdf, renderResourcePage } from "../src/lib/resourcePdf";

// A blank page makes the viewer stamp the only difference between renders.
function blankPdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >> >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = ["0000000000 65535 f "];
  objects.forEach((object, index) => {
    offsets.push(String(pdf.length).padStart(10, "0") + " 00000 n ");
    pdf += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
  });
  const start = pdf.length;
  pdf += "xref\n0 4\n" + offsets.join("\n") + "\n";
  pdf += "trailer\n<< /Root 1 0 R /Size 4 >>\nstartxref\n" + start + "\n%%EOF\n";
  return Buffer.from(pdf);
}

test("rejects malformed PDFs and requests beyond the document", async () => {
  assert.equal(await isReadablePdf(Buffer.from("%PDF-1.4\nstartxref\n15\n%%EOF")), false);
  const pdf = blankPdf();
  assert.equal(await isReadablePdf(pdf), true);
  assert.equal(await renderResourcePage(pdf, 0, "member"), null);
  assert.equal(await renderResourcePage(pdf, 2, "member"), null);
});

test("returns a different watermarked WebP for each reader", async () => {
  const pdf = blankPdf();
  const [first, second] = await Promise.all([
    renderResourcePage(pdf, 1, "member"),
    renderResourcePage(pdf, 1, "admin"),
  ]);
  assert.ok(first && second);
  assert.equal(first.count, 1);
  assert.equal(first.image.toString("ascii", 8, 12), "WEBP");
  assert.equal(first.image.includes("%PDF-"), false);
  assert.equal(first.image.equals(second.image), false);
});
