import { PDFDocument } from "pdf-lib";

export async function pageCount(buf: Buffer): Promise<number> {
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function splitToBase64(buf: Buffer): Promise<string[]> {
  const src = await PDFDocument.load(buf, { ignoreEncryption: true });
  const n = src.getPageCount();
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const doc = await PDFDocument.create();
    const [pg] = await doc.copyPages(src, [i]);
    doc.addPage(pg);
    const bytes = await doc.save();
    out.push(Buffer.from(bytes).toString("base64"));
  }
  return out;
}
