# Resume Workflow

Use your own facts to make a resume for a specific job, export it as PDF and Word, and get help with the application. The example is for library services; the same workflow works for roles in trades, education, healthcare, retail, technology, and other fields. No website, deployment, browser extension, or GitHub account is needed to use it.

## Start with your agent

Download or clone this repository, then open the folder in an agent that can edit local files and run commands. Ask:

> Read `AGENTS.md` and use the `set-up-resume` skill. I'll give you my current resume. Keep my information local, ask about anything unclear, and export a baseline PDF and Word document for me to review.

For a specific job:

> Use `tailor-resume` with this job posting. Tell me which requirements my experience supports and which it doesn't. Give me the PDF and Word files. Don't upload or apply.

When ready, ask `apply-for-job` to prepare that named application or walk you through it. Sending it is a separate decision. If your agent doesn't auto-discover `.agents/skills/`, point it at the skill's `SKILL.md` file or ask it to read `AGENTS.md`. You can also follow the guides without an agent.

## Local tools

Install [Bun](https://bun.sh/docs/installation) (or enter `nix develop` on a Nix system). From the repository folder:

```sh
bun install --frozen-lockfile
bun run export:resume --example library-services-assistant
```

This exports a fictional, targeted example. No personal workspace or account is needed to try it. Once ready for your own data, use `bun run init:resume` once and follow the [catalog guide](docs/catalog.md) or ask the setup skill to do it for you.

| Command | What it does |
| --- | --- |
| `bun run init:resume` | Creates a blank local `workspace/`; refuses to overwrite an existing one. |
| `bun run check:resume <slug>` | Checks references, PDF page count, and text order in both formats without saving files. |
| `bun run export:resume <slug>` | Runs those checks and writes `resume.pdf` and `resume.docx` to a fresh folder under `output/`. |
| `bun test` | Tests the catalog and exporter with fictional data. |

Omit `<slug>` for the baseline `default` variation. See the [review and application checklist](docs/review-and-apply.md) before sharing a file. This is a US Letter, one-column resume template with a one-page default, not a full academic CV, a portal parser, or a guarantee of applicant tracking system (ATS) results. The posting's instructions take precedence.

## Your data

`workspace/` and `output/` are Git-ignored. Don't force-add them, publish exports, or work in a shared folder. The tools generate files locally and never submit applications. An agent may send the files it reads to its model provider; use an agent and settings you trust with your information. For browser-assisted applications, the agent uses only a browser you authorize, or hands back the files for you to apply yourself.
