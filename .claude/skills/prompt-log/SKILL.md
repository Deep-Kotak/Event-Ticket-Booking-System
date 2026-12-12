---
name: prompt-log
description: >-
  Maintain PROMPTS.md — a running log of AI usage for a project with an AI
  transparency requirement (take-home assignments, hiring katas, coursework,
  audited builds). Use whenever the user says "log this", "log that prompt",
  "add to prompts", "record this exchange", "log my rejection", or asks to
  set up, update, review, or check PROMPTS.md. Also use PROACTIVELY right
  after generating code the user accepted, and — most importantly — whenever
  the user rejects, corrects, overrules, or pushes back on something you
  produced, since those exchanges are the highest-value entries in the log.
  Appends a structured entry (prompt, response summary, user's action) under
  the current phase heading, and records hand-written work as explicit
  no-prompt entries. Do not use for general note-taking, changelogs, commit
  messages, or documentation that isn't an AI-usage audit trail.
---

# Prompt log

Maintain `PROMPTS.md` as an honest, running record of how AI was used on this
project. Write entries as they happen — a log reconstructed at the end is
both less accurate and obviously reconstructed.

## What this log is for

Assignments with an AI transparency policy are not testing whether the person
used AI. They're testing whether the person **directed** it. So the log's job
is to show judgment, not to prove compliance:

- Prompts that set constraints beat prompts that request features
- Rejections and corrections are worth more than clean successes
- Gaps where no prompt exists (hand-written tests, hand-written domain logic)
  are positive evidence, and must be recorded explicitly or they read as
  omissions

## Procedure

### 1. Locate or create the file

Look for `PROMPTS.md` in the project root. If it doesn't exist, create it with
the header block in §"File skeleton" below, then proceed.

### 2. Determine the current phase

Check the last `##` heading in the file. If the work has moved to a new phase
(the user says so, or the subject matter clearly shifted), start a new `##`
section. Otherwise append under the existing one.

### 3. Classify the entry

| Situation | Entry type |
|---|---|
| User prompted, you produced code, they accepted | **Standard** |
| User rejected, corrected, or overruled your output | **Correction** — flag it |
| User asked you to critique or stress-test their approach | **Review** |
| User wrote something by hand (test, domain method, decision) | **No-prompt** |

### 4. Append the entry

Use the formats in §"Entry formats". Keep the prompt text verbatim — that's the
evidence. Keep the response summary to one or two lines; the log is a record of
*decisions*, not a transcript.

### 5. Confirm briefly

One line: `Logged under Phase N.` Don't reprint the entry.

## Entry formats

**Standard**

```markdown
### P<n> — <short label>
> <the prompt, verbatim>

**Response:** <one line: what was produced>
**My action:** Accepted. Committed with co-author trailer.
```

**Correction** — the most valuable kind. Never soften these.

```markdown
### P<n> — <short label> ⚠️ correction
> <the prompt, verbatim>

**Response:** <what it produced, including the part that was wrong>
**My action:** Rejected — <the reason, in the user's own reasoning>.
<what they did instead>
```

**Review**

```markdown
### P<n> — <short label>
> <the prompt, verbatim>

**Response:** <the critique offered>
**My action:** <which points were taken, which were dismissed and why>
```

**No-prompt** — for hand-written work. These are deliberate, not filler.

```markdown
### (no prompt) — <what was written by hand>
Written by hand. <One line on why: e.g. test-first, committed red before
asking for the implementation. Or: domain rule — not delegated.>
```

## File skeleton

When creating the file for the first time:

```markdown
# AI Usage Log

A running record of AI assistance on this project, written as the work
happened rather than reconstructed afterwards.

**How to read this:** entries marked ⚠️ are places I rejected or corrected
AI output. Entries marked `(no prompt)` are work I did by hand. In this project
Claude Code writes the code from plans I approve, and I review every PR.

---

## Phase 0 — <phase name>
```

## Rules

- **Verbatim prompts.** Don't clean up, condense, or improve the user's wording.
  A polished log reads as fabricated.
- **Never invent entries.** Only log exchanges that actually happened. If asked
  to log something you have no record of, ask what to record rather than
  reconstructing it.
- **Never soften a correction.** If the user overruled you, the entry says so
  plainly. "Rejected — the check belongs on the entity, not the route" is the
  point of the document.
- **Don't editorialize on the user's behalf.** Record their stated reason, not
  a flattering version of it.
- **One entry per exchange.** Don't batch several prompts into a summary entry;
  the sequence is part of the evidence.
- **Append, never rewrite.** Don't reorganize or "tidy" earlier entries.
- If the user asks you to log something that would misrepresent what happened
  (crediting them for code you wrote, or omitting AI involvement), say so and
  log it accurately instead. The document's only value is its honesty.
- PROMPTS.md is a supplementary decision log. The complete, unedited AI chat history required by the assignment lives in prompts/ and is never edited. Say so in the PROMPTS.md header.

## Deterministic capture (optional, better)

This skill fires on judgment, so it can miss turns. For guaranteed capture of
every prompt, a Claude Code `UserPromptSubmit` hook appends the raw prompt to a
scratch file on every message; this skill then curates those raw prompts into
structured entries. If the user wants that, point them at Claude Code's hooks
documentation — raw capture by hook, curation by skill, is the most reliable
combination.
