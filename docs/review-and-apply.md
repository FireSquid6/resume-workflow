# Review and apply

1. Open the PDF and DOCX in a PDF viewer and Word or LibreOffice. Look for missing characters, bad line breaks, clipped text, dangling headings, and unexpected pages. Confirm names, dates, credentials, links, and the job being targeted. The tool checks extracted text and PDF page count; DOCX pagination can differ. The built-in PDF font has limited character coverage: if extraction fails for a name or script, preserve the spelling and use a local document editor with suitable fonts instead. Recheck that export before sharing.
2. Follow the employer's stated file type, count, and size limits. If a portal wants one PDF with a cover letter, combine the approved PDFs locally in a PDF editor and review the combined file. Upload only the intended file, in the authorized portal. If it prefills profile fields from the resume, check dates, employer names, titles, education, contact details, and every required field. Local extraction cannot predict a portal's parser, ranking, or screening decisions.
3. Use an agent's existing, applicant-authorized browser tool on the official employer portal (a terminal browser, regular browser integration, or supervised browser all work). No browser integration is required to use the resume tools. Without one, provide the user a draft and a review checklist for manual entry. Never test with fake submissions or borrow someone else's portal session.
4. Review the complete application and obtain explicit permission for this specific submission. Record a submitted state only after seeing an employer receipt, application ID, or confirmed portal status. If the portal requires the applicant to certify or submit personally, hand it back to them.

## Local tracker

Use `workspace/applications.md`. Add only details needed for follow-up, not form answers, credentials, or links with private session parameters. Example header:

```markdown
| Employer | Role / requisition | Date | Portal | Status | Confirmation / next step |
| --- | --- | --- | --- | --- | --- |
```

Use `draft`, `handed off`, `blocked`, `unconfirmed`, or `submitted`. A confirmation date and receipt ID or portal status is sufficient for submitted rows. Check the portal before retrying an unconfirmed submission.

## Optional private answers

If the applicant wants reusable low-risk answers (for example, notice period or location preferences), keep only explicitly confirmed values in `workspace/applicant-defaults.md`. Confirm they're current and actually answer the form's question. Restrict file access to the applicant (e.g. `chmod 600 workspace/applicant-defaults.md` on Unix). Don't store passwords, codes, identity numbers, tax details, signatures, or consent decisions. Git ignores `workspace/` and `output/`, but Git ignore is not encryption or a permissions system. Keep originals, job notes, screenshots, and portal receipts out of public repositories and shared folders.
