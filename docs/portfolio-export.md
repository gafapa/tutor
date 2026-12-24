# Local portfolio export

Version 0.24.0 includes **Exportar portfolio** in the selected subject's portfolio. This preceding development increment is now qualified in the portable; it was not included in the 0.23.1 ZIP.

The export contains every portfolio entry in that subject, including entries hidden by the current search. The confirmation explains this scope. HTML provides an offline, printable reading document; the browser's print dialog can save it as PDF. JSON provides the same complete entry content and linked educational evidence in a versioned `tutor-portfolio` document.

Exports preserve titles, dates, entry types, automatic/personal origin, complete work text, reflections, concept names and linked exercise statements, answers, feedback, result, help counts and duration. Shared evidence is stored once in JSON and shown beside each relevant work in HTML. Missing evidence is identified explicitly. Retained Moodle-practice provenance includes instructions and published feedback. Its displayed address excludes credentials, query parameters and fragments.

Only linked evidence from the selected subject is included. Settings, account configuration, credentials, unrelated subjects, conversations, material originals and file attachments are excluded. This document is a readable selection, not an importable full-workspace backup. Student-entered content is exported as written and may itself contain personal information; the student decides where to save or share it.

HTML escapes all text, blocks scripts and remote resources through a content security policy, and uses no external assets. Exporting neither changes learning evidence/mastery nor contacts Moodle. An active mock exam blocks exports. If the selected educational content changes while the native save dialog is open, export fails before writing and asks the student to try again. Canceling creates no file.

Verification uses `tests/portfolio-export.test.ts` for subject isolation, complete text, escaped markup, provenance sanitization and unchanged data. `npm run test:portfolio:export` exercises the desktop UI, HTML/JSON file contents, a filtered list, dialog cancellation, changed-content rejection and offline rendering. The 0.24 release verifier also passed this workflow with `--packaged`. These synthetic checks do not qualify another Windows computer. Further full-history export and attachment development was explicitly excluded from the 0.24 learning-support increment.
