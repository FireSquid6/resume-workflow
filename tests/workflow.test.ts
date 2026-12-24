import { expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadResume } from "../src/resume-catalog";
import { verifiedExports } from "../src/validate-export";

const examples = fileURLToPath(new URL("../examples/resume", import.meta.url));
const script = fileURLToPath(new URL("../scripts/resume.ts", import.meta.url));

test("the tailored non-tech example selects alternate wording without changing the baseline", async () => {
  const tailored = loadResume(examples, "library-services-assistant");
  expect(tailored.skills).toEqual(["Patron support", "Program coordination", "Scheduling"]);
  expect(tailored.experience?.[0]?.notes).toContain("Coordinated monthly family reading groups, from scheduling to activity preparation.");
  expect(loadResume(examples).experience?.[0]?.notes).toContain("Scheduled monthly reading groups and prepared activities for families.");
  expect(loadResume(examples).profile).toBeUndefined();
  const { pdf, docx, pageCount } = await verifiedExports(tailored);
  expect(Buffer.from(pdf.subarray(0, 5)).toString()).toBe("%PDF-");
  expect(Buffer.from(docx.subarray(0, 2)).toString()).toBe("PK");
  expect(pageCount).toBe(1);
});

test("bad references, traversal, duplicate claim wording, and invalid limits fail", () => {
  const directory = mkdtempSync(join(tmpdir(), "resume-catalog-"));
  try {
    cpSync(examples, directory, { recursive: true });
    const path = join(directory, "variations/bad.yaml");
    writeFileSync(path, "skills: [unknown]\n");
    expect(() => loadResume(directory, "bad")).toThrow("unknown reference 'unknown'");
    expect(() => loadResume(directory, "../contact")).toThrow("lowercase, hyphen-separated ID");
    writeFileSync(path, "experience: [{ ref: maple-branch, notes: [events, events-tailored] }]\n");
    expect(() => loadResume(directory, "bad")).toThrow("duplicate reference 'events'");
    writeFileSync(path, "max-pages: 0\n");
    expect(() => loadResume(directory, "bad")).toThrow("max-pages");
  } finally {
    rmSync(directory, { force: true, recursive: true });
  }
});

test("long resumes need a higher page limit and keep their reading order", async () => {
  const resume = loadResume(examples);
  resume.experience = Array.from({ length: 14 }, (_, index) => ({
    ...resume.experience?.[0],
    company: `Exampleville Library, Branch ${index + 1}`,
  }));
  await expect(verifiedExports(resume)).rejects.toThrow("the limit is 1");
  const { pageCount } = await verifiedExports({ ...resume, maxPages: 3 });
  expect(pageCount).toBeGreaterThan(1);
});

test("unsupported PDF text fails validation instead of silently replacing the applicant's name", async () => {
  await expect(verifiedExports({ ...loadResume(examples), name: "李 Example" })).rejects.toThrow("PDF text is missing or out of order");
});

test("init preserves existing applicant data and a failed export leaves no files", () => {
  const cwd = mkdtempSync(join(tmpdir(), "resume-workspace-"));
  const run = (command: string) => Bun.spawnSync([process.execPath, script, command], { cwd });
  try {
    expect(run("init").exitCode).toBe(0);
    const skills = join(cwd, "workspace/resume/skills.yaml");
    writeFileSync(skills, "scheduling: Scheduling\n");
    expect(run("init").exitCode).toBe(1);
    expect(readFileSync(skills, "utf8")).toBe("scheduling: Scheduling\n");
    expect(run("export").exitCode).toBe(1);
    expect(readdirSync(cwd)).toEqual(["workspace"]);
    cpSync(examples, join(cwd, "workspace/resume"), { recursive: true });
    expect(run("check").exitCode).toBe(0);
    expect(readdirSync(cwd)).toEqual(["workspace"]);
    const exported = run("export");
    expect(exported.exitCode, exported.stderr.toString()).toBe(0);
    const folders = readdirSync(join(cwd, "output"));
    expect(folders).toHaveLength(1);
    expect(readdirSync(join(cwd, "output", folders[0])).sort()).toEqual(["resume.docx", "resume.pdf"]);
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
});
