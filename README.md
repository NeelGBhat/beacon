# AI Product Milestone 3 Package

Milestone 3 is the final product. The AI Product Student Guide asks you to
submit "the final product and artifacts, final stakeholder-path review, concise
final brief, and one- or two-sentence product pitch." This README defines the
files. The stakeholder review works the same way as at Milestone 2, with an
updated stakeholder rubric.

**Grading for the final milestone is substantially stricter than for
Milestones 1 and 2.** The earlier milestones were graded mainly on completion,
with a lenient review of the brief. The final milestone is graded on the
quality of the product, the strength of its evidence, and your reasoning about
value, feedback, and limitations. A complete, correctly formatted submission is
necessary but is not enough for a high grade. See "How the final milestone is
graded" below.

## Milestone 3 deliverables

Both stakeholder paths submit:

- `brief.md`: the AI Product Brief, with the same two headings as before.
  Emphasize the final product, the value it demonstrated, the strongest
  evidence, what remains unmet, its limitations, and the next step. **Put your
  stakeholder feedback synthesis in the brief:** the most consequential
  feedback, any important disagreement or uncertainty, and what you changed
  because of it. No separate feedback-synthesis file is required.
- **A two-sentence product pitch** in `product.tldr_pitch` in
  `submission.yaml`: at most two sentences saying what the product is and why
  it matters. It may appear on the public showcase if your release choice
  allows.
- **The final product** in `supporting/product/`, declared in
  `supporting_artifacts` with kind `product`. Something too large to include
  may use an `external` entry.
- **A final product README** at `supporting/product/README.md` (kind
  `product_readme`, also named in `final_product.readme_file`). It answers the
  questions in the template: what the product is, how to run or use it, what to
  try first, what changed since Milestone 2, its limitations, and the next
  step. Write it so that a reviewer can follow it without your help. If a
  reviewer cannot run the product, say so and point to a recording,
  screenshots, or outputs that show it working.
- **Results: a use case or an evaluation**, described next.
- **`showcase-release.md`**: what you are willing to have publicly released,
  described below.
- `submission.yaml` with your final product, artifacts, stakeholder-path,
  path-transition, and attestation records.
- The stakeholder review evidence for your path, described below.

## Results: choose a use case or an evaluation

Show the AI actually producing results. Choose one option, declare it in
`results.mode`, and name its README in `results.readme_file`. Doing both is
allowed but not required and earns no automatic extra credit.

### Option A: use case (`results.mode: use_case`)

The default for most products. Use `supporting/use-case/`. Show at least one
realistic use case tied to your stakeholder's need, with the actual input, the
product's actual, unedited output, why it does or does not meet the need, and
at least one case where the product failed or performed poorly. Answer the
questions in `supporting/use-case/README.md` (kind `use_case_readme`).

### Option B: evaluation (`results.mode: evaluation`)

For research, dataset, benchmark, or model-focused products, where one example
would not show much. Use `supporting/evaluation/`. Report what the evaluation
tests, the data, the metric or judgment and its baseline or comparison, the
results, how to reproduce them, at least one individual output including a
failure, and what the results do and do not show. Answer the questions in
`supporting/evaluation/README.md` (kind `evaluation_readme`). A metric is not
required for a product that is better shown by a use case.

### Rules for both options

- Put at least one evidence file (outputs, logs, screenshots, result tables,
  data samples, or a short screen recording) in the chosen folder and declare
  it in `supporting_artifacts` with kind `results_evidence`, or link it with an
  `external` entry of that kind.
- Outputs and results must be real and unedited, not mocked up. Say whether
  examples were hand-picked.
- Delete the folder you did not use. An unchanged template README in the
  unused folder is ignored.

## Stakeholder review

The review uses the same method as Milestone 2. Under Student Guide 2.3, you
may add or switch to real stakeholders after Milestone 2 without permission.
Switching from real to virtual stakeholders, or changing an established
virtual persona, requires the instructor's written approval email; record it in
`path_transition`.

### Real-stakeholder path

The Guide's final review is one session of about 30 minutes (longer for a
shared session). It includes your short presentation and demonstration of the
final product and your use case or evaluation, the stakeholder's questions, and
their feedback. For each stakeholder, submit:

1. **Agreement and validation evidence.** Carry this forward, or provide new
   evidence for a new stakeholder.
2. **Documentation of the review session**: the full audio or video recording,
   a detailed written summary, or both (`review_session.recording_file`,
   `review_session.summary_file`). A recording is encouraged when the
   stakeholder agrees; ask their permission before you start. Submit one file of
   **at most 100 MB**. `forms/review-session-summary-guide.md` suggests headings
   for a summary.
3. **The stakeholder's own feedback with ratings**, as an email from the
   stakeholder saved as a PDF or a PDF they signed (`stakeholder_feedback`, with
   `source_method` set to `email` or `signed_pdf` and the file as
   `feedback_pdf`). Send them the fillable
   `forms/stakeholder-final-feedback-form.pdf`; a completed, signed copy is
   this evidence; a handwritten or digital signature is fine. They may instead
   reply by email or use their own document.
   Ask them to rate all six statements of the course stakeholder rubric below.
   They may answer N/A for anything they cannot judge.
4. **Their ratings in `submission.yaml`**: copy each rating the stakeholder gave
   into `stakeholder_feedback.ratings` as a whole number from 1 to 5 or `"n/a"`.
   If the stakeholder gave no rating for a statement, record `"n/a"`. Missing
   ratings produce a checker warning, not a failure; missing stakeholder
   feedback is a failure.
5. **The stakeholder's showcase release**, described below.

### Virtual-stakeholder path

1. **Record a video presentation of about 15 minutes that presents the final
   product.** Use slides, a narrated demonstration, or both. Cover the need and
   the stakeholder, a demonstration of the final product, a walkthrough of your
   use case or evaluation including the failure case, what changed since
   Milestone 2 and why, and the limitations and next step. Submit one video file
   of **at most 100 MB** as `presentation.video_file` under
   `evidence/presentation/`. An audio-only file does not satisfy this
   requirement. Slides are optional.
2. **Review each persona as in Milestone 2.** For each of your three personas,
   start a fresh chat with an eligible model at medium-or-higher effort. Paste
   the unchanged `prompts/milestone-prompt.txt`, replacing only its marked
   placeholders with the persona record, the final brief, your artifact
   manifest and results evidence, and the presentation. Attach the video if the
   platform accepts it. If it does not, supply a faithful transcript of the
   narration with a short description of what was shown on screen. Then answer
   the five questions as `STUDENT_A01` through `STUDENT_A05`.
3. **Obtain the simulated review.** After `STUDENT_A05`, paste the unchanged
   `prompts/review-prompt.txt` into the same chat. Copy its six ratings and
   optional comment exactly into the persona's `review` record.
4. **Save each chat as a PDF with selectable text**, exactly as at Milestone 2.
   A PDF made of screenshots is not accepted. The checker extracts the text of
   each transcript.
5. **Submit for each persona** the transcript PDF and the model-selection
   evidence PDF under `evidence/virtual/<persona_id>/`. Personas fixed at
   Milestone 2 may change only with the instructor's approval email.

Generated ratings are evidence of your simulation process. They are not
evidence of value and must never be presented as feedback from a real person.

## Course stakeholder rubric

The rubric guides the review discussion. Ratings are required on both paths
but **do not determine your grade**; grading looks at how well you understood
and used the feedback. Rubric version: `aip-stakeholder-rubric-v2`.

| ID | Statement | Discussion prompt |
|---|---|---|
| SF-1 | The product addresses the need we discussed. | Which part of the need does it address best, and what does it miss? |
| SF-2 | The outputs I saw would be useful in my real work or situation. | Which output was most or least convincing, and why? |
| SF-3 | I or my organization would use or benefit from this product, or a successful next version of it. | What would have to change before you would rely on it? |
| SF-4 | The student responded to earlier feedback in a meaningful way. | What changed since the preliminary review? What still hasn't? |
| SF-5 | The product is focused on this need rather than generic or overcomplicated. | Is anything unnecessary, or missing that should be there? |
| SF-6 | I understand the product's limitations, risks and the sensible next step. | What is the biggest risk if someone relied on it today? |

Ratings use 1 = strongly disagree, 2 = disagree, 3 = neither, 4 = agree, and 5 =
strongly agree. Real stakeholders may answer N/A (`"n/a"` in
`submission.yaml`); virtual personas record a whole number from 1 to 5 or
`"insufficient_evidence"` for every statement. The optional comment asks: *What
is the most important thing this student should improve or keep?*

## Showcase release

Public display is strictly opt-in and does not affect your grade.

- **You:** check exactly one level in `showcase-release.md` and type your name
  and the date. The levels are: nothing released; name and title; name, title,
  and two-sentence pitch; name, title, pitch, and brief; or everything, which
  adds the full product and code. Each level includes everything above it.
- **Your real stakeholder:** fill in your chosen level on
  `forms/stakeholder-showcase-release.pdf` and send it to each real
  stakeholder. They may decline any release, approve your level, or approve
  only a lower level, and they separately choose whether their name and their
  organization may appear. A handwritten or digital signature is fine. Submit
  the signed PDF as
  `showcase_release.release_pdf` in the stakeholder's record and copy their
  choices into the same record.
- **The stakeholder's choice always takes priority.** The released level is the
  lower of your choice and theirs. Without a signed stakeholder release,
  nothing is released. Their name or organization appears only if they allowed
  it.
- Files in `evidence/` are never publicly released at any level.
- A missing or unclear release produces a checker warning, not a failure, and
  is treated as "nothing released."

## How the final milestone is graded

Both stakeholder paths are graded the same way, in six categories. The
descriptions show the kinds of things graders look for. They are examples, not
a checklist: meeting every point in the "strong work" column does not guarantee
full credit, and missing one does not mean a low score. Graders judge the
overall quality of your work in each category. The course will announce the
weight of each category separately.

| Category | What we look for in strong work | Signs of adequate work | Signs of weak work |
|---|---|---|---|
| **1. Completion and format** | Every required file, README, YAML record, stakeholder evidence item, and rating is present and correct | Small gaps or formatting errors | Missing core parts: no product, no results, or no stakeholder evidence |
| **2. Stakeholder value** | A specific need, and a convincing argument from what was shown to value for that stakeholder | The need is clear, but the link to value is partly asserted or generic | A vague need, or value that rests on future promises |
| **3. Product execution and AI role** | Works as the README describes, and a reviewer can follow it. AI is clearly necessary. Choices fit the scope | Mostly works, with gaps. The AI role is reasonable but thinly justified | Hard to run or understand. AI is decorative or only used to build it |
| **4. Evidence: use case or evaluation** | Real, unedited outputs or a sound evaluation that supports the value claim. An honest failure case. No overclaiming | Real outputs, but thin support for the claim or a weak failure case | No real outputs, results that look staged, or claims beyond what is shown |
| **5. Stakeholder review and response to feedback** | A genuine review. Consequential feedback and disagreement identified. Changes since Milestone 2 traceable | The review was done, but the response is shallow or selective | Feedback ignored, reduced to praise, or misrepresented |
| **6. Communication** | A clear brief, a two-sentence pitch that is accurate and specific, honest limitations, and a credible next step | Clear, but generic in places | Unclear, overstated, or missing limitations |

Stakeholder or persona ratings, praise, length, and complexity earn nothing by
themselves. Complete, honest work on a limited product can still pass.

## Keeping a recording under 100 MB

The checker rejects any review recording or presentation video over 100 MB
(104,857,600 bytes). Compress the file. Do not split it into parts or replace it
with a link.

- **Video:** `ffmpeg -i input.mp4 -vf "scale=-2:720,fps=15" -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k presentation.mp4`.
  If it is still too large, raise `-crf` to 32 or use `scale=-2:540`. Without
  ffmpeg, use HandBrake's "Fast 720p30" preset or a 720p export in QuickTime,
  Photos, or Clipchamp.
- **Real-stakeholder review recording only:** an audio recording is also
  accepted. `ffmpeg -i input.mp4 -vn -c:a aac -b:a 64k session.m4a` makes about
  15 MB for 30 minutes. A virtual-path presentation must stay a video.

Accepted formats are `.mp4`, `.mov`, and `.webm` for video, and, for a real
review recording only, `.m4a`, `.mp3`, `.wav`, and `.aac` for audio.

## Checking transcript PDFs locally

The checker extracts transcript text with `pypdf`. Install it once with
`python -m pip install pypdf==6.19.0`. If it is not installed, the checker
reports `INCOMPLETE` and names the check that did not run; that is not a final
pass.

## What staff review by hand

The checker confirms structure only. Course staff review the product, its
README, and the use case or evaluation; the presentation's length and content
against the 15-minute expectation; whether a session summary is detailed;
whether feedback and ratings come from the stakeholder; whether transcripts are
complete and faithful; and the showcase release choices.

## Example layouts

```text
Real path                                         Virtual path
brief.md                                          brief.md
showcase-release.md                               showcase-release.md
submission.yaml                                   submission.yaml
supporting/product/README.md                      supporting/product/README.md
supporting/product/...                            supporting/product/...
supporting/use-case/README.md                     supporting/evaluation/README.md
supporting/use-case/...                           supporting/evaluation/...
evidence/real/RS-01/agreement.pdf                 evidence/presentation/presentation.mp4
evidence/real/RS-01/review-session.mp4            evidence/virtual/VS-01/transcript.pdf
  and/or review-session-summary.md                evidence/virtual/VS-01/model-selection.pdf
evidence/real/RS-01/stakeholder-feedback.pdf      ... VS-02, VS-03
evidence/real/RS-01/showcase-release.pdf          prompts/milestone-prompt.txt
                                                  prompts/review-prompt.txt
```

The example `submission-real.yaml` and `submission-virtual.yaml` files show every
Milestone 3 field.

## Formal requirement checklist

The labeled statements below are the formal structural and evidence requirements
for this milestone. `requirements.json` maps each statement to its automatic,
attestation, or manual validation mechanism. Other prose in this README explains
how to satisfy these requirements; it does not create a second specification.

- **[REQ-C01] (both paths)** The final archive must contain one root submission.yaml that parses as JSON-compatible YAML with unique object keys and identifies the correct integer milestone and submission mode.
- **[REQ-C02] (both paths)** The submission must identify the student, product title, selected stakeholder path, and primary brief.
- **[REQ-C03] (both paths)** The AI Product Brief must use the two required headings with nonempty student-written sections, contain no active HTML or unsafe link destination, and accurately state the concise value case and engineering credibility checks.
- **[REQ-C04] (both paths)** Every included supporting artifact must be logged in supporting_artifacts, every evidence file must be listed exactly once in evidence_manifest, and every file in the final ZIP must be accounted for.
- **[REQ-C05] (both paths)** A final submission must contain no template placeholders and must include all four truthful student attestations, the student's name, and the attestation date.
- **[REQ-C06] (both paths)** The structured record must accurately represent the brief, artifacts, and original evidence; this consistency and truthfulness remain subject to manual or AI-assisted review.
- **[REQ-C07] (both paths)** Every non-instruction file placed in inbox must have an explicit intake_file_decisions record that includes it as supporting work, includes it as evidence, or ignores it with a stated reason.
- **[REQ-C08] (both paths)** The primary brief must be brief.md at the ZIP root; when required, feedback-synthesis.md must also be at the root. Included artifacts belong under supporting/, real-stakeholder evidence under evidence/real/<stakeholder_id>/, virtual transcript and model evidence under evidence/virtual/<persona_id>/, and course prompt files under prompts/.
- **[REQ-R01] (real path)** The real path must include at least one eligible non-Purdue-student stakeholder with identity, affiliation, relationship, direct interest, contact information, and the exact stakeholder-facing brief.
- **[REQ-R02] (real path)** Each real stakeholder must have the applicable individual or shared agreement and approval evidence; email approval requires the approval-email PDF.
- **[REQ-R03] (real path)** Institutional-email validation requires the institutional address; personal-email validation requires the personal address and a nonempty consent audio file in .wav, .mp3, .m4a, or .aac format.
- **[REQ-R04] (real path)** A shared agreement must identify the shared group and integer student count and include enough distinct additional agreement PDF files for every listed product; the primary agreement cannot be reused as an additional attachment.
- **[REQ-V01] (virtual path)** The virtual path must include exactly three complete, realistic persona records whose roles or relationships to the product are meaningfully distinct.
- **[REQ-V02] (virtual path)** Each virtual-persona session must declare an eligible model baseline, exact model, medium-or-higher effort, and the two truthful model-setting attestations.
- **[REQ-V03] (virtual path)** Each virtual persona must complete the unchanged nonempty course prompt, five-question and five-answer interaction declared with integer counts, complete transcript PDF, and model-selection evidence PDF.
- **[REQ-M3-01] (both paths)** Milestone 3 must include the final brief, which integrates the most consequential stakeholder feedback and the resulting changes under its two required headings; a product pitch of at most two sentences; and the final product: at least one supporting artifact of kind product plus a final product README at supporting/product/README.md, named in final_product.readme_file and declared with kind product_readme.
- **[REQ-M3-02] (both paths)** Milestone 3 must declare results.mode as use_case or evaluation and include the matching README (supporting/use-case/README.md or supporting/evaluation/README.md) plus at least one supporting artifact of kind results_evidence; the results must show the product's actual, unedited outputs or a real evaluation, including at least one failure or shortfall.
- **[REQ-M3-03] (both paths)** The final submission must declare its path transition and include written instructor approval for a real-to-virtual switch or an established-persona change when required.
- **[REQ-M3-04] (both paths)** Milestone 3 should include showcase-release.md with exactly one release level checked and the student's typed name and date; a missing or unclear release is a warning, not a failure, and is treated as nothing released. Evidence files are never publicly released.
- **[REQ-M3-R01] (real path)** Each real stakeholder's final review session must be documented by its full audio or video recording, a detailed written summary, or both; any submitted recording must be one file of at most 100 MB.
- **[REQ-M3-R02] (real path)** Each real stakeholder must provide final feedback in their own email, saved as a PDF, or in a PDF they signed, and the student must record the stakeholder's ratings of SF-1 through SF-6 under rubric version aip-stakeholder-rubric-v2 as whole numbers 1-5 or n/a; missing ratings are a warning, but missing stakeholder feedback is a failure.
- **[REQ-M3-R03] (real path)** Each real stakeholder should sign the stakeholder showcase release PDF, and the student must record its choices; the stakeholder's choice always takes priority, and a missing release is a warning that is treated as nothing released.
- **[REQ-M3-V01] (virtual path)** Each Milestone 3 virtual transcript must include the course review prompt and PERSONA_REVIEW output, and the review record must use rubric version aip-stakeholder-rubric-v2 with exactly one rating, a whole number 1-5 or insufficient_evidence, for each criterion SF-1 through SF-6, transcribed with the optional comment into submission.yaml.
- **[REQ-M3-V02] (virtual path)** The virtual path must include one video presentation of about 15 minutes that presents the final product and its use case or evaluation using slides, a demonstration, or both, as a .mp4, .mov, or .webm file of at most 100 MB under evidence/presentation/; audio alone does not satisfy it.
- **[REQ-M3-V03] (virtual path)** Each Milestone 3 virtual-persona transcript PDF must contain selectable, extractable text for the complete conversation, including the supplied prompt and materials, the questions, the student answers, and the simulated review.

## Start here

This milestone package contains the required format, starter files, an
**autoguide**, and build/validation tools for one individual AI Product
milestone. You do not need to memorize its branching rules.

The easiest workflow is to attach or copy everything you currently have into
`inbox/`, add any natural-language context as a text or Markdown file, and ask an
AI agent to **follow `AGENTS.md` and prepare this submission**. The agent should
inventory the materials, fill clerical fields, organize and log files, ask only
for genuinely missing facts, quote the relevant requirement when explaining a
gap, and return a completed/missing/manual-confirmation report. You remain
responsible for checking the facts and personally confirming the attestations.

Without an agent, begin with:

```bash
python guide_submission.py start
```

At any time, run `python guide_submission.py status` for a readiness report or
`python guide_submission.py explain REQ-ID` to see why an item is required.

You may use Git to review AI edits with `git diff`. Workspace checks and intake
inventory ignore `.git` (folder or worktree file), `.gitignore`, and cache folders
named `.cache`, `.pytest_cache`, `.mypy_cache`, `.ruff_cache`, or `__pycache__`,
including inside nested folders. Keep these local; they need no manifest entry
and are excluded from the declared-files-only submission ZIP. Other undeclared
files still need to be accounted for; uploaded ZIPs retain their strict checks.

Keep the folder structure and exact filenames. The underlying steps are:

Required locations in the final ZIP are `brief.md` at its root; included product
artifacts under `supporting/`; real stakeholder evidence under
`evidence/real/<stakeholder_id>/`; virtual transcript and model evidence under
`evidence/virtual/<persona_id>/`; and course prompt files under `prompts/`.
When required, `feedback-synthesis.md` belongs at the root. Match folder IDs to
the record exactly, including capitalization, and update every pointer after a
move. Additional optional evidence belongs under `evidence/` and must be logged.

Consent audio accepts **`.wav`, `.mp3`, `.m4a`, or `.aac`**. Convert other audio
formats before packaging; simply changing the extension is not conversion.
Required evidence and prompts must not be empty. Milestone numbers, shared
student counts, and question/answer counts must be integers (`5`, not `5.0`,
`"5"`, or `true`). Additional shared-agreement files must be distinct attachments.
Replace the brief's instructional scaffold with your own text under both required
headings. These checks establish format/completeness, not writing quality.

Failed checks identify the field or file, explain the problem, and include a
`Fix:` action. Correct the indicated item, rerun the checker, and rebuild the ZIP.

1. Choose your stakeholder path. The starter `submission.yaml` is the real-path
   example. Keep it for the real path, or replace it with a copy of
   `examples/submission-virtual.yaml`. The final file at the ZIP root must be
   named exactly `submission.yaml`.
2. Replace the example values and file pointers. The `.yaml` file uses JSON
   syntax intentionally; JSON is valid YAML and requires no extra Python package.
3. Complete `brief.md` and, when present, `feedback-synthesis.md`.
4. Put substantive work in `supporting/` and original validation evidence in
   `evidence/`. Add every supporting artifact to the manifest in
   `submission.yaml`; the chosen stakeholder-path records point to required
   evidence. List every evidence file—required or optional—exactly once in the
   central `evidence_manifest`. For every file placed in `inbox/`, record an
   `intake_file_decisions` choice to include it as supporting work, include it as
   evidence, or ignore it with a reason.
5. During preparation, keep `submission_mode` as `format_test` and run:

   ```bash
   python guide_submission.py status
   ```

6. Before the final upload, remove every placeholder, set `submission_mode` to
   `final`, and make every required attestation true only after personally
   confirming it.

   ```bash
   python package_submission.py
   ```

7. Inspect the generated ZIP and the printed file list. The packaging script
   includes only `submission.yaml` and explicitly declared files, then validates
   that exact ZIP just as the structural autograder will.

After every run, the checker prints a compact summary of the milestone, student,
product, selected path, declared artifacts, stakeholders or personas, model and
question settings, referenced files, and attestations. Read this summary before
uploading; it is intended to catch a structurally valid submission that describes
something different from what you meant to submit. The summary reflects
`submission.yaml` and file presence only—it does not establish truth or
cross-document consistency. Use `--json` if you want the checker result and
summary in machine-readable form.

Only the last Gradescope submission is authoritative for grading and consistency
review. Earlier `format_test` attempts may use obvious placeholders to test the
format. A format-test pass is not a valid final submission.

## The three layers

### 1. Concise, gradeable information

- `brief.md` is the primary AI Product Brief. It must contain exactly two H2
  headings, in order: `Product value case` and
  `Engineering credibility checks`.
- `submission.yaml` contains the student and product fields, stakeholder or
  persona information, rubric ratings and optional comments when applicable,
  attestations, and exact pointers to all other submitted files.
- `feedback-synthesis.md`, when present, concisely identifies the most important
  feedback, disagreements or uncertainty, and resulting decisions.

The checker validates structure and required fields. Course staff may grade or
review any of these files manually, automatically, or with AI assistance.

### 2. Supporting artifacts

Put the actual product work in `supporting/`: code, documentation, figures,
reports, configurations, results, datasets, benchmark materials, or other
deliverables. Do not include secrets, credentials, restricted data, package
caches, or generated environments.

Every artifact must have a manifest entry in `submission.yaml`. Include files
directly whenever practical. An artifact too large to include may instead use an
`external` manifest entry with an HTTPS URL, a reason, and—when available—a
SHA-256 checksum or immutable version identifier. Mutable links may carry less
evidentiary weight.

### 3. Stakeholder-path validity evidence

Put original evidence in `evidence/`. Do not rewrite or "clean up" stakeholder
forms, approval emails, review forms, recordings, waivers, model-selection
evidence, or chat transcripts. The corresponding structured values in
`submission.yaml` must accurately represent these source files.

The central `evidence_manifest` lists every evidence file with a stable ID,
kind, description, and path so the student and reviewer can see the complete
evidence set in one place. This includes files already referenced by a dedicated
stakeholder-path field and useful additional evidence such as an analysis
report, preliminary code snapshot, email, interaction note, or PDF. The final
ZIP may not contain unexplained extra files.

For the **real-stakeholder path**, each stakeholder record includes identity,
relationship, direct interest, validation method, the exact stakeholder brief,
and agreement evidence. If approval was by email, submit both the agreement PDF
sent to the stakeholder and a PDF containing the request and unambiguous reply.
If approval was by signed form, submit the signed form; the approval-email PDF is
optional. A stakeholder without institutional email also requires the short
audio validation described in the Student Guide. For a shared agreement covering
more than four students, list the additional shared agreement PDF or PDFs in the
same agreement record.

For the **virtual-stakeholder path**, `submission.yaml` contains exactly three
complete persona profiles. Each persona's evidence includes the unchanged course
prompt, complete chat PDF, and model-selection evidence. The three
sessions may all use the same provider, but every session must use GPT-5.6 Sol,
Claude Opus 5, or a later clearly stronger version from the same provider, at a
student-declared medium-or-higher effort. Each chat begins with a standard
`SESSION_CONFIGURATION` header that echoes those declarations without claiming
independent verification. Platform share URLs are optional and do not replace
the transcript PDF.

For each virtual persona:

1. Open a fresh chat and select an eligible model at medium-or-higher effort.
2. Supply the unchanged course prompt, the complete persona record, the current
   brief, and any required artifact manifest or evidence. Replace only the
   explicitly marked prompt placeholders.
3. Confirm that the first response prints the `SESSION_CONFIGURATION` header and
   Question 1. Answer Questions 1-5 using `STUDENT_A01` through `STUDENT_A05`.
4. Do not branch, edit, regenerate, or delete an unfavorable turn. If the model
   breaks the protocol, preserve the failure, correct it in the same chat, and
   continue.
5. At Milestones 2 and 3, paste the unchanged review prompt after
   `STUDENT_A05`. Preserve the complete generated review in the same transcript
   and transcribe its rubric ratings and optional comment into `submission.yaml`.
6. Save or print the complete chat as a PDF and verify that the prompt, persona,
   brief, all five Q/A pairs, and any review output are visible and unclipped.
   Also save model-selection evidence. Separate technical proof of the hidden
   effort setting is not required; the course relies on the transcript header
   and student attestation.
7. Put the source files under the matching persona ID in `evidence/virtual/` and
   make every `submission.yaml` pointer exact. Do not include secrets, private
   data, or proprietary material in an AI chat.

## What the checker does—and does not do

The included Python checker verifies that:

- the archive is safe to inspect and required root files exist;
- `submission.yaml` parses and matches this milestone;
- required fields, counts, choices, and attestations are present;
- every declared included-file pointer resolves;
- every final-ZIP file is explicitly accounted for;
- path-specific evidence is present for the selected options;
- final PDF pointers appear to reference PDF files; and
- final virtual sessions report 5 questions and 5 student answers and contain
  the required model-baseline and effort attestations.

It also prints what it found so you can quickly confirm that the declared
milestone, path, product, stakeholder or persona set, artifacts, and evidence
counts match your intent.

It does **not** determine whether the product is valuable, execute submitted
code, verify stakeholder identity, compare structured fields with source
evidence, or decide whether a claim is truthful. Course staff may perform those
checks separately or with AI assistance. A technical pass is therefore necessary
but not sufficient for grading.

False, fraudulent, altered, or materially misleading information—including
inconsistency among the brief, structured data, supporting work, and source
evidence—may result in an F for the milestone or course and referral to the
Office of the Dean of Students under Purdue policy.
