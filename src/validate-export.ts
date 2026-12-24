import { fileURLToPath } from "node:url";
import mammoth from "mammoth";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildResumeDocx, buildResumePdf, resumeTextLines } from "./resume-export";
import type { Resume } from "./resume";

const standardFontDataUrl = fileURLToPath(new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url));
const normalize = (value: string) => value.normalize("NFC").replace(/\s+/g, " ").trim();

function assertReadingOrder(format: string, extracted: string, expected: string[]) {
  const content = normalize(extracted);
  let cursor = 0;
  for (const line of expected) {
    const sought = normalize(line);
    const found = content.indexOf(sought, cursor);
    if (found < 0) throw new Error(`${format} text is missing or out of order: ${line}`);
    cursor = found + sought.length;
  }
}

export async function verifiedExports(resume: Resume) {
  const pdf = await buildResumePdf(resume);
  const docx = await buildResumeDocx(resume);
  const task = getDocument({ data: Uint8Array.from(pdf), disableFontFace: true, standardFontDataUrl });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      const { items } = await (await document.getPage(number)).getTextContent();
      pages.push(items.map((item) => "str" in item ? item.str : "").join(" "));
    }
    const expected = resumeTextLines(resume);
    assertReadingOrder("PDF", pages.join("\n"), expected);
    assertReadingOrder("DOCX", (await mammoth.extractRawText({ buffer: Buffer.from(docx) })).value, expected);
    return { pdf, docx, pageCount: document.numPages };
  } finally {
    await task.destroy();
  }
}
