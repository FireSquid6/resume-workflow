import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadResume } from "../src/resume-catalog";

const [command, ...args] = process.argv.slice(2);

try {
  if (command === "init" && args.length === 0) {
    await mkdir("workspace", { mode: 0o700 }).catch((error) => {
      if (error.code === "EEXIST") throw new Error("workspace/ already exists; nothing was changed.");
      throw error;
    });
    for (const folder of ["education", "experience", "projects", "variations"]) {
      await mkdir(join("workspace/resume", folder), { recursive: true, mode: 0o700 });
    }
    await writeFile("workspace/resume/skills.yaml", "{}\n", { mode: 0o600, flag: "wx" });
    console.log("Created workspace/resume/. Use the set-up-resume skill to add your facts.");
  } else if (command === "check" || command === "export") {
    const example = args[0] === "--example";
    if (example) args.shift();
    if (args.length > 1) throw new Error("Expected at most one resume variation ID.");
    const slug = args[0] ?? "default";
    const resume = loadResume(example ? "examples/resume" : "workspace/resume", slug);
    const { verifiedExports } = await import("../src/validate-export");
    const { pdf, docx, pageCount } = await verifiedExports(resume);
    if (command === "export") {
      await mkdir("output", { mode: 0o700, recursive: true });
      const folder = await mkdtemp(join("output", `${slug}-`));
      try {
        await writeFile(join(folder, "resume.pdf"), pdf, { mode: 0o600 });
        await writeFile(join(folder, "resume.docx"), docx, { mode: 0o600 });
      } catch (error) {
        await rm(folder, { recursive: true, force: true });
        throw error;
      }
      console.log(`Exports: ${join(folder, "resume.pdf")} and ${join(folder, "resume.docx")}`);
    }
    console.log(`Validated '${slug}': references resolved, PDF has ${pageCount} page(s), and PDF/DOCX text order checked.`);
  } else {
    throw new Error("Use bun run init:resume, or bun run {check:resume|export:resume} [--example] [slug].");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
