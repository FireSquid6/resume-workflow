# Resume catalog

Run commands from the repository root. `examples/resume/` is a fictional, read-only example. Real applicant data belongs in the ignored `workspace/resume/` tree. A catalog keeps facts in one place; each variation chooses the facts to show without copying or changing the originals.

| File in `workspace/resume/` | Fields |
| --- | --- |
| `contact.yaml` | Required `name`; optional `location` and `externals` (`phone`, `email`, `site`, `linkedin`). The `site` can be any public portfolio or professional link. |
| `skills.yaml` | Maps IDs to readable names. Use `{}` if there are none. |
| `experience/<id>.yaml` | Required `company` (employer, client, or volunteer organization); optional `role`, `dates`, `description`, `notes`. |
| `education/<id>.yaml` | Required `name` (school or issuer); optional `degree` (degree, course, license, or certification), `start`, `end`, `expected` (`true` for expected completion), `notes`. |
| `projects/<id>.yaml` | Required `name`; optional `context`, `description`, `skills` (literal names), `url`. Useful for community, portfolio, or independent work; not required. |
| `variations/<slug>.yaml` | Optional `bio`, `skills`, `experience`, `education`, `projects`, and `max-pages` (positive integer, default `1`). Start with `default.yaml` for the baseline. |

Use lowercase hyphen-separated IDs. Quote dates, phone numbers, and any value YAML would otherwise read as a number or date. Omit unused sections, fields, and placeholders. List order determines display order within a section. This template places experience before education. One entry per role makes promotions easy to represent accurately. Put credentials under education and volunteer roles under experience rather than implying they're paid work.

```yaml
# variations/library-services-assistant.yaml
bio: Library services assistant with experience supporting patrons and coordinating programs.
skills: [patron-support, program-coordination]
experience:
  - ref: maple-branch
    notes: [public-service, events-tailored]
education:
  - ref: community-college
projects: [seed-library]
```

A `notes` mapping in the referenced experience or education file stores reusable bullets. A selection with no `notes` shows no bullets. Add a keyed alternate to tailor wording without changing the underlying claim:

```yaml
notes:
  events: Scheduled monthly reading groups and prepared activities for families.
  events-tailored:
    variant-of: events
    text: Coordinated monthly family reading groups, from scheduling to activity preparation.
```

Select only one wording for a claim. `variant-of` must reference an original note in the same entry. The tool rejects unknown and duplicate references; it can't verify whether the words are true. See the [fictional files](../examples/resume/) for a complete baseline and targeted version.

Use `bun run check:resume <slug>` to check without saving files and `bun run export:resume <slug>` to save checked PDF and DOCX files in a fresh output folder. Omit the slug to use `default`. Neither command publishes or uploads anything.
