import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { load } from "js-yaml";
import type { Resume } from "./resume";

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase, hyphen-separated ID");
const text = z.string().trim().min(1);
const selection = z.object({ ref: id, notes: z.array(id).default([]) }).strict();
const variationSchema = z.object({
  bio: text.optional(),
  "max-pages": z.number().int().positive().default(1),
  skills: z.array(id).default([]),
  education: z.array(selection).default([]),
  experience: z.array(selection).default([]),
  projects: z.array(id).default([]),
}).strict();

const contactSchema = z.object({
  name: text,
  location: text.optional(),
  externals: z.object({
    phone: text.optional(),
    email: text.optional(),
    site: text.optional(),
    linkedin: text.optional(),
  }).strict().optional(),
}).strict();

const notesSchema = z.record(id, z.union([
  text,
  z.object({ "variant-of": id, text }).strict(),
])).default({});
const educationSchema = z.object({
  name: text,
  degree: text.optional(),
  start: text.optional(),
  end: text.optional(),
  expected: z.boolean().optional(),
  notes: notesSchema,
}).strict();
const experienceSchema = z.object({
  company: text,
  role: text.optional(),
  description: text.optional(),
  dates: text.optional(),
  notes: notesSchema,
}).strict();
const projectSchema = z.object({
  name: text,
  context: text.optional(),
  skills: z.array(text).optional(),
  url: text.optional(),
  description: text.optional(),
}).strict();

function readYaml<Schema extends z.ZodTypeAny>(path: string, schema: Schema): z.output<Schema> {
  try {
    return schema.parse(load(readFileSync(path, "utf8")));
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : error}`, { cause: error });
  }
}

function assertUnique(keys: string[], context: string) {
  const seen = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) throw new Error(`${context}: duplicate reference '${key}'`);
    seen.add(key);
  }
}

function lookup<Value>(catalog: Record<string, Value>, key: string, context: string): Value {
  if (!Object.hasOwn(catalog, key)) throw new Error(`${context}: unknown reference '${key}'`);
  return catalog[key];
}

function selectNotes(notes: z.output<typeof notesSchema>, keys: string[], path: string) {
  for (const [key, note] of Object.entries(notes)) {
    if (typeof note === "string") continue;
    const original = lookup(notes, note["variant-of"], `${path}: notes.${key}.variant-of`);
    if (typeof original !== "string") {
      throw new Error(`${path}: notes.${key}.variant-of must reference an original note`);
    }
  }

  const selected = keys.map((key) => ({ key, note: lookup(notes, key, `${path}: notes`) }));
  assertUnique(selected.map(({ key, note }) => typeof note === "string" ? key : note["variant-of"]), path);
  return selected.map(({ note }) => typeof note === "string" ? note : note.text);
}

export function loadResume(directory: string, slug = "default"): Resume {
  const variation = readYaml(join(directory, "variations", `${id.parse(slug)}.yaml`), variationSchema);
  const context = `variations/${slug}.yaml`;
  const contact = readYaml(join(directory, "contact.yaml"), contactSchema);
  const skills = readYaml(join(directory, "skills.yaml"), z.record(id, text));

  assertUnique(variation.skills, `${context}: skills`);
  assertUnique(variation.education.map(({ ref }) => ref), `${context}: education`);
  assertUnique(variation.experience.map(({ ref }) => ref), `${context}: experience`);
  assertUnique(variation.projects, `${context}: projects`);

  return {
    ...contact,
    profile: variation.bio,
    maxPages: variation["max-pages"],
    skills: variation.skills.map((key) => lookup(skills, key, `${context}: skills`)),
    education: variation.education.map(({ ref, notes: keys }) => {
      const path = join(directory, "education", `${ref}.yaml`);
      const { notes, ...entry } = readYaml(path, educationSchema);
      return { ...entry, notes: selectNotes(notes, keys, path) };
    }),
    experience: variation.experience.map(({ ref, notes: keys }) => {
      const path = join(directory, "experience", `${ref}.yaml`);
      const { notes, ...entry } = readYaml(path, experienceSchema);
      return { ...entry, notes: selectNotes(notes, keys, path) };
    }),
    projects: variation.projects.map((ref) =>
      readYaml(join(directory, "projects", `${ref}.yaml`), projectSchema)),
  };
}
