import PDFDocument from "pdfkit";
import {
  BorderStyle,
  Document,
  ExternalHyperlink,
  Packer,
  Paragraph,
  TextRun,
  type ISectionOptions,
} from "docx";
import {
  educationDateRange,
  externalLinks,
  webHref,
  withPeriod,
  type Resume,
} from "./resume";

const PDF_MARGIN = 39.6; // 0.55 inch
const PDF_BOTTOM = 792 - PDF_MARGIN;
const PDF_BODY_SIZE = 9.5;

export class ResumePageLimitError extends Error {
  constructor(pageCount: number, maxPages: number) {
    super(`Resume has ${pageCount} pages; the limit is ${maxPages}. Shorten this variation or set max-pages if the target allows it.`);
  }
}

/** Plain reading-order representation used to compare generated formats. */
export function resumeTextLines(resume: Resume): string[] {
  const lines = [resume.name];
  const contacts = externalLinks(resume.location, resume.externals);
  if (contacts.length) lines.push(contacts.map(({ text }) => text).join(" | "));

  if (resume.profile) lines.push("SUMMARY", resume.profile.trim());

  if (resume.skills?.length) lines.push("SKILLS", resume.skills.join(", "));

  if (resume.experience?.length) {
    lines.push("WORK EXPERIENCE");
    for (const job of resume.experience) {
      if (job.role) lines.push(job.role);
      lines.push(job.company);
      if (job.dates) lines.push(job.dates);
      if (job.description) lines.push(job.description);
      lines.push(...(job.notes ?? []));
    }
  }

  if (resume.education?.length) {
    lines.push("EDUCATION");
    for (const school of resume.education) {
      if (school.degree) lines.push(school.degree);
      lines.push(school.name);
      const dates = educationDateRange(school);
      if (dates) lines.push(dates);
      lines.push(...(school.notes ?? []));
    }
  }

  if (resume.projects?.length) {
    lines.push("PROJECTS");
    for (const project of resume.projects) {
      lines.push(project.name);
      if (project.context) lines.push(project.context);
      if (project.skills?.length) lines.push(`Skills: ${project.skills.join(", ")}`);
      if (project.url) lines.push(project.url);
      if (project.description) lines.push(withPeriod(project.description));
    }
  }

  return lines;
}

function collectPdf(doc: PDFKit.PDFDocument): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

/** Generate a text-based, one-column PDF using only built-in Helvetica fonts. */
export async function buildResumePdf(resume: Resume): Promise<Uint8Array> {
  const doc = new PDFDocument({
    size: "LETTER",
    margins: { top: PDF_MARGIN, right: PDF_MARGIN, bottom: PDF_MARGIN, left: PDF_MARGIN },
    bufferPages: true,
    info: { Title: `${resume.name} Resume`, Author: resume.name },
  });
  const output = collectPdf(doc);
  const width = doc.page.width - PDF_MARGIN * 2;

  const ensureSpace = (height: number) => {
    if (doc.y + height > PDF_BOTTOM) doc.addPage();
  };
  const body = (text: string, options: PDFKit.Mixins.TextOptions = {}) => {
    doc.font("Helvetica").fontSize(PDF_BODY_SIZE).fillColor("#171717").text(text, {
      width,
      lineGap: 0.5,
      ...options,
    });
  };
  const section = (heading: string) => {
    ensureSpace(30);
    if (doc.y > PDF_MARGIN + 5) doc.moveDown(0.35);
    doc.font("Helvetica-Bold").fontSize(10.2).fillColor("#171717").text(heading);
    const y = doc.y + 0.5;
    doc.moveTo(PDF_MARGIN, y).lineTo(doc.page.width - PDF_MARGIN, y).strokeColor("#777777").stroke();
    doc.y = y + 3;
  };
  const link = (text: string, href: string, continued = false) => {
    doc.font("Helvetica").fontSize(PDF_BODY_SIZE).fillColor("#171717").text(text, {
      width,
      link: href,
      underline: true,
      continued,
      lineGap: 0.5,
    });
  };

  doc.font("Helvetica-Bold").fontSize(20).text(resume.name, { width });
  const contacts = externalLinks(resume.location, resume.externals);
  contacts.forEach((contact, index) => {
    const continued = index < contacts.length - 1;
    if (contact.href) link(contact.text, contact.href, continued);
    else body(contact.text, { continued });
    if (continued) body(" | ", { continued: true });
  });

  if (resume.profile) {
    section("SUMMARY");
    body(resume.profile.trim());
  }

  if (resume.skills?.length) {
    section("SKILLS");
    body(resume.skills.join(", "));
  }

  if (resume.experience?.length) {
    section("WORK EXPERIENCE");
    for (const [index, job] of resume.experience.entries()) {
      ensureSpace(52);
      if (index) doc.moveDown(0.25);
      if (job.role) doc.font("Helvetica-Bold").fontSize(PDF_BODY_SIZE).text(job.role, { width });
      doc.font("Helvetica-Bold").fontSize(PDF_BODY_SIZE).text(job.company, { width });
      if (job.dates) body(job.dates);
      if (job.description) body(job.description);
      for (const note of job.notes ?? []) {
        body(`• ${note}`, { indent: 10, paragraphGap: 0 });
      }
    }
  }

  if (resume.education?.length) {
    section("EDUCATION");
    for (const [index, school] of resume.education.entries()) {
      ensureSpace(48);
      if (index) doc.moveDown(0.25);
      if (school.degree) doc.font("Helvetica-Bold").fontSize(PDF_BODY_SIZE).text(school.degree, { width });
      doc.font("Helvetica-Bold").fontSize(PDF_BODY_SIZE).text(school.name, { width });
      const dates = educationDateRange(school);
      if (dates) body(dates);
      for (const note of school.notes ?? []) body(`• ${note}`, { indent: 10, paragraphGap: 0 });
    }
  }

  if (resume.projects?.length) {
    section("PROJECTS");
    for (const [index, project] of resume.projects.entries()) {
      ensureSpace(48);
      if (index) doc.moveDown(0.2);
      doc.font("Helvetica-Bold").fontSize(PDF_BODY_SIZE).text(project.name, { width });
      if (project.context) body(project.context);
      if (project.skills?.length) body(`Skills: ${project.skills.join(", ")}`);
      if (project.url) link(project.url, webHref(project.url));
      if (project.description) body(withPeriod(project.description));
    }
  }

  const pageCount = doc.bufferedPageRange().count;
  doc.end();
  const result = await output;
  if (pageCount > resume.maxPages) throw new ResumePageLimitError(pageCount, resume.maxPages);
  return result;
}

const text = (value: string, bold = false) => new TextRun({ text: value, bold });
const paragraph = (value: string, style?: string, keepNext = false) =>
  new Paragraph({ children: [text(value)], style, keepNext, keepLines: true });
const bullet = (value: string) =>
  new Paragraph({ children: [text(value)], bullet: { level: 0 }, keepLines: true });

function sectionHeading(value: string): Paragraph {
  return new Paragraph({ children: [text(value, true)], style: "ResumeSection", keepNext: true });
}

/** Generate a DOCX composed only of normal-flow body paragraphs and runs. */
export async function buildResumeDocx(resume: Resume): Promise<Uint8Array> {
  const children: Paragraph[] = [paragraph(resume.name, "ResumeName", true)];
  const contacts = externalLinks(resume.location, resume.externals);
  if (contacts.length) {
    children.push(new Paragraph({
      style: "Contact",
      children: contacts.flatMap((contact, index) => [
        ...(index ? [text(" | ")] : []),
        contact.href
          ? new ExternalHyperlink({ children: [new TextRun({ text: contact.text, style: "Hyperlink" })], link: contact.href })
          : text(contact.text),
      ]),
      keepNext: true,
      keepLines: true,
    }));
  }

  if (resume.profile) children.push(sectionHeading("SUMMARY"), paragraph(resume.profile.trim()));

  if (resume.skills?.length) children.push(sectionHeading("SKILLS"), paragraph(resume.skills.join(", ")));

  if (resume.experience?.length) {
    children.push(sectionHeading("WORK EXPERIENCE"));
    for (const job of resume.experience) {
      if (job.role) children.push(paragraph(job.role, "EntryTitle", true));
      children.push(paragraph(job.company, "EntryOrganization", true));
      if (job.dates) children.push(paragraph(job.dates, "EntryDetail", true));
      if (job.description) children.push(paragraph(job.description, "EntryDetail", !(job.notes?.length)));
      children.push(...(job.notes ?? []).map(bullet));
    }
  }

  if (resume.education?.length) {
    children.push(sectionHeading("EDUCATION"));
    for (const school of resume.education) {
      if (school.degree) children.push(paragraph(school.degree, "EntryTitle", true));
      children.push(paragraph(school.name, "EntryOrganization", true));
      const dates = educationDateRange(school);
      if (dates) children.push(paragraph(dates, "EntryDetail", !(school.notes?.length)));
      children.push(...(school.notes ?? []).map(bullet));
    }
  }

  if (resume.projects?.length) {
    children.push(sectionHeading("PROJECTS"));
    for (const project of resume.projects) {
      children.push(paragraph(project.name, "EntryTitle", true));
      if (project.context) children.push(paragraph(project.context, "EntryDetail", true));
      if (project.skills?.length) children.push(paragraph(`Skills: ${project.skills.join(", ")}`, "EntryDetail", true));
      if (project.url) {
        children.push(new Paragraph({
          children: [new ExternalHyperlink({
            children: [new TextRun({ text: project.url, style: "Hyperlink" })],
            link: webHref(project.url),
          })],
          keepNext: true,
          keepLines: true,
        }));
      }
      if (project.description) children.push(paragraph(withPeriod(project.description)));
    }
  }

  const section: ISectionOptions = {
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 792, right: 792, bottom: 792, left: 792 },
      },
    },
    children,
  };
  const document = new Document({
    creator: resume.name,
    title: `${resume.name} Resume`,
    styles: {
      default: {
        document: { run: { font: "Arial", size: 19 }, paragraph: { spacing: { after: 20, line: 228 } } },
      },
      paragraphStyles: [
        { id: "ResumeName", name: "Resume Name", basedOn: "Normal", run: { bold: true, size: 40 }, paragraph: { spacing: { after: 40 }, keepNext: true } },
        { id: "Contact", name: "Contact", basedOn: "Normal", run: { color: "3F3F3F", size: 18 }, paragraph: { spacing: { after: 60 }, keepNext: true } },
        { id: "ResumeSection", name: "Resume Section", basedOn: "Normal", run: { bold: true, size: 20 }, paragraph: { spacing: { before: 80, after: 40 }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "777777" } }, keepNext: true } },
        { id: "EntryTitle", name: "Entry Title", basedOn: "Normal", run: { bold: true }, paragraph: { spacing: { before: 40, after: 0 }, keepNext: true } },
        { id: "EntryOrganization", name: "Entry Organization", basedOn: "Normal", run: { bold: true }, paragraph: { spacing: { after: 0 }, keepNext: true } },
        { id: "EntryDetail", name: "Entry Detail", basedOn: "Normal", run: { color: "3F3F3F" }, paragraph: { spacing: { after: 10 }, keepNext: true } },
      ],
    },
    sections: [section],
  });

  return Packer.toBuffer(document);
}
