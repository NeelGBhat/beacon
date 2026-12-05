#!/usr/bin/env python3
"""Structural validator for ECE 570 AI Product milestone submissions.

Uses only the Python standard library, except that Milestone 2 and 3 virtual-persona
transcripts are text-extracted with pypdf (pinned in PDF_EXTRACTOR).  The course's
submission.yaml files use JSON syntax, which is a valid subset of YAML 1.2.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import html
import io
from html.parser import HTMLParser
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import zipfile


MAX_FILES = 5000
MAX_UNCOMPRESSED_BYTES = 4 * 1024**3
ALLOWED_EFFORTS = {"medium", "high", "xhigh", "max"}
ALLOWED_MODEL_BASELINES = {"gpt-5.6-sol", "claude-opus-5"}
ALLOWED_RELATIONSHIPS = {
    "none",
    "friend",
    "family",
    "supervisor",
    "collaborator",
    "other_prior_relationship",
}
# Match actual scaffold markers, not ordinary prose such as "choose a topic".
PLACEHOLDER_RE = re.compile(r"^(?:REPLACE WITH\b|COURSE-DEFINED\b)|^(?:replace@purdue\.edu|replace@example\.org|template_placeholder|Template placeholder used only for format testing)$", re.I)
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
SAFE_RELATIVE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._ /+()@-]*$")
UNSAFE_MD_RE = re.compile(r"<!--|<\s*(?:script|style|iframe|object|embed|form|svg|html)\b", re.I)
UNSAFE_URI_RE = re.compile(r"^(?:javascript|data|file|vbscript):", re.I)
AUDIO_EXTENSIONS = {".aac", ".m4a", ".mp3", ".wav"}
VIDEO_EXTENSIONS = {".mov", ".mp4", ".webm"}
RECORDING_EXTENSIONS = AUDIO_EXTENSIONS | VIDEO_EXTENSIONS
MAX_RECORDING_BYTES = 100 * 1024**2
RECORDING_SIZE_ACTION = (
    "Each recording must be 100 MB or smaller. Compress the video (for example, export at 720p or lower "
    "with a lower frame rate; the milestone README gives an ffmpeg command), or keep only the audio as "
    ".m4a or .mp3. You may instead submit only a detailed review-session summary. Replace the file, update "
    "its pointer and evidence_manifest entry, and rerun the checker. Do not split the recording into parts "
    "or link to it instead."
)
PRESENTATION_SIZE_ACTION = (
    "The presentation video must be 100 MB or smaller. Compress it (for example, export at 720p or lower "
    "with a lower frame rate; the milestone README gives an ffmpeg command). An audio-only file does not "
    "satisfy the video requirement. Replace the file, update its pointer and evidence_manifest entry, and "
    "rerun the checker. Do not split the video into parts or link to it instead."
)
# The course stakeholder rubric (forms/suggested-stakeholder-feedback-form.md). Required for
# Milestone 2 virtual-persona reviews; only suggested for real stakeholders.
RUBRIC_VERSION = "aip-stakeholder-rubric-v1"
RUBRIC_CRITERIA = ("SR-1", "SR-2", "SR-3", "SR-4", "SR-5", "SR-6")
INSUFFICIENT_EVIDENCE = "insufficient_evidence"
# The final (Milestone 3) course stakeholder rubric. Required for virtual personas;
# required but relaxed for real stakeholders, who may answer n/a.
FINAL_RUBRIC_VERSION = "aip-stakeholder-rubric-v2"
FINAL_RUBRIC_CRITERIA = ("SF-1", "SF-2", "SF-3", "SF-4", "SF-5", "SF-6")
REAL_NOT_APPLICABLE = "n/a"
RESULT_FOLDERS = {"use_case": "supporting/use-case/", "evaluation": "supporting/evaluation/"}
RESULT_README_KINDS = {"use_case": "use_case_readme", "evaluation": "evaluation_readme"}
# Showcase release levels, from least to most released. Each includes the ones before it.
RELEASE_LEVELS = ("nothing", "name_and_title", "pitch", "brief", "everything")
RELEASE_LEVEL_LABELS = {
    "nothing": "Nothing released",
    "name_and_title": "Name and title",
    "pitch": "Name, title, and two-sentence pitch",
    "brief": "Name, title, pitch, and brief",
    "everything": "Everything: the above plus the full product and code",
}
STAKEHOLDER_DECISIONS = {"none", "student_level", "lower_level"}
# Abbreviations that end in a period but do not end a sentence in a pitch.
PITCH_ABBREVIATIONS = re.compile(r"\b(?:e\.g|i\.e|etc|vs|Dr|Mr|Ms|Mrs|Prof|St|U\.S|No)\.", re.I)
# Milestone 2 real path: feedback must come from the stakeholder.
FEEDBACK_SOURCE_METHODS = {"email", "signed_pdf"}
SESSION_SUMMARY_EXTENSIONS = {".md", ".pdf"}
# Milestone 2 virtual path: transcript PDFs must have extractable conversation text.
PDF_EXTRACTOR = "pypdf==6.19.0"
PDF_EXTRACT_TIMEOUT_SECONDS = 60
PDF_EXTRACT_MEMORY_BYTES = 1024**3
MAX_TRANSCRIPT_PAGES = 500
# A page with an image but fewer non-space characters than this is likely a screenshot.
IMAGE_PAGE_TEXT_CHARS = 40
# Labels the course prompt requires. PDF text extraction can insert spaces or
# Markdown escapes inside a label, so tolerate them (as the Milestone 1 grader does).
QUESTION_LABEL_RE = re.compile(r"PERSONA\s*\\?_\s*Q\s*0?([1-9])\b")
ANSWER_LABEL_RE = re.compile(r"STUDENT\s*\\?_\s*A\s*0?([1-9])\b")
# The course prompt itself names only turns 1 and 5 ("PERSONA_Q01 through
# PERSONA_Q05"), so labels 2-4 can only come from the conversation.
CONVERSATION_ONLY_TURNS = {2, 3, 4}
REQUIRED_TURNS = {1, 2, 3, 4, 5}
TRANSCRIPT_TEXT_ACTION = (
    "Export the complete chat as a PDF with selectable text; screenshot-only PDFs cannot be checked. "
    "Use the platform's print or export to PDF, check that you can select and copy the conversation "
    "text, and confirm every turn is present and unclipped. If you must OCR a PDF, check that the text "
    "layer matches the original conversation exactly. Replace the file and rerun the checker."
)
EXTRACTOR_ACTION = (
    f"Install the PDF text extractor with `python -m pip install {PDF_EXTRACTOR}` (or update the course "
    "conda environment from environment.yaml), then rerun the checker. Until then the transcript check "
    "has not run, so this is not a final pass."
)
TEMPLATE_MEETING_SUMMARY_SECTIONS = {
    'Date, length, format (in person, video call, or phone), and who attended, including any other students in a shared session.',
    'What you presented or demonstrated, in the order you presented it, and which parts of the final product and use case or evaluation the stakeholder saw working.',
    'Each substantive question or concern the stakeholder raised and how you answered it. Paraphrase faithfully; quote only words you recorded at the time.',
    "The stakeholder's main feedback as you understood it: what they found useful, what they doubted or disliked, what they asked you to change, and anything they could not judge. Note where your record is uncertain. This summary does not replace the stakeholder's own feedback email or signed PDF.",
    'Date, length, format (in person, video call, or phone), and who attended, including any other students in a shared session.',
    'What you presented or demonstrated, in the order you presented it, and which parts of the prototype the stakeholder saw working.',
    'Each substantive question or concern the stakeholder raised and how you answered it. Paraphrase faithfully; quote only words you recorded at the time.',
    "The stakeholder's main feedback as you understood it: what they found useful, what they doubted or disliked, what they asked you to change, and anything they could not judge. Note where your record is uncertain. This summary does not replace the stakeholder's own feedback email or signed PDF.",
}
TEMPLATE_PROTOTYPE_README_TEXTS = {
    '# Prototype README Replace this file with instructions a course reviewer can follow without your help. ## What the prototype is State in two or three sentences what the prototype or preliminary result does now and where AI is used. ## How to run or use it List the requirements, setup steps, and exact commands or links. If it cannot be run by a reviewer (for example, it needs private data or special hardware), say so and point to the recording, screenshots, or results that show it working. ## What to try Give one or two short walkthroughs with example inputs and the output a reviewer should expect. ## Current limitations List what does not work yet and what is simulated, hard-coded, or manual.',
}
TEMPLATE_BRIEF_SECTIONS = {
    'Briefly restate who cares and why, then describe the final product and the value it actually demonstrated. Identify the strongest evidence from your use case or evaluation and the most consequential stakeholder feedback, including any important disagreement or uncertainty, without overstating what it proves.',
    'State which requirements were met and how they were tested, the most important remaining risks or limitations, and where AI is necessary. Explain what you changed because of stakeholder feedback since Milestone 2, and give the credible next step toward additional stakeholder value.',
    'Address who cares and why, what you propose to make, how it could create value, and how you tentatively plan to do it. Focus on the one to three most important points for each question.',
    'Address what must be true, how you will test it, the one to three most important risks, and where AI is materially necessary. Keep the scope feasible within one semester.',
    'Briefly restate who cares, why, what the product is intended to do, and how it could create value. Emphasize what exists now and what the preliminary product or result has taught you.',
    'Briefly update what must be true, the evidence or testing so far, the most important risks, and where AI is necessary. State what will change before the final milestone and keep the remaining scope credible.',
    'Briefly restate who cares, why, what the product is intended to do, and how it could create value. Emphasize what exists now, what the preliminary product or result has taught you, and the most consequential stakeholder feedback, including any important disagreement or uncertainty.',
    'Briefly update what must be true, the evidence or testing so far, the most important risks, and where AI is necessary. State what you learned from stakeholder feedback and the decisions or tests it changes before the final milestone, and keep the remaining scope credible.',
    'Briefly restate who cares and why, then describe the final product and the value actually demonstrated. Identify the strongest stakeholder response or other evidence without overstating what it proves.',
    'State what requirements were met, how they were tested, the most important remaining risks or limitations, where AI is necessary, and the credible next step toward additional stakeholder value.',
}

TEMPLATE_PRODUCT_README_TEXTS = {
    '# Final Product README Replace this file with instructions a course reviewer can follow without your help. ## What the final product is In two or three sentences, state what the product does, who it is for, and where AI does the work. ## How to run or use it List the requirements, setup steps, and exact commands or links. If a reviewer cannot run it (for example, it needs private data or special hardware), say so and point to the recording, screenshots, or outputs that show it working. ## What to try first Give a short walkthrough of the main use, with an example input and the result a reviewer should expect. ## What changed since Milestone 2 List the most important changes to the product and why you made them. ## Limitations State what the product does not do, its known failure modes, and conditions where it should not be relied on. ## Next step Name the most valuable next step if development continued.',
}
TEMPLATE_USE_CASE_README_TEXTS = {
    "# Use Case Use this folder if you chose `results.mode: use_case`. Replace this file with your use case. Put its evidence files (outputs, logs, screenshots, or a short screen recording) in this folder and declare each one in `supporting_artifacts`. If you chose the evaluation option instead, delete this folder. ## Use case Describe the situation this use case covers and the stakeholder need it serves. ## Input Give the actual input you gave the product, or point to the file that contains it. ## How to reproduce List the steps or command a reviewer can follow to get this result. ## Output Give the product's actual, unedited output, or point to the file that contains it. ## Does it meet the need? Explain why the output does or does not meet the need, judged by the stakeholder's standards. ## Where it fell short Show at least one input where the product failed or performed poorly, and explain what that shows. ## Selection State whether these examples were hand-picked and how typical they are.",
}
TEMPLATE_EVALUATION_README_TEXTS = {
    '# Evaluation Use this folder if you chose `results.mode: evaluation`, usually for a research, dataset, benchmark, or model-focused product. Replace this file with your evaluation. Put its evidence files (result tables, logs, data samples, or scripts) in this folder and declare each one in `supporting_artifacts`. If you chose the use-case option instead, delete this folder. ## Question State what the evaluation tests and why it matters to the stakeholder. ## Data Describe what you evaluated on, where it came from, how much there is, and how it was chosen. ## Method Describe the metric or judgment used and the baseline or comparison. ## Results Report the results, in a table if possible. ## How to reproduce List the steps or command a reviewer can follow to rerun the evaluation. ## Example outputs Show at least one individual output, including at least one failure. ## What the results do and do not show State the limits of the evaluation and what could make the results misleading.',
}
TEMPLATE_SHOWCASE_RELEASE_TEXTS = {
    "# Showcase Release This form records what you are willing to have shown on a public course showcase. Your choice does not affect your grade. If this form is missing, or if exactly one box below is not checked, nothing about your product is released. Check exactly one level by changing `[ ]` to `[x]`. Each level includes everything above it. - [ ] Nothing released - [ ] Name and title - [ ] Name, title, and two-sentence pitch - [ ] Name, title, pitch, and brief - [ ] Everything: the above plus the full product and code Files in `evidence/` (recordings, agreements, contact information, transcripts, and forms) are never publicly released at any level. If you have a real stakeholder, they must also approve the release by signing the separate stakeholder showcase release PDF. The stakeholder's choice always takes priority over yours. Without their signed approval, nothing is released. Student name (typed): Date (YYYY-MM-DD):",
}
TEMPLATE_FEEDBACK_TEXTS = {
    '# Feedback synthesis — Milestone 2 Identify the one to three most consequential points of stakeholder feedback, important disagreement or uncertainty, and the specific decisions or tests that will change before the final milestone. Do not treat generated praise as evidence and do not present virtual-persona output as human feedback.',
    '# Feedback synthesis — Milestone 3 Identify the one to three most consequential final stakeholder observations, important disagreement or uncertainty, what the evidence supports, and what should happen next. Do not turn feedback into a testimonial or claim more than the source evidence supports.',
}

def action_for(message: str) -> str:
    """Supply a concrete next step while retaining stable diagnostic signatures."""
    rules = [
        # Checked first: an unaccounted file's name may contain words matched by later rules.
        ("unaccounted file", "Declare this file in supporting_artifacts or evidence_manifest as appropriate, or remove it from the final ZIP. The packaging tool omits unused helper files."),
        ("approval_email_pdf: required when", "Export the approval request and unambiguous reply as a PDF, place it in this stakeholder's evidence folder, and set approval_email_pdf plus its evidence_manifest entry."),
        ("validation.audio_file: required", "Include the stakeholder's consent recording as .wav, .mp3, .m4a, or .aac in their evidence folder; set audio_file and add its evidence_manifest entry."),
        ("validation.audio_file: expected one of", "Convert the consent recording to .wav, .mp3, .m4a, or .aac, then update its pointer and manifest. Changing only the filename extension does not convert audio."),
        ("course_prompt_file: expected a non-empty", "Set course_prompt_file to the supplied prompt under prompts/, usually prompts/milestone-prompt.txt, and include that file in the ZIP."),
        ("minimum_model_baseline", "Use one of the listed course baseline IDs. Put the exact model used in model_exact; a later stronger same-provider model still uses the corresponding course baseline and truthful attestation."),
        (".session.effort", "Declare the actual effort using medium, high, xhigh, or max, and confirm the effort attestation only if it is accurate."),
        ("additional_agreement_pdfs: ", "Include enough distinct additional shared-agreement PDFs for the stated group size (up to four students per agreement), list their paths, and add each to evidence_manifest. Do not repeat the primary agreement."),
        ("referenced file does not exist", "Include the named file at that exact path, or correct its pointer and evidence-manifest entry. Paths are relative to the ZIP root and case-sensitive; then rebuild the ZIP."),
        ("expected a non-empty archive-relative path", "Set this pointer to the included file, for example evidence/virtual/VS-01/transcript.pdf. Do not use a folder, a web link, or a path on your computer."),
        ("must be under", "Move the file into the required folder and update every pointer and manifest entry to its new path; then rebuild the ZIP."),
        ("must be exactly", "Use the stated filename at the ZIP root and update the corresponding metadata pointer."),
        ("empty file", "Save or export the actual content into this file. A zero-byte file cannot provide the required evidence."),
        ("template", "Replace the indicated starter text with your own information. Keep the required keys and headings; ordinary uses of words such as choose and replace are allowed."),
        ("no content under", "Write your own concise response beneath this heading. No particular length or writing quality is scored by this check."),
        ("duplicate JSON key", "Keep exactly one value for the named key in that object. Merge the intended information rather than repeating the key."),
        ("expected an object", 'Use a JSON object enclosed in { }, with the named fields from the example; do not substitute a list, string, or null.'),
        ("expected a list", 'Use a JSON list enclosed in [ ]. Keep each entry in the format shown in the example.'),
        ("non-empty list of strings", 'Supply at least one nonempty quoted entry in [ ], for example ["Specific observation"].'),
        ("non-empty string", 'Enter the requested information as nonempty quoted text; do not use a number, null, list, or blank text.'),
        ("expected true or false", 'Use the JSON boolean true or false without quotes; do not use 1, 0, "true", or null.'),
        ("must be true", "Review this declaration personally. Set it to true only if it is accurate; otherwise complete or correct the underlying work first."),
        ("integer", "Enter a whole number without quotes or a decimal point. Values such as true and 5.0 are not integer fields."),
        ("must both equal 5", "Record exactly five questions and five answers as the integers 5 and 5, after confirming the transcript contains them."),
        ("YYYY-MM-DD", "Use a real calendar date in year-month-day form, for example 2026-09-18."),
        ("JSON-compatible YAML", "Save submission.yaml as UTF-8 JSON, as in the supplied example. Check double quotes, commas, braces and brackets; ordinary indented YAML is not accepted."),
        ("missing required root file", "Put submission.yaml directly at the ZIP root, not inside another folder. Use package_submission.py to create the upload ZIP."),
        ("PDF", "Export the original document as a PDF and update the pointer. Renaming another file to .pdf does not convert it."),
        ("not listed", "Add or correct the matching manifest entry. Each evidence file needs one evidence_id, kind, description, and exact path."),
        ("duplicate", "Use a distinct ID/path for each distinct entry and remove repeated entries. A repeated attachment does not count as another agreement."),
        ("email", "Provide the requested email information and any conditionally required approval/consent evidence. Use the signed-form or personal-email option only when it describes the actual evidence."),
        ("https", "Use a complete HTTPS URL, including its host, or include the file directly where the format permits it."),
        ("sha256", "Use 64 hexadecimal characters for a known SHA-256 checksum, or null when no checksum is available."),
        ("headings", "Keep exactly the two stated ## headings in that order. Use ### for any subsections."),
        ("active HTML or unsafe URI", "Remove active HTML and unsafe link destinations; use ordinary Markdown and HTTPS links. Plain prose such as Data: is allowed."),
        ("symbolic", "Copy the actual file into the submission instead of including a symbolic link, then rebuild the ZIP."),
        ("unsafe or non-canonical", "Use a normal relative path with forward slashes; remove leading ./, absolute paths, and .. components."),
        ("unsupported characters", "Rename the file with letters, digits, spaces, dots, underscores, hyphens, or the supported punctuation, and update its pointers."),
        ("exactly 3", "Provide one complete record and evidence set for each of exactly three distinct personas."),
        ("at least one stakeholder", "Add at least one eligible real stakeholder and their evidence, or use the virtual path with its required records."),
        ("Purdue students", "Use an eligible non-Purdue-student stakeholder or the virtual path. Do not change the declaration unless the underlying fact is correct."),
        ("no include/ignore decision", "Add an intake_file_decisions entry naming this inbox file, its include/ignore choice, and the reason."),
        ("limit", "Reduce the packaged file count/size where possible; use a permitted external-artifact entry or contact staff if the required evidence cannot fit."),
    ]
    for text, action in rules:
        if text in message:
            return action
    return "Correct the named field or file using the expected value stated above and the matching example in the milestone package, then rerun the checker. Contact staff if the instructions and your legitimate case disagree."


def strict_json(text: str):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError(f"duplicate JSON key: {key!r}")
            result[key] = value
        return result
    def invalid_constant(value):
        raise ValueError(f"non-JSON numeric constant: {value}")
    return json.loads(text, object_pairs_hook=unique, parse_constant=invalid_constant)


def unsafe_links(text: str) -> bool:
    destinations = re.findall(r"\]\(\s*<?([^\s)>]+)", text)
    destinations += re.findall(r"^\s*\[[^\]]+\]:\s*<?([^\s>]+)", text, re.M)
    destinations += re.findall(r"<((?:javascript|data|file|vbscript):[^>]*)>", text, re.I)
    class Attributes(HTMLParser):
        def handle_starttag(self, tag, attrs):
            destinations.extend(value for key, value in attrs if key.lower() in {"href", "src", "action", "formaction"} and value)
    Attributes().feed(text)
    return any(UNSAFE_URI_RE.search(re.sub(r"[\s\x00-\x20]", "", html.unescape(value))) for value in destinations)
MANAGED_ROOT_FILES = {
    "AGENTS.md",
    "README.md",
    "check_submission.py",
    "guide_submission.py",
    "package_submission.py",
    "requirements.json",
    "template-config.json",
}
MANAGED_NESTED_FILES = {
    "evidence/README.md",
    "inbox/README.md",
    "prompts/README.md",
    "supporting/README.md",
}
MANAGED_PREFIXES = ("examples/", "forms/", "inbox/", "build/", "prompts/")
# Local tooling is outside the submission, including in nested product repos.
# These exclusions apply only to directories, never to uploaded ZIP contents.
WORKSPACE_ONLY_DIRS = {".git", ".cache", ".pytest_cache", ".mypy_cache", ".ruff_cache", "__pycache__"}
WORKSPACE_ONLY_FILES = {".git", ".gitignore"}  # .git may be a worktree pointer file.


class Findings:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []
        # Checks that could not run (for example, no PDF extractor). Not student errors,
        # but they prevent a final pass.
        self.incomplete: list[str] = []
        self.referenced: set[str] = set()

    def error(self, message: str, action: str | None = None) -> None:
        self.errors.append(message + "\n  Fix: " + (action or action_for(message)))

    def warn(self, message: str) -> None:
        self.warnings.append(message)

    def cannot_check(self, message: str, action: str) -> None:
        if not any(item.startswith(message) for item in self.incomplete):
            self.incomplete.append(message + "\n  Fix: " + action)


def normalize_relative(value: object, label: str, findings: Findings) -> str | None:
    if not isinstance(value, str) or not value.strip():
        findings.error(f"{label}: expected a non-empty archive-relative path")
        return None
    path = value.strip().replace("\\", "/")
    pure = PurePosixPath(path)
    if pure.is_absolute() or ".." in pure.parts or path.startswith("./"):
        findings.error(f"{label}: unsafe or non-canonical path: {value!r}")
        return None
    if not SAFE_RELATIVE_RE.fullmatch(path):
        findings.error(f"{label}: path contains unsupported characters: {value!r}")
        return None
    return str(pure)


class Source:
    def names(self) -> set[str]:
        raise NotImplementedError

    def read_bytes(self, name: str) -> bytes:
        raise NotImplementedError

    def exists(self, name: str) -> bool:
        return name in self.names()

    def read_text(self, name: str) -> str:
        return self.read_bytes(name).decode("utf-8")

    def read_prefix(self, name: str, size: int) -> bytes:
        return self.read_bytes(name)[:size]

    def size(self, name: str) -> int:
        return len(self.read_bytes(name))


class EmptySource(Source):
    def names(self) -> set[str]:
        return set()

    def read_bytes(self, name: str) -> bytes:
        raise FileNotFoundError(name)


class DirectorySource(Source):
    def __init__(self, root: Path) -> None:
        self.root = root.resolve()
        self._names = set()
        for directory, dirs, files in os.walk(self.root):
            dirs[:] = [name for name in dirs if name not in WORKSPACE_ONLY_DIRS]
            for name in files:
                path = Path(directory) / name
                if name not in WORKSPACE_ONLY_FILES and path.is_file():
                    self._names.add(path.relative_to(self.root).as_posix())

    def names(self) -> set[str]:
        return self._names

    def read_bytes(self, name: str) -> bytes:
        return (self.root / name).read_bytes()

    def read_prefix(self, name: str, size: int) -> bytes:
        with (self.root / name).open("rb") as handle:
            return handle.read(size)

    def size(self, name: str) -> int:
        return (self.root / name).stat().st_size


class ZipSource(Source):
    def __init__(self, path: Path, findings: Findings) -> None:
        self.archive = zipfile.ZipFile(path)
        infos = [i for i in self.archive.infolist() if not i.is_dir()]
        if len(infos) > MAX_FILES:
            findings.error(f"archive contains {len(infos)} files; limit is {MAX_FILES}")
        if sum(i.file_size for i in infos) > MAX_UNCOMPRESSED_BYTES:
            findings.error("archive exceeds the uncompressed-size safety limit")
        self._names: set[str] = set()
        self._sizes: dict[str, int] = {}
        folded: set[str] = set()
        for info in infos:
            normalized = normalize_relative(info.filename, "ZIP entry", findings)
            if normalized is None:
                continue
            if normalized in self._names or normalized.casefold() in folded:
                findings.error(f"duplicate or case-colliding ZIP entry: {normalized}")
            self._names.add(normalized)
            self._sizes[normalized] = info.file_size
            folded.add(normalized.casefold())
            mode = (info.external_attr >> 16) & 0o170000
            if mode == 0o120000:
                findings.error(f"symbolic links are not allowed in the ZIP: {normalized}")

    def names(self) -> set[str]:
        return self._names

    def read_bytes(self, name: str) -> bytes:
        return self.archive.read(name)

    def read_prefix(self, name: str, size: int) -> bytes:
        with self.archive.open(name) as handle:
            return handle.read(size)

    def size(self, name: str) -> int:
        return self._sizes[name]


def required_map(parent: object, label: str, findings: Findings) -> dict:
    if not isinstance(parent, dict):
        findings.error(f"{label}: expected an object")
        return {}
    return parent


def required_list(parent: dict, key: str, label: str, findings: Findings) -> list:
    value = parent.get(key)
    if not isinstance(value, list):
        findings.error(f"{label}.{key}: expected a list")
        return []
    return value


def required_string(parent: dict, key: str, label: str, findings: Findings) -> str:
    value = parent.get(key)
    if not isinstance(value, str) or not value.strip():
        findings.error(f"{label}.{key}: expected a non-empty string")
        return ""
    return value.strip()


def required_bool(parent: dict, key: str, label: str, findings: Findings) -> bool | None:
    value = parent.get(key)
    if not isinstance(value, bool):
        findings.error(f"{label}.{key}: expected true or false")
        return None
    return value


def check_date(value: object, label: str, findings: Findings) -> None:
    if not isinstance(value, str):
        findings.error(f"{label}: expected YYYY-MM-DD")
        return
    try:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
            raise ValueError("date format")
        dt.date.fromisoformat(value)
    except ValueError:
        findings.error(f"{label}: expected YYYY-MM-DD, got {value!r}")


def check_file(
    source: Source,
    value: object,
    label: str,
    findings: Findings,
    *,
    final: bool,
    extensions: set[str] | None = None,
    pdf: bool = False,
) -> str | None:
    name = normalize_relative(value, label, findings)
    if name is None:
        return None
    findings.referenced.add(name)
    if not source.exists(name):
        findings.error(f"{label}: referenced file does not exist: {name}")
        return name
    suffix = PurePosixPath(name).suffix.lower()
    if final and extensions and suffix not in extensions:
        findings.error(f"{label}: expected one of {sorted(extensions)}, got {suffix or 'no extension'}")
    prefix = source.read_prefix(name, 5) if final else b""
    if final and not prefix and not label.startswith(("submission.supporting_artifacts", "submission.evidence_manifest")):
        findings.error(f"{label}: empty file: {name}")
    if final and pdf and not prefix.startswith(b"%PDF-"):
        findings.error(f"{label}: file does not appear to be a PDF: {name}")
    return name


def check_optional_file(
    source: Source,
    value: object,
    label: str,
    findings: Findings,
    *,
    final: bool,
    extensions: set[str] | None = None,
    pdf: bool = False,
) -> str | None:
    if value is None:
        return None
    return check_file(source, value, label, findings, final=final, extensions=extensions, pdf=pdf)


def check_brief(source: Source, path: str, findings: Findings, *, final: bool = True) -> None:
    try:
        text = source.read_text(path)
    except (UnicodeDecodeError, KeyError, OSError):
        findings.error(f"{path}: must be UTF-8 text")
        return
    headings = re.findall(r"^##\s+(.+?)\s*$", text, flags=re.M)
    if headings != ["Product value case", "Engineering credibility checks"]:
        findings.error(
            f"{path}: must contain exactly these H2 headings in order: "
            "'Product value case', 'Engineering credibility checks'"
        )
    if UNSAFE_MD_RE.search(text) or unsafe_links(text):
        findings.error(f"{path}: contains disallowed active HTML or unsafe URI content")
    if final:
        sections = re.split(r"^##\s+(.+?)\s*$", text, flags=re.M)
        for index in range(1, len(sections), 2):
            heading, body = sections[index], sections[index + 1].strip()
            if not body:
                findings.error(f"{path}: no content under {heading!r}")
            elif " ".join(body.split()) in TEMPLATE_BRIEF_SECTIONS:
                findings.error(f"{path}: template placeholder remains under {heading!r}")


def check_course_rubric_review(review: object, label: str, findings: Findings, *, final: bool,
                               version_expected: str = RUBRIC_VERSION,
                               criteria: tuple[str, ...] = RUBRIC_CRITERIA) -> None:
    """Milestone 2 and 3 virtual-persona review: the PERSONA_REVIEW ratings on the course rubric."""
    RUBRIC_VERSION, RUBRIC_CRITERIA = version_expected, criteria
    span = f"{criteria[0]} through {criteria[-1]}"
    data = required_map(review, label, findings)
    version = required_string(data, "rubric_version", label, findings)
    if version and version != RUBRIC_VERSION and not (not final and contains_placeholder(version)):
        findings.error(f"{label}.rubric_version: expected {RUBRIC_VERSION!r}",
                       f"Set rubric_version to {RUBRIC_VERSION!r}, the version printed in the review prompt.")
    ratings = required_list(data, "ratings", label, findings)
    if not ratings:
        findings.error(f"{label}.ratings: at least one rubric rating is required")
    seen: set[str] = set()
    for index, item in enumerate(ratings):
        item_label = f"{label}.ratings[{index}]"
        row = required_map(item, item_label, findings)
        criterion = required_string(row, "criterion_id", item_label, findings)
        if criterion and criterion not in RUBRIC_CRITERIA:
            findings.error(f"{item_label}.criterion_id: expected one of {list(RUBRIC_CRITERIA)}; got {criterion!r}",
                           f"Use the criterion IDs exactly as printed in the review prompt ({span}).")
        rating = row.get("rating")
        if not (type(rating) is int and 1 <= rating <= 5) and rating != INSUFFICIENT_EVIDENCE and not (not final and contains_placeholder(rating)):
            findings.error(f"{item_label}.rating: expected a whole number 1-5 or 'insufficient_evidence'; got {rating!r}",
                           "Transcribe the rating exactly from PERSONA_REVIEW: a whole number 1-5 without quotes, or \"insufficient_evidence\".")
        if criterion in seen:
            findings.error(f"{item_label}.criterion_id: duplicate criterion {criterion!r}")
        seen.add(criterion)
    if ratings and seen & set(RUBRIC_CRITERIA):
        missing = [criterion for criterion in RUBRIC_CRITERIA if criterion not in seen]
        if missing:
            findings.error(f"{label}.ratings: missing rubric criteria {missing}",
                           f"Record one rating for every criterion {span}, as given in PERSONA_REVIEW.")
    comment = data.get("optional_comment_exact")
    if comment is not None and not isinstance(comment, str):
        findings.error(f"{label}.optional_comment_exact: expected a string or null")
    if data.get("source_review_turn_label") != "PERSONA_REVIEW":
        findings.error(f"{label}.source_review_turn_label: expected 'PERSONA_REVIEW'")


def check_stakeholder_feedback(source: Source, feedback: object, label: str, findings: Findings, *, final: bool) -> None:
    """Milestone 2 real path: feedback in the stakeholder's own email or signed PDF, in any format."""
    data = required_map(feedback, label, findings)
    method = data.get("source_method")
    if not isinstance(method, str) or method not in FEEDBACK_SOURCE_METHODS:
        findings.error(f"{label}.source_method: expected 'email' or 'signed_pdf'",
                       "Use 'email' for the stakeholder's feedback email saved as a PDF, or 'signed_pdf' for a document the stakeholder signed.")
    if data.get("feedback_pdf") is None:
        findings.error(f"{label}.feedback_pdf: required; the stakeholder's own feedback email or signed PDF",
                       "Ask the stakeholder to send their feedback by email (save it as a PDF) or to sign a feedback document, "
                       "place the PDF in their evidence folder, and set feedback_pdf plus its evidence_manifest entry. "
                       "Your recording or summary does not replace it, and an agreement or consent email is not feedback.")
    else:
        check_file(source, data.get("feedback_pdf"), f"{label}.feedback_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
    ratings = data.get("optional_ratings")
    if ratings is not None and not (isinstance(ratings, list) and all(isinstance(row, dict) for row in ratings)):
        findings.error(f"{label}.optional_ratings: expected null or a list of objects",
                       "Leave optional_ratings as null, or list any ratings the stakeholder gave as objects such as "
                       "{\"criterion_id\": \"SR-1\", \"rating\": 4}. Ratings are optional; any rubric or none is accepted.")


def check_final_stakeholder_feedback(source: Source, feedback: object, label: str, findings: Findings, *, final: bool) -> None:
    """Milestone 3 real path: the stakeholder's own feedback PDF plus relaxed SF-1..SF-6 ratings.

    Missing feedback is an error. Missing or n/a ratings are warnings: the stakeholder may decline
    to rate, and ratings never affect the grade.
    """
    data = required_map(feedback, label, findings)
    method = data.get("source_method")
    if not isinstance(method, str) or method not in FEEDBACK_SOURCE_METHODS:
        findings.error(f"{label}.source_method: expected 'email' or 'signed_pdf'",
                       "Use 'signed_pdf' for the completed stakeholder feedback form (or another document the stakeholder signed), "
                       "or 'email' for the stakeholder's feedback email saved as a PDF.")
    if data.get("feedback_pdf") is None:
        findings.error(f"{label}.feedback_pdf: required; the stakeholder's own feedback email or signed PDF",
                       "Send the stakeholder forms/stakeholder-final-feedback-form.pdf (or ask for feedback by email), place the "
                       "signed PDF or saved email in their evidence folder, and set feedback_pdf plus its evidence_manifest entry. "
                       "Your recording or summary does not replace it.")
    else:
        check_file(source, data.get("feedback_pdf"), f"{label}.feedback_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
    version = data.get("rubric_version")
    if version != FINAL_RUBRIC_VERSION and not (not final and contains_placeholder(version)):
        findings.error(f"{label}.rubric_version: expected {FINAL_RUBRIC_VERSION!r}",
                       f"Set rubric_version to {FINAL_RUBRIC_VERSION!r}, the version printed on the stakeholder feedback form.")
    ratings = data.get("ratings")
    if ratings is None:
        ratings = []
    if not isinstance(ratings, list):
        findings.error(f"{label}.ratings: expected a list of {{criterion_id, rating}} objects")
        ratings = []
    seen: dict[str, object] = {}
    for index, item in enumerate(ratings):
        item_label = f"{label}.ratings[{index}]"
        row = required_map(item, item_label, findings)
        criterion = row.get("criterion_id")
        if criterion not in FINAL_RUBRIC_CRITERIA:
            findings.error(f"{item_label}.criterion_id: expected one of {list(FINAL_RUBRIC_CRITERIA)}; got {criterion!r}")
            continue
        if criterion in seen:
            findings.error(f"{item_label}.criterion_id: duplicate criterion {criterion!r}")
        rating = row.get("rating")
        if not (type(rating) is int and 1 <= rating <= 5) and rating != REAL_NOT_APPLICABLE and not (not final and contains_placeholder(rating)):
            findings.error(f"{item_label}.rating: expected a whole number 1-5 or 'n/a'; got {rating!r}",
                           "Copy the stakeholder's rating as a whole number 1-5 without quotes, or \"n/a\" if they did not rate it.")
        seen[criterion] = rating
    missing = [criterion for criterion in FINAL_RUBRIC_CRITERIA if criterion not in seen]
    unrated = [criterion for criterion, rating in seen.items() if rating == REAL_NOT_APPLICABLE]
    if missing:
        findings.warn(f"{label}.ratings: no rating recorded for {missing}. Ask the stakeholder to rate every statement; "
                      "record \"n/a\" for any they decline to rate.")
    if unrated and len(unrated) == len(FINAL_RUBRIC_CRITERIA):
        findings.warn(f"{label}.ratings: every statement is n/a. Ratings are requested from real stakeholders; "
                      "confirm that the stakeholder declined to rate.")
    comment = data.get("optional_comment_exact")
    if comment is not None and not isinstance(comment, str):
        findings.error(f"{label}.optional_comment_exact: expected a string or null")


def check_stakeholder_release(source: Source, release: object, label: str, findings: Findings, *, final: bool) -> None:
    """Milestone 3 real path: the stakeholder's signed showcase release. Missing means nothing is released."""
    if release is None:
        findings.warn(f"{label}: no stakeholder showcase release recorded; nothing about this product will be publicly released.")
        return
    data = required_map(release, label, findings)
    pdf = data.get("release_pdf")
    if pdf is None:
        findings.warn(f"{label}.release_pdf: no signed stakeholder showcase release; nothing about this product will be "
                      "publicly released. To allow release, have the stakeholder sign forms/stakeholder-showcase-release.pdf.")
        return
    check_file(source, pdf, f"{label}.release_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
    decision = data.get("stakeholder_decision")
    if decision not in STAKEHOLDER_DECISIONS and not (not final and contains_placeholder(decision)):
        findings.error(f"{label}.stakeholder_decision: expected one of {sorted(STAKEHOLDER_DECISIONS)}; got {decision!r}",
                       "Copy the stakeholder's choice from the signed release: none, student_level, or lower_level.")
    lower = data.get("lower_level")
    if decision == "lower_level" and lower not in RELEASE_LEVELS:
        findings.error(f"{label}.lower_level: required when stakeholder_decision is 'lower_level'; expected one of {list(RELEASE_LEVELS)}")
    if decision != "lower_level" and lower is not None:
        findings.error(f"{label}.lower_level: must be null unless stakeholder_decision is 'lower_level'")
    for key in ("name_allowed", "organization_allowed"):
        required_bool(data, key, label, findings)
    display = data.get("organization_display")
    if data.get("organization_allowed") is True and not (isinstance(display, str) and display.strip()):
        findings.error(f"{label}.organization_display: give the organization name as the stakeholder wrote it on the release")
    if data.get("organization_allowed") is not True and display is not None:
        findings.error(f"{label}.organization_display: must be null unless organization_allowed is true")


def check_agreement(source: Source, agreement: object, label: str, findings: Findings, *, final: bool) -> None:
    data = required_map(agreement, label, findings)
    kind = data.get("kind")
    if not isinstance(kind, str) or kind not in {"individual", "shared"}:
        findings.error(f"{label}.kind: expected 'individual' or 'shared'")
    method = data.get("approval_method")
    if not isinstance(method, str) or method not in {"signed_form", "email"}:
        findings.error(f"{label}.approval_method: expected 'signed_form' or 'email'")
    check_file(source, data.get("agreement_pdf"), f"{label}.agreement_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
    email_pdf = check_optional_file(source, data.get("approval_email_pdf"), f"{label}.approval_email_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
    if method == "email" and email_pdf is None:
        findings.error(f"{label}.approval_email_pdf: required when approval_method is 'email'")
    if method == "signed_form" and data.get("approval_email_pdf") is not None:
        findings.warn(f"{label}.approval_email_pdf: allowed but not required for a signed-form approval")
    if kind == "shared":
        count = data.get("shared_student_count")
        if type(count) is not int or count < 2:
            findings.error(f"{label}.shared_student_count: expected an integer of at least 2; got {count!r}")
            count = 2
        required_string(data, "shared_group_id", label, findings)
        additional = required_list(data, "additional_agreement_pdfs", label, findings)
        for index, path in enumerate(additional):
            check_file(source, path, f"{label}.additional_agreement_pdfs[{index}]", findings, final=final, extensions={".pdf"}, pdf=True)
        unique = {path for path in additional if isinstance(path, str) and path != data.get("agreement_pdf")}
        if len(unique) != len(additional):
            findings.error(f"{label}.additional_agreement_pdfs: duplicate or reused primary agreement; each additional agreement must be a distinct file")
        required_additional = (count + 3) // 4 - 1
        if len(unique) < required_additional:
            findings.error(
                f"{label}.additional_agreement_pdfs: {count} shared students require "
                f"at least {required_additional} additional shared agreement PDF(s)"
            )


def check_real_path(source: Source, root: dict, milestone: int, findings: Findings, *, final: bool) -> None:
    stakeholders = required_list(root, "real_stakeholders", "submission", findings)
    if not stakeholders:
        findings.error("submission.real_stakeholders: at least one stakeholder is required")
    ids: set[str] = set()
    for index, item in enumerate(stakeholders):
        label = f"submission.real_stakeholders[{index}]"
        data = required_map(item, label, findings)
        sid = required_string(data, "stakeholder_id", label, findings)
        if sid in ids:
            findings.error(f"{label}.stakeholder_id: duplicate ID {sid!r}")
        ids.add(sid)
        required_string(data, "name", label, findings)
        email = required_string(data, "email", label, findings)
        if email and not EMAIL_RE.fullmatch(email):
            findings.error(f"{label}.email: invalid email address")
        required_string(data, "role_and_affiliation", label, findings)
        required_string(data, "direct_interest", label, findings)
        relationship = data.get("relationship")
        if not isinstance(relationship, str) or relationship not in ALLOWED_RELATIONSHIPS:
            findings.error(f"{label}.relationship: expected one of {sorted(ALLOWED_RELATIONSHIPS)}")
        if required_bool(data, "is_purdue_student", label, findings) is True:
            findings.error(f"{label}.is_purdue_student: Purdue students are not eligible real stakeholders")
        check_file(source, data.get("stakeholder_brief_pdf"), f"{label}.stakeholder_brief_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
        check_agreement(source, data.get("agreement"), f"{label}.agreement", findings, final=final)
        validation = required_map(data.get("validation"), f"{label}.validation", findings)
        method = validation.get("method")
        if not isinstance(method, str) or method not in {"institutional_email", "personal_email_audio"}:
            findings.error(f"{label}.validation.method: expected 'institutional_email' or 'personal_email_audio'")
        audio = check_optional_file(
            source,
            validation.get("audio_file"),
            f"{label}.validation.audio_file",
            findings,
            final=final,
            extensions=AUDIO_EXTENSIONS,
        )
        if method == "personal_email_audio" and audio is None:
            findings.error(f"{label}.validation.audio_file: required for personal-email validation")

        if milestone == 2:
            check_review_session(source, data.get("review_session"), f"{label}.review_session", findings, final=final)
            check_stakeholder_feedback(source, data.get("stakeholder_feedback"), f"{label}.stakeholder_feedback", findings, final=final)
        elif milestone == 3:
            check_review_session(source, data.get("review_session"), f"{label}.review_session", findings, final=final)
            check_final_stakeholder_feedback(source, data.get("stakeholder_feedback"), f"{label}.stakeholder_feedback", findings, final=final)
            check_stakeholder_release(source, data.get("showcase_release"), f"{label}.showcase_release", findings, final=final)


def check_recording(
    source: Source,
    value: object,
    label: str,
    findings: Findings,
    *,
    final: bool,
    extensions: set[str] = RECORDING_EXTENSIONS,
    size_action: str = RECORDING_SIZE_ACTION,
) -> str | None:
    """One recording file of at most 100 MB (MAX_RECORDING_BYTES)."""
    name = check_file(source, value, label, findings, final=final, extensions=extensions)
    if name and source.exists(name):
        size = source.size(name)
        if size > MAX_RECORDING_BYTES:
            findings.error(
                f"{label}: recording is {size / 1024**2:.1f} MB; each recording must be at most 100 MB: {name}",
                size_action,
            )
    return name


def check_session_summary(source: Source, path: str, findings: Findings) -> None:
    """A written review-session summary. Headings are suggested, not required."""
    try:
        text = source.read_text(path)
    except (UnicodeDecodeError, KeyError, OSError):
        findings.error(f"{path}: must be UTF-8 text")
        return
    if not text.strip():
        findings.error(f"{path}: empty review-session summary")
        return
    if UNSAFE_MD_RE.search(text) or unsafe_links(text):
        findings.error(f"{path}: contains disallowed active HTML or unsafe URI content")
    sections = re.split(r"^##\s+(.+?)\s*$", text, flags=re.M)
    for index in range(1, len(sections), 2):
        if " ".join(sections[index + 1].split()) in TEMPLATE_MEETING_SUMMARY_SECTIONS:
            findings.error(f"{path}: template placeholder remains under {sections[index]!r}")


def check_review_session(source: Source, session: object, label: str, findings: Findings, *, final: bool) -> None:
    """Milestone 2 real path: a full recording, a detailed written summary, or both."""
    data = required_map(session, label, findings)
    recording, summary = data.get("recording_file"), data.get("summary_file")
    if recording is None and summary is None:
        findings.error(
            f"{label}: provide recording_file, summary_file, or both; neither is set",
            "Document the review session with its full audio or video recording (100 MB or smaller) or a detailed "
            "written summary (forms/review-session-summary-guide.md), add the file to this stakeholder's evidence "
            "folder, and set the pointer plus its evidence_manifest entry.",
        )
    if recording is not None:
        check_recording(source, recording, f"{label}.recording_file", findings, final=final)
    if summary is not None:
        name = check_file(source, summary, f"{label}.summary_file", findings, final=final,
                          extensions=SESSION_SUMMARY_EXTENSIONS,
                          pdf=isinstance(summary, str) and summary.lower().endswith(".pdf"))
        if final and name and source.exists(name) and name.lower().endswith(".md"):
            check_session_summary(source, name, findings)


def check_presentation(source: Source, root: dict, findings: Findings, *, final: bool) -> None:
    """Milestone 2 and 3 virtual path: one video presenting the product (slides, demonstration, or both)."""
    data = required_map(root.get("presentation"), "submission.presentation", findings)
    value = data.get("video_file")
    label = "submission.presentation.video_file"
    if final and isinstance(value, str) and PurePosixPath(value).suffix.lower() in AUDIO_EXTENSIONS:
        findings.error(
            f"{label}: an audio-only file does not satisfy the presentation requirement: {value}",
            "Record the presentation as a video (.mp4, .mov, or .webm) that shows your slides, a demonstration, "
            "or both. If the file is too large, compress the video rather than removing the picture.",
        )
        name = normalize_relative(value, label, findings)
        if name:
            findings.referenced.add(name)
        return
    check_recording(source, value, label, findings, final=final,
                    extensions=VIDEO_EXTENSIONS, size_action=PRESENTATION_SIZE_ACTION)


def pdf_extract_worker() -> int:
    """Child process: read one PDF on stdin and print per-page text as JSON.

    Runs separately so a hostile or very large PDF cannot hang or exhaust the
    checker; the parent bounds its time and memory.
    """
    data = sys.stdin.buffer.read()
    try:
        from pypdf import PdfReader
    except Exception:  # noqa: BLE001 - missing or broken install
        print(json.dumps({"status": "missing_extractor"}))
        return 0
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            try:
                opened = reader.decrypt("")
            except Exception:  # noqa: BLE001
                opened = 0
            if not opened:
                print(json.dumps({"status": "encrypted"}))
                return 0
        pages = []
        total = len(reader.pages)
        for page in list(reader.pages)[:MAX_TRANSCRIPT_PAGES]:
            try:
                text = page.extract_text() or ""
            except Exception:  # noqa: BLE001 - one bad page is a diagnostic, not a crash
                text = ""
            try:
                images = len(page.images)
            except Exception:  # noqa: BLE001
                images = 0
            pages.append({"text": text, "images": images})
        print(json.dumps({"status": "ok", "page_count": total, "pages": pages}))
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"status": "unreadable", "error": type(exc).__name__}))
    return 0


def _limit_child_resources() -> None:
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (PDF_EXTRACT_MEMORY_BYTES, PDF_EXTRACT_MEMORY_BYTES))
    resource.setrlimit(resource.RLIMIT_CPU, (PDF_EXTRACT_TIMEOUT_SECONDS, PDF_EXTRACT_TIMEOUT_SECONDS + 5))


_EXTRACTED: dict[str, dict] = {}


def extract_pdf_pages(data: bytes) -> dict:
    """Extract per-page text in a bounded child process. Never raises."""
    key = hashlib.sha256(data).hexdigest()
    if key not in _EXTRACTED:
        _EXTRACTED[key] = _extract_pdf_pages(data)
    return _EXTRACTED[key]


def _extract_pdf_pages(data: bytes) -> dict:
    command = [sys.executable, *(["-I"] if sys.flags.isolated else []), str(Path(__file__).resolve()), "--extract-pdf-text"]
    try:
        process = subprocess.run(
            command, input=data, capture_output=True, timeout=PDF_EXTRACT_TIMEOUT_SECONDS,
            preexec_fn=_limit_child_resources if os.name == "posix" else None,
        )
    except subprocess.TimeoutExpired:
        return {"status": "timeout"}
    except OSError:
        return {"status": "missing_extractor"}
    try:
        result = json.loads(process.stdout)
    except ValueError:
        # Killed for exceeding the memory or CPU bound, or crashed while parsing.
        return {"status": "unreadable", "error": f"exit {process.returncode}"}
    return result if isinstance(result, dict) else {"status": "unreadable"}


# A one-page PDF containing the text SELFTEST, used to confirm the extractor works.
SELFTEST_TEXT = "SELFTEST"


def minimal_text_pdf(lines: list[str]) -> bytes:
    """Build a small valid PDF with one page of Helvetica text per list entry."""
    objects = ["<< /Type /Catalog /Pages 2 0 R >>", None, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    kids = []
    for line in lines:
        escaped = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        stream = f"BT /F1 12 Tf 72 720 Td ({escaped}) Tj ET".encode("latin-1")
        objects.append(f"<< /Length {len(stream)} >>\nstream\n" + stream.decode("latin-1") + "\nendstream")
        objects.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {len(objects)} 0 R >>")
        kids.append(f"{len(objects)} 0 R")
    objects[1] = f"<< /Type /Pages /Kids [{' '.join(kids)}] /Count {len(kids)} >>"
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n".encode("latin-1")
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode()
    out += "".join(f"{offset:010d} 00000 n \n" for offset in offsets).encode()
    out += f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return bytes(out)


_EXTRACTOR_READY: bool | None = None


def pdf_extractor_ready() -> bool:
    """True when the PDF extractor is installed and extracts a known page correctly."""
    global _EXTRACTOR_READY
    if _EXTRACTOR_READY is None:
        result = extract_pdf_pages(minimal_text_pdf([SELFTEST_TEXT]))
        pages = result.get("pages") if result.get("status") == "ok" else None
        _EXTRACTOR_READY = bool(pages) and SELFTEST_TEXT in str(pages[0].get("text"))
    return _EXTRACTOR_READY


def check_transcript_text(source: Source, name: str, label: str, findings: Findings) -> None:
    """Milestone 2 and 3 virtual path: the transcript PDF must carry extractable conversation text.

    Structural only. The course prompt names just turns 1 and 5, so labels for
    turns 2-4 show that conversation text, not only a cover page or the pasted
    prompt, is extractable. Completeness and faithfulness remain manual review.
    """
    if not pdf_extractor_ready():
        findings.cannot_check(
            f"transcript text check did not run: the PDF text extractor ({PDF_EXTRACTOR}) is not installed or not working",
            EXTRACTOR_ACTION,
        )
        return
    result = extract_pdf_pages(source.read_bytes(name))
    status = result.get("status")
    if status == "encrypted":
        findings.error(f"{label}: transcript PDF is password-protected and its text cannot be read: {name}",
                       "Export the chat again without a password. " + TRANSCRIPT_TEXT_ACTION)
        return
    if status != "ok" or not isinstance(result.get("pages"), list):
        reason = "took too long to read" if status == "timeout" else "could not be read as a PDF"
        findings.error(f"{label}: transcript PDF {reason}: {name}", TRANSCRIPT_TEXT_ACTION)
        return
    pages = result["pages"]
    text = "\n".join(str(page.get("text", "")) for page in pages)
    questions = {int(n) for n in QUESTION_LABEL_RE.findall(text)} & REQUIRED_TURNS
    answers = {int(n) for n in ANSWER_LABEL_RE.findall(text)} & REQUIRED_TURNS
    image_pages = [index + 1 for index, page in enumerate(pages)
                   if page.get("images") and len("".join(str(page.get("text", "")).split())) < IMAGE_PAGE_TEXT_CHARS]
    if not (questions | answers) & CONVERSATION_ONLY_TURNS:
        where = f" (pages {', '.join(map(str, image_pages))} appear to be images)" if image_pages else ""
        findings.error(
            f"{label}: no conversation text could be extracted from the transcript PDF; "
            f"the PERSONA_Q and STUDENT_A turns were not found as selectable text{where}: {name}",
            TRANSCRIPT_TEXT_ACTION,
        )
        return
    missing = [f"PERSONA_Q0{n}" for n in sorted(REQUIRED_TURNS - questions)]
    missing += [f"STUDENT_A0{n}" for n in sorted(REQUIRED_TURNS - answers)]
    if missing:
        findings.warn(f"{label}: these turn labels were not found in the extracted text: {', '.join(missing)}. "
                      f"If those turns are screenshots or missing, export the complete chat as selectable text: {name}")
    if image_pages:
        findings.warn(f"{label}: pages {', '.join(map(str, image_pages))} contain images but little selectable text. "
                      f"This is fine for attached images; conversation turns must be selectable text: {name}")
    if result.get("page_count", len(pages)) > len(pages):
        findings.warn(f"{label}: only the first {len(pages)} pages were text-checked: {name}")


def check_prototype(source: Source, root: dict, artifacts: list, findings: Findings, *, final: bool) -> None:
    """Milestone 2: a declared prototype artifact plus a README explaining how to use it."""
    data = required_map(root.get("prototype"), "submission.prototype", findings)
    readme = check_file(source, data.get("readme_file"), "submission.prototype.readme_file", findings, final=final, extensions={".md"})
    included = {item.get("path") for item in artifacts if isinstance(item, dict) and item.get("location_type") == "included"}
    if readme and readme not in included:
        findings.error(f"submission.prototype.readme_file: {readme} must also appear as an included entry in supporting_artifacts",
                       "Add a supporting_artifacts entry for the prototype README with kind 'prototype_readme' and the same path.")
    if final and readme and source.exists(readme):
        try:
            text = source.read_text(readme)
        except (UnicodeDecodeError, KeyError, OSError):
            findings.error(f"{readme}: must be UTF-8 text")
            text = None
        if text is not None:
            if not text.strip():
                findings.error(f"{readme}: empty prototype README")
            elif " ".join(text.split()) in TEMPLATE_PROTOTYPE_README_TEXTS:
                findings.error(f"{readme}: template placeholder remains in the prototype README")
            if UNSAFE_MD_RE.search(text) or unsafe_links(text):
                findings.error(f"{readme}: contains disallowed active HTML or unsafe URI content")
    if not any(isinstance(item, dict) and item.get("kind") == "prototype"
               and (item.get("location_type") == "external" or item.get("path") != readme) for item in artifacts):
        findings.error("submission.supporting_artifacts: at least one artifact of kind 'prototype' is required in addition to the prototype README",
                       "Declare the prototype or preliminary result itself (code, notebook, model, results, or an external link) with kind 'prototype'.")


def check_readme(source: Source, path: str, label: str, templates: set[str], findings: Findings) -> None:
    """A student-written Markdown README: UTF-8, nonempty, not the unchanged template, no active content."""
    try:
        text = source.read_text(path)
    except (UnicodeDecodeError, KeyError, OSError):
        findings.error(f"{path}: must be UTF-8 text")
        return
    if not text.strip():
        findings.error(f"{path}: empty {label}")
    elif " ".join(text.split()) in templates:
        findings.error(f"{path}: template placeholder remains in the {label}")
    if UNSAFE_MD_RE.search(text) or unsafe_links(text):
        findings.error(f"{path}: contains disallowed active HTML or unsafe URI content")


def pitch_sentence_count(pitch: str) -> int:
    """Count sentences conservatively; common abbreviations do not end a sentence."""
    text = PITCH_ABBREVIATIONS.sub("ABBR", pitch.strip())
    return len([part for part in re.split(r"(?<=[.!?])[\"')\]]*\s+", text) if part.strip()])


def check_final_product(source: Source, root: dict, artifacts: list, findings: Findings, *, final: bool) -> None:
    """Milestone 3: the final product, its README, and a pitch of at most two sentences."""
    product = root.get("product") if isinstance(root.get("product"), dict) else {}
    pitch = required_string(product, "tldr_pitch", "submission.product", findings)
    if final and pitch and not contains_placeholder(pitch) and pitch_sentence_count(pitch) > 2:
        findings.error("submission.product.tldr_pitch: the pitch must be at most two sentences",
                       "Shorten the pitch to one or two sentences saying what the product is and why it matters. "
                       "If an abbreviation was miscounted as a sentence end, rephrase it.")
    data = required_map(root.get("final_product"), "submission.final_product", findings)
    readme = check_file(source, data.get("readme_file"), "submission.final_product.readme_file", findings, final=final, extensions={".md"})
    included = {item.get("path") for item in artifacts if isinstance(item, dict) and item.get("location_type") == "included"}
    if readme and readme not in included:
        findings.error(f"submission.final_product.readme_file: {readme} must also appear as an included entry in supporting_artifacts",
                       "Add a supporting_artifacts entry for the product README with kind 'product_readme' and the same path.")
    if final and readme and source.exists(readme):
        check_readme(source, readme, "final product README", TEMPLATE_PRODUCT_README_TEXTS, findings)
    if not any(isinstance(item, dict) and item.get("kind") == "product"
               and (item.get("location_type") == "external" or item.get("path") != readme) for item in artifacts):
        findings.error("submission.supporting_artifacts: at least one artifact of kind 'product' is required in addition to the final product README",
                       "Declare the final product itself (code, notebook, model, dataset, or an external link) with kind 'product'.")


def check_results(source: Source, root: dict, artifacts: list, findings: Findings, *, final: bool) -> None:
    """Milestone 3: a declared use case or evaluation with its README and at least one evidence artifact."""
    data = required_map(root.get("results"), "submission.results", findings)
    mode = data.get("mode")
    if mode not in RESULT_FOLDERS:
        findings.error(f"submission.results.mode: expected 'use_case' or 'evaluation'; got {mode!r}",
                       "Choose one results option: 'use_case' (Option A) or 'evaluation' (Option B).")
        return
    folder = RESULT_FOLDERS[mode]
    readme = check_file(source, data.get("readme_file"), "submission.results.readme_file", findings, final=final, extensions={".md"})
    if final and readme and not readme.startswith(folder):
        findings.error(f"submission.results.readme_file: the {mode} results README must be under {folder}: {readme}")
    included = {item.get("path") for item in artifacts if isinstance(item, dict) and item.get("location_type") == "included"}
    if readme and readme not in included:
        findings.error(f"submission.results.readme_file: {readme} must also appear as an included entry in supporting_artifacts",
                       f"Add a supporting_artifacts entry for the results README with kind '{RESULT_README_KINDS[mode]}' and the same path.")
    if final and readme and source.exists(readme):
        templates = TEMPLATE_USE_CASE_README_TEXTS if mode == "use_case" else TEMPLATE_EVALUATION_README_TEXTS
        check_readme(source, readme, "results README", templates, findings)
    evidence = [item for item in artifacts if isinstance(item, dict) and item.get("kind") == "results_evidence"
                and (item.get("location_type") == "external" or item.get("path") != readme)]
    if not evidence:
        findings.error("submission.supporting_artifacts: at least one artifact of kind 'results_evidence' is required",
                       f"Put the outputs, logs, screenshots, or result tables in {folder} and declare each with kind 'results_evidence'.")
    for item in evidence:
        path = item.get("path")
        if final and item.get("location_type") == "included" and isinstance(path, str) and not path.startswith(folder):
            findings.error(f"submission.supporting_artifacts: results_evidence file must be under {folder}: {path}")


def check_showcase_release(source: Source, root: dict, findings: Findings, *, final: bool) -> None:
    """Milestone 3: the student's showcase release. Never an error; a missing or unclear form means nothing is released."""
    value = root.get("showcase_release_file")
    nothing = "nothing about your product will be publicly released"
    if value is None:
        findings.warn(f"submission.showcase_release_file: no showcase release; {nothing}.")
        return
    name = normalize_relative(value, "submission.showcase_release_file", findings)
    if name is None:
        return
    if name != "showcase-release.md":
        findings.error("submission.showcase_release_file: must be exactly showcase-release.md at the ZIP root")
    if not source.exists(name):
        findings.warn(f"submission.showcase_release_file: {name} is missing; {nothing}.")
        return
    findings.referenced.add(name)
    try:
        text = source.read_text(name)
    except (UnicodeDecodeError, KeyError, OSError):
        findings.warn(f"{name}: showcase release is not readable UTF-8 text; {nothing}.")
        return
    if UNSAFE_MD_RE.search(text) or unsafe_links(text):
        findings.error(f"{name}: contains disallowed active HTML or unsafe URI content")
    checked = [level for level, label in RELEASE_LEVEL_LABELS.items()
               if re.search(rf"^\s*[-*]\s*\[[xX]\]\s*{re.escape(label)}\s*$", text, re.M)]
    if len(checked) != 1:
        findings.warn(f"{name}: showcase release must have exactly one level checked (found {len(checked)}); {nothing}.")
        return
    signed = re.search(r"^Student name \(typed\):[ \t]*\S", text, re.M)
    dated = re.search(r"^Date \(YYYY-MM-DD\):[ \t]*\d{4}-\d{2}-\d{2}\s*$", text, re.M)
    if not (signed and dated):
        findings.warn(f"{name}: type your name and the date (YYYY-MM-DD) at the bottom of the showcase release; "
                      f"until then, {nothing}.")


PERSONA_FIELDS = {
    "persona_id",
    "display_name",
    "role",
    "perspective_category",
    "setting",
    "relationship_to_product",
    "why_they_care",
    "current_workflow",
    "current_alternatives",
    "goals",
    "observable_success",
    "constraints",
    "adoption_authority",
    "knowledge_boundary",
    "evidence_threshold",
    "top_concerns",
    "distinct_from_other_personas",
    "grounded_facts_and_sources",
    "plausible_assumptions",
}


def check_virtual_path(source: Source, root: dict, milestone: int, findings: Findings, *, final: bool) -> None:
    personas = required_list(root, "virtual_personas", "submission", findings)
    if len(personas) != 3:
        findings.error(f"submission.virtual_personas: expected exactly 3 personas, found {len(personas)}")
    ids: set[str] = set()
    for index, item in enumerate(personas):
        label = f"submission.virtual_personas[{index}]"
        data = required_map(item, label, findings)
        for field in sorted(PERSONA_FIELDS):
            value = data.get(field)
            if field in {"current_alternatives", "goals", "observable_success", "constraints", "top_concerns", "grounded_facts_and_sources", "plausible_assumptions"}:
                if not isinstance(value, list) or not value or not all(isinstance(v, str) and v.strip() for v in value):
                    findings.error(f"{label}.{field}: expected a non-empty list of strings")
            else:
                required_string(data, field, label, findings)
        pid = str(data.get("persona_id", ""))
        if pid in ids:
            findings.error(f"{label}.persona_id: duplicate ID {pid!r}")
        ids.add(pid)
        session = required_map(data.get("session"), f"{label}.session", findings)
        baseline = session.get("minimum_model_baseline")
        if not isinstance(baseline, str) or baseline not in ALLOWED_MODEL_BASELINES:
            findings.error(
                f"{label}.session.minimum_model_baseline: expected one of "
                f"{sorted(ALLOWED_MODEL_BASELINES)}"
            )
        required_string(session, "model_exact", f"{label}.session", findings)
        if not isinstance(session.get("effort"), str) or session.get("effort") not in ALLOWED_EFFORTS:
            findings.error(f"{label}.session.effort: expected one of {sorted(ALLOWED_EFFORTS)}")
        model_attestation = required_bool(
            session,
            "student_attests_model_meets_or_exceeds_baseline",
            f"{label}.session",
            findings,
        )
        effort_attestation = required_bool(
            session,
            "student_attests_effort_medium_or_higher",
            f"{label}.session",
            findings,
        )
        if final and model_attestation is not True:
            findings.error(
                f"{label}.session.student_attests_model_meets_or_exceeds_baseline: "
                "must be true for a final submission"
            )
        if final and effort_attestation is not True:
            findings.error(
                f"{label}.session.student_attests_effort_medium_or_higher: "
                "must be true for a final submission"
            )
        if session.get("session_header_label") != "SESSION_CONFIGURATION":
            findings.error(f"{label}.session.session_header_label: expected 'SESSION_CONFIGURATION'")
        if any(type(session.get(key)) is not int or session.get(key) != 5 for key in ("question_count", "student_answer_count")):
            findings.error(f"{label}.session: question_count and student_answer_count must both equal 5 as integers; got {session.get('question_count')!r} and {session.get('student_answer_count')!r}")
        check_file(source, session.get("course_prompt_file"), f"{label}.session.course_prompt_file", findings, final=final, extensions={".txt", ".md"})
        transcript = check_file(source, session.get("transcript_pdf"), f"{label}.session.transcript_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
        if (milestone in (2, 3) and final and transcript and source.exists(transcript)
                and source.read_prefix(transcript, 5).startswith(b"%PDF-")):
            check_transcript_text(source, transcript, f"{label}.session.transcript_pdf", findings)
        check_file(source, session.get("model_selection_evidence_pdf"), f"{label}.session.model_selection_evidence_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
        share_url = session.get("optional_share_url")
        if share_url is not None and (not isinstance(share_url, str) or not share_url.startswith("https://")):
            findings.error(f"{label}.session.optional_share_url: expected an https URL or null")
        if milestone == 2:
            check_course_rubric_review(data.get("review"), f"{label}.review", findings, final=final)
        elif milestone == 3:
            check_course_rubric_review(data.get("review"), f"{label}.review", findings, final=final,
                                       version_expected=FINAL_RUBRIC_VERSION, criteria=FINAL_RUBRIC_CRITERIA)

def contains_placeholder(value: object) -> bool:
    if isinstance(value, str):
        return bool(PLACEHOLDER_RE.search(value))
    if isinstance(value, list):
        return any(contains_placeholder(item) for item in value)
    if isinstance(value, dict):
        return any(contains_placeholder(item) for item in value.values())
    return False


def build_summary(root: dict, source: Source, findings: Findings) -> dict:
    """Return a compact, non-evaluative summary of the declared submission."""
    student = root.get("student") if isinstance(root.get("student"), dict) else {}
    product = root.get("product") if isinstance(root.get("product"), dict) else {}
    artifacts = root.get("supporting_artifacts") if isinstance(root.get("supporting_artifacts"), list) else []
    evidence_manifest = root.get("evidence_manifest") if isinstance(root.get("evidence_manifest"), list) else []
    intake_decisions = root.get("intake_file_decisions") if isinstance(root.get("intake_file_decisions"), list) else []
    attestations = root.get("student_attestations") if isinstance(root.get("student_attestations"), dict) else {}

    artifact_rows = []
    for item in artifacts:
        if not isinstance(item, dict):
            continue
        artifact_rows.append(
            {
                "kind": item.get("kind"),
                "description": item.get("description"),
                "location_type": item.get("location_type"),
                "location": item.get("path") if item.get("location_type") == "included" else item.get("url"),
            }
        )

    evidence_rows = []
    for item in evidence_manifest:
        if not isinstance(item, dict):
            continue
        evidence_rows.append(
            {
                "evidence_id": item.get("evidence_id"),
                "kind": item.get("kind"),
                "description": item.get("description"),
                "path": item.get("path"),
            }
        )

    real_rows = []
    for item in root.get("real_stakeholders", []) if isinstance(root.get("real_stakeholders"), list) else []:
        if not isinstance(item, dict):
            continue
        agreement = item.get("agreement") if isinstance(item.get("agreement"), dict) else {}
        validation = item.get("validation") if isinstance(item.get("validation"), dict) else {}
        review = item.get("review") if isinstance(item.get("review"), dict) else {}
        review_status = item.get("review_status", "not applicable for Milestone 1")
        if root.get("milestone") in (2, 3):
            session = item.get("review_session") if isinstance(item.get("review_session"), dict) else {}
            feedback = item.get("stakeholder_feedback") if isinstance(item.get("stakeholder_feedback"), dict) else {}
            documented = [kind for kind, key in (("recording", "recording_file"), ("summary", "summary_file")) if session.get(key) is not None]
            review_status = f"session={'+'.join(documented) or 'none'}, feedback={feedback.get('source_method')}"
            review = {"ratings": feedback.get("optional_ratings" if root.get("milestone") == 2 else "ratings")}
            if root.get("milestone") == 3:
                release = item.get("showcase_release") if isinstance(item.get("showcase_release"), dict) else {}
                review_status += f", showcase_release={release.get('stakeholder_decision') if release.get('release_pdf') else 'none'}"
        real_rows.append(
            {
                "stakeholder_id": item.get("stakeholder_id"),
                "name": item.get("name"),
                "email": item.get("email"),
                "relationship": item.get("relationship"),
                "agreement_kind": agreement.get("kind"),
                "approval_method": agreement.get("approval_method"),
                "validation_method": validation.get("method"),
                "review_status": review_status,
                "rubric_rating_count": len(review.get("ratings", [])) if isinstance(review.get("ratings"), list) else 0,
            }
        )

    virtual_rows = []
    for item in root.get("virtual_personas", []) if isinstance(root.get("virtual_personas"), list) else []:
        if not isinstance(item, dict):
            continue
        session = item.get("session") if isinstance(item.get("session"), dict) else {}
        review = item.get("review") if isinstance(item.get("review"), dict) else {}
        virtual_rows.append(
            {
                "persona_id": item.get("persona_id"),
                "display_name": item.get("display_name"),
                "role": item.get("role"),
                "perspective_category": item.get("perspective_category"),
                "model_exact": session.get("model_exact"),
                "minimum_model_baseline": session.get("minimum_model_baseline"),
                "effort": session.get("effort"),
                "question_count": session.get("question_count"),
                "student_answer_count": session.get("student_answer_count"),
                "rubric_rating_count": len(review.get("ratings", [])) if isinstance(review.get("ratings"), list) else 0,
            }
        )

    prototype = root.get("prototype") if isinstance(root.get("prototype"), dict) else {}
    final_product = root.get("final_product") if isinstance(root.get("final_product"), dict) else {}
    results = root.get("results") if isinstance(root.get("results"), dict) else {}
    presentation = root.get("presentation") if isinstance(root.get("presentation"), dict) else {}
    attestation_keys = (
        "structured_information_is_accurate",
        "work_is_individual",
        "evidence_is_complete_and_unaltered",
        "no_material_misrepresentation",
    )
    return {
        "milestone": root.get("milestone"),
        "submission_mode": root.get("submission_mode"),
        "student": {
            "name": student.get("name"),
            "purdue_email": student.get("purdue_email"),
            "puid": student.get("puid"),
        },
        "product": {
            "title": product.get("title"),
            "stakeholder_path": product.get("stakeholder_path"),
            "brief_file": product.get("brief_file"),
            "tldr_pitch": product.get("tldr_pitch"),
        },
        "prototype_readme": prototype.get("readme_file"),
        "final_product_readme": final_product.get("readme_file"),
        "results": {"mode": results.get("mode"), "readme_file": results.get("readme_file")} if results else None,
        "showcase_release_file": root.get("showcase_release_file"),
        "presentation": {"video_file": presentation.get("video_file")} if presentation else None,
        "supporting_artifact_count": len(artifact_rows),
        "supporting_artifacts": artifact_rows,
        "evidence_manifest_count": len(evidence_rows),
        "evidence_manifest": evidence_rows,
        "intake_decision_count": len(intake_decisions),
        "real_stakeholder_count": len(real_rows),
        "real_stakeholders": real_rows,
        "virtual_persona_count": len(virtual_rows),
        "virtual_personas": virtual_rows,
        "attestations_true": sum(attestations.get(key) is True for key in attestation_keys),
        "attestations_expected": len(attestation_keys),
        "archive_file_count": len(source.names()),
        "referenced_file_count": len(findings.referenced),
        "referenced_files": sorted(findings.referenced),
        "evidence_file_count": sum(name.startswith("evidence/") and not name.endswith("README.md") for name in source.names()),
    }


def print_summary(summary: dict) -> None:
    product = summary["product"]
    student = summary["student"]
    print("\nSubmission summary (declared in submission.yaml)")
    print(f"  Milestone: {summary['milestone']} | mode: {summary['submission_mode']}")
    print(f"  Student: {student['name']} | {student['purdue_email']} | PUID {student['puid']}")
    print(f"  Product: {product['title']}")
    print(f"  Stakeholder path: {product['stakeholder_path']} | brief: {product['brief_file']}")
    if product.get("tldr_pitch"):
        print(f"  TL;DR: {product['tldr_pitch']}")
    if summary.get("prototype_readme"):
        print(f"  Prototype README: {summary['prototype_readme']}")
    if summary.get("final_product_readme"):
        print(f"  Final product README: {summary['final_product_readme']}")
    if summary.get("results"):
        print(f"  Results: {summary['results'].get('mode')} ({summary['results'].get('readme_file')})")
    if summary.get("presentation"):
        presentation = summary["presentation"]
        print(f"  Presentation video: {presentation.get('video_file')}")
    print(f"  Supporting artifacts declared: {summary['supporting_artifact_count']}")
    for item in summary["supporting_artifacts"]:
        print(
            f"    - {item['kind']}: {item['description']} "
            f"[{item['location_type']}: {item['location']}]"
        )
    print(f"  Evidence files declared: {summary['evidence_manifest_count']}")
    for item in summary["evidence_manifest"]:
        print(
            f"    - {item['evidence_id']} | {item['kind']}: "
            f"{item['description']} [included: {item['path']}]"
        )
    print(f"  Intake-file decisions recorded: {summary['intake_decision_count']}")
    if product["stakeholder_path"] == "real":
        print(f"  Real stakeholders declared: {summary['real_stakeholder_count']}")
        for item in summary["real_stakeholders"]:
            print(
                f"    - {item['stakeholder_id']}: {item['name']} | {item['email']} | "
                f"relationship={item['relationship']} | agreement={item['agreement_kind']}/"
                f"{item['approval_method']} | validation={item['validation_method']} | "
                f"review={item['review_status']} | ratings={item['rubric_rating_count']}"
            )
    elif product["stakeholder_path"] == "virtual":
        print(f"  Virtual personas declared: {summary['virtual_persona_count']}")
        for item in summary["virtual_personas"]:
            print(
                f"    - {item['persona_id']}: {item['display_name']} | {item['perspective_category']} | "
                f"model={item['model_exact']} (baseline={item['minimum_model_baseline']}, "
                f"effort={item['effort']}) | Q/A={item['question_count']}/"
                f"{item['student_answer_count']} | rubric ratings={item['rubric_rating_count']}"
            )
    print(
        f"  Files: {summary['archive_file_count']} in package | "
        f"{summary['referenced_file_count']} referenced | "
        f"{summary['evidence_file_count']} non-README evidence files"
    )
    print(
        f"  Final attestations currently true: {summary['attestations_true']}/"
        f"{summary['attestations_expected']}"
    )
    print("  This summary confirms declared structure, not truth or cross-file consistency.")


def check_layout(root: dict, findings: Findings) -> None:
    """Enforce the published file/folder conventions without reading evidence content."""
    def mapping(value):
        return value if isinstance(value, dict) else {}

    def rows(value):
        return value if isinstance(value, list) else []

    def under(value, folder, label):
        if isinstance(value, str) and value and not value.startswith(folder):
            findings.error(f"{label}: file must be under {folder}: {value}")

    product = mapping(root.get("product"))
    if isinstance(product.get("brief_file"), str) and product["brief_file"] != "brief.md":
        findings.error("submission.product.brief_file: must be exactly brief.md at the ZIP root")
    for i, item in enumerate(rows(root.get("supporting_artifacts"))):
        item = mapping(item)
        if item.get("location_type") == "included":
            under(item.get("path"), "supporting/", f"submission.supporting_artifacts[{i}].path")
    if product.get("stakeholder_path") == "real":
        for i, value in enumerate(rows(root.get("real_stakeholders"))):
            row = mapping(value)
            sid = row.get("stakeholder_id")
            if not isinstance(sid, str) or not sid or "/" in sid or sid in (".", ".."):
                findings.error(f"submission.real_stakeholders[{i}].stakeholder_id: must be a nonempty folder name without slashes")
                continue
            folder = f"evidence/real/{sid}/"
            label = f"submission.real_stakeholders[{i}]"
            under(row.get("stakeholder_brief_pdf"), folder, label + ".stakeholder_brief_pdf")
            for section, keys in (("agreement", ("agreement_pdf", "approval_email_pdf")),
                                  ("validation", ("audio_file",)), ("review", ("source_review_pdf",)),
                                  ("evaluation_session", ("recording_file", "waiver_pdf")),
                                  ("review_session", ("recording_file", "summary_file")),
                                  ("stakeholder_feedback", ("feedback_pdf",)),
                                  ("showcase_release", ("release_pdf",))):
                for key in keys:
                    under(mapping(row.get(section)).get(key), folder, f"{label}.{section}.{key}")
            for j, extra in enumerate(rows(mapping(row.get("agreement")).get("additional_agreement_pdfs"))):
                under(extra, folder, f"{label}.agreement.additional_agreement_pdfs[{j}]")
    elif product.get("stakeholder_path") == "virtual":
        for i, value in enumerate(rows(root.get("virtual_personas"))):
            row = mapping(value)
            pid = row.get("persona_id")
            if not isinstance(pid, str) or not pid or "/" in pid or pid in (".", ".."):
                findings.error(f"submission.virtual_personas[{i}].persona_id: must be a nonempty folder name without slashes")
                continue
            for key in ("transcript_pdf", "model_selection_evidence_pdf"):
                under(mapping(row.get("session")).get(key), f"evidence/virtual/{pid}/", f"submission.virtual_personas[{i}].session.{key}")
            under(mapping(row.get("session")).get("course_prompt_file"), "prompts/", f"submission.virtual_personas[{i}].session.course_prompt_file")
        if root.get("milestone") in (2, 3):
            under(mapping(root.get("presentation")).get("video_file"), "evidence/presentation/", "submission.presentation.video_file")
    if root.get("milestone") == 2:
        under(mapping(root.get("prototype")).get("readme_file"), "supporting/", "submission.prototype.readme_file")
    if root.get("milestone") == 3:
        under(mapping(root.get("final_product")).get("readme_file"), "supporting/product/", "submission.final_product.readme_file")
    for key in ("instructor_approval_email_pdf", "persona_change_approval_email_pdf"):
        under(mapping(root.get("path_transition")).get(key), "evidence/", f"submission.path_transition.{key}")


def validate(source: Source, findings: Findings, *, force_final: bool) -> tuple[dict, bool]:
    if not source.exists("submission.yaml"):
        findings.error("missing required root file: submission.yaml")
    if not source.exists("submission.yaml"):
        return {}, force_final
    try:
        root = strict_json(source.read_text("submission.yaml"))
    except (UnicodeDecodeError, ValueError) as exc:
        findings.error(f"submission.yaml: must be UTF-8 JSON-compatible YAML: {exc}")
        return {}, force_final
    root = required_map(root, "submission", findings)

    expected_milestone = None
    if source.exists("template-config.json"):
        try:
            config = strict_json(source.read_text("template-config.json"))
            expected_milestone = config["milestone"]
            if type(expected_milestone) is not int or expected_milestone not in (1, 2, 3):
                raise ValueError("milestone must be integer 1, 2, or 3")
        except Exception as exc:
            findings.error(f"template-config.json: invalid template metadata: {exc}")

    mode = root.get("submission_mode")
    if not isinstance(mode, str) or mode not in {"format_test", "final"}:
        findings.error("submission.submission_mode: expected 'format_test' or 'final'")
    final = force_final or mode == "final"
    if force_final and mode != "final":
        findings.error("submission.submission_mode must be 'final' for final validation")
    if final and contains_placeholder(root):
        findings.error("submission.yaml contains REPLACE/PLACEHOLDER/CHOOSE/COURSE-DEFINED text")

    if root.get("schema_version") != "1.0-draft":
        findings.error("submission.schema_version: expected '1.0-draft'")
    milestone = root.get("milestone")
    if type(milestone) is not int or milestone not in {1, 2, 3}:
        findings.error(f"submission.milestone: expected integer 1, 2, or 3; got {milestone!r}")
        milestone = expected_milestone if type(expected_milestone) is int else 0
    if expected_milestone is not None and milestone != expected_milestone:
        findings.error(f"submission.milestone: expected {expected_milestone} for this template")

    student = required_map(root.get("student"), "submission.student", findings)
    for key in ("name", "purdue_email", "puid"):
        required_string(student, key, "submission.student", findings)
    email = str(student.get("purdue_email", ""))
    if email and not EMAIL_RE.fullmatch(email):
        findings.error("submission.student.purdue_email: invalid email address")

    product = required_map(root.get("product"), "submission.product", findings)
    required_string(product, "title", "submission.product", findings)
    path = product.get("stakeholder_path")
    if not isinstance(path, str) or path not in {"real", "virtual"}:
        findings.error("submission.product.stakeholder_path: expected 'real' or 'virtual'")
    brief = check_file(source, product.get("brief_file"), "submission.product.brief_file", findings, final=final, extensions={".md"})
    if brief:
        check_brief(source, brief, findings, final=final)

    artifacts = required_list(root, "supporting_artifacts", "submission", findings)
    if milestone >= 2 and not artifacts:
        findings.error("submission.supporting_artifacts: at least one artifact is required")
    for index, item in enumerate(artifacts):
        label = f"submission.supporting_artifacts[{index}]"
        data = required_map(item, label, findings)
        required_string(data, "description", label, findings)
        required_string(data, "kind", label, findings)
        location = data.get("location_type")
        if location == "included":
            check_file(source, data.get("path"), f"{label}.path", findings, final=final)
        elif location == "external":
            url = data.get("url")
            if not isinstance(url, str) or not url.startswith("https://"):
                findings.error(f"{label}.url: expected an https URL")
            required_string(data, "external_reason", label, findings)
            checksum = data.get("sha256")
            if checksum is not None and not re.fullmatch(r"[0-9a-fA-F]{64}", str(checksum)):
                findings.error(f"{label}.sha256: expected 64 hexadecimal characters or null")
        else:
            findings.error(f"{label}.location_type: expected 'included' or 'external'")

    evidence_manifest = root.get("evidence_manifest", [])
    if not isinstance(evidence_manifest, list):
        findings.error("submission.evidence_manifest: expected a list")
        evidence_manifest = []
    evidence_ids: set[str] = set()
    evidence_paths: set[str] = set()
    for index, item in enumerate(evidence_manifest):
        label = f"submission.evidence_manifest[{index}]"
        data = required_map(item, label, findings)
        evidence_id = required_string(data, "evidence_id", label, findings)
        required_string(data, "description", label, findings)
        required_string(data, "kind", label, findings)
        evidence_path = check_file(source, data.get("path"), f"{label}.path", findings, final=final)
        if evidence_id in evidence_ids:
            findings.error(f"{label}.evidence_id: duplicate ID {evidence_id!r}")
        evidence_ids.add(evidence_id)
        if evidence_path:
            if not evidence_path.startswith("evidence/"):
                findings.error(f"{label}.path: evidence files must be under evidence/: {evidence_path}")
            if evidence_path in evidence_paths:
                findings.error(f"{label}.path: duplicate evidence path {evidence_path!r}")
            evidence_paths.add(evidence_path)

    intake_decisions = root.get("intake_file_decisions", [])
    if not isinstance(intake_decisions, list):
        findings.error("submission.intake_file_decisions: expected a list")
        intake_decisions = []
    intake_sources: set[str] = set()
    supporting_paths = {
        item.get("path")
        for item in artifacts
        if isinstance(item, dict) and item.get("location_type") == "included" and isinstance(item.get("path"), str)
    }
    for index, item in enumerate(intake_decisions):
        label = f"submission.intake_file_decisions[{index}]"
        data = required_map(item, label, findings)
        source_path = normalize_relative(data.get("source_path"), f"{label}.source_path", findings)
        if source_path and not source_path.startswith("inbox/"):
            findings.error(f"{label}.source_path: expected a path under inbox/")
        if source_path in intake_sources:
            findings.error(f"{label}.source_path: duplicate intake decision for {source_path!r}")
        if source_path:
            intake_sources.add(source_path)
        decision = data.get("decision")
        if not isinstance(decision, str) or decision not in {"include_as_supporting", "include_as_evidence", "ignore"}:
            findings.error(
                f"{label}.decision: expected include_as_supporting, include_as_evidence, or ignore"
            )
        required_string(data, "reason", label, findings)
        submitted_path = data.get("submitted_path")
        if decision == "ignore":
            if submitted_path is not None:
                findings.error(f"{label}.submitted_path: must be null when decision is ignore")
        else:
            normalized = normalize_relative(submitted_path, f"{label}.submitted_path", findings)
            if decision == "include_as_supporting" and normalized not in supporting_paths:
                findings.error(f"{label}.submitted_path: not listed as an included supporting artifact")
            if decision == "include_as_evidence" and normalized not in evidence_paths:
                findings.error(f"{label}.submitted_path: not listed in evidence_manifest")

    # Milestones 2 and 3 put feedback and resulting decisions in brief.md.
    if milestone == 3:
        transition = required_map(root.get("path_transition"), "submission.path_transition", findings)
        kind = transition.get("kind")
        if not isinstance(kind, str) or kind not in {"unchanged", "virtual_to_real", "real_to_virtual_approved"}:
            findings.error("submission.path_transition.kind: expected unchanged, virtual_to_real, or real_to_virtual_approved")
        approval = check_optional_file(source, transition.get("instructor_approval_email_pdf"), "submission.path_transition.instructor_approval_email_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
        if kind == "real_to_virtual_approved" and approval is None:
            findings.error("submission.path_transition.instructor_approval_email_pdf: required for an approved real-to-virtual switch")
        changed = required_bool(transition, "virtual_persona_changed_after_m2", "submission.path_transition", findings)
        persona_approval = check_optional_file(source, transition.get("persona_change_approval_email_pdf"), "submission.path_transition.persona_change_approval_email_pdf", findings, final=final, extensions={".pdf"}, pdf=True)
        if changed is True and persona_approval is None:
            findings.error("submission.path_transition.persona_change_approval_email_pdf: required when a virtual persona changed after Milestone 2")

    if milestone == 2:
        check_prototype(source, root, artifacts, findings, final=final)
    if milestone == 3:
        check_final_product(source, root, artifacts, findings, final=final)
        check_results(source, root, artifacts, findings, final=final)
        check_showcase_release(source, root, findings, final=final)
    if path == "real":
        check_real_path(source, root, milestone, findings, final=final)
    elif path == "virtual":
        check_virtual_path(source, root, milestone, findings, final=final)
        if milestone in (2, 3):
            check_presentation(source, root, findings, final=final)

    attest = required_map(root.get("student_attestations"), "submission.student_attestations", findings)
    required_string(attest, "student_name", "submission.student_attestations", findings)
    check_date(attest.get("date"), "submission.student_attestations.date", findings)
    for key in ("structured_information_is_accurate", "work_is_individual", "evidence_is_complete_and_unaltered", "no_material_misrepresentation"):
        value = required_bool(attest, key, "submission.student_attestations", findings)
        if final and value is not True:
            findings.error(f"submission.student_attestations.{key}: must be true for a final submission")

    missing_from_manifest = sorted(
        name
        for name in findings.referenced
        if name.startswith("evidence/") and name not in evidence_paths
    )
    for name in missing_from_manifest:
        findings.error(
            f"submission.evidence_manifest: evidence file is used elsewhere but not listed: {name}"
        )

    if isinstance(source, DirectorySource):
        intake_files = {
            name
            for name in source.names()
            if name.startswith("inbox/") and name != "inbox/README.md"
        }
        for name in sorted(intake_files - intake_sources):
            findings.error(
                f"submission.intake_file_decisions: inbox file has no include/ignore decision: {name}"
            )
        for name in sorted(intake_sources - intake_files):
            findings.warn(
                f"submission.intake_file_decisions: source file is no longer present in the workspace: {name}"
            )

    managed = set()
    if isinstance(source, DirectorySource):
        managed = {
            name
            for name in source.names()
            if name in MANAGED_ROOT_FILES
            or name in MANAGED_NESTED_FILES
            or name.startswith(MANAGED_PREFIXES)
        }
    if milestone == 3:
        # The package ships both results templates; an unchanged template for the unused option is ignored.
        for template_name, templates in (("supporting/use-case/README.md", TEMPLATE_USE_CASE_README_TEXTS),
                                         ("supporting/evaluation/README.md", TEMPLATE_EVALUATION_README_TEXTS)):
            if template_name in source.names() and template_name not in findings.referenced:
                try:
                    if " ".join(source.read_text(template_name).split()) in templates:
                        managed.add(template_name)
                except (UnicodeDecodeError, KeyError, OSError):
                    pass
    unreferenced = sorted(
        name
        for name in source.names()
        if name != "submission.yaml"
        and name not in findings.referenced
        and name not in managed
    )
    for name in unreferenced:
        message = (
            f"unaccounted file: {name}; add it to supporting_artifacts, list it in "
            "evidence_manifest and reference it where applicable, or remove it"
        )
        if final:
            findings.error(message)
        else:
            findings.warn(message)
    if final:
        check_layout(root, findings)
    return root, final


def main() -> int:
    if sys.argv[1:] == ["--extract-pdf-text"]:
        return pdf_extract_worker()
    parser = argparse.ArgumentParser(description="Validate an AI Product milestone directory or ZIP")
    parser.add_argument("path", nargs="?", default=".", help="submission directory or ZIP file")
    parser.add_argument("--final", action="store_true", help="enforce final-submission rules")
    parser.add_argument("--json", action="store_true", dest="json_output", help="emit machine-readable results")
    args = parser.parse_args()

    findings = Findings()
    target = Path(args.path)
    source: Source = EmptySource()
    try:
        if target.is_dir():
            source = DirectorySource(target)
        elif target.is_file() and zipfile.is_zipfile(target):
            source = ZipSource(target, findings)
        else:
            findings.error(f"path is not a directory or readable ZIP: {target}")
            source = EmptySource()
        root, final = validate(source, findings, force_final=args.final)
    except Exception as exc:
        findings.error(f"unexpected validation failure: {type(exc).__name__}: {exc}")
        final = args.final
        root = {}

    summary = build_summary(root, source, findings)
    if isinstance(source, ZipSource):
        source.archive.close()

    result = {
        "valid": not findings.errors and not findings.incomplete,
        "validation_level": "final" if final else "format_test",
        "errors": findings.errors,
        "warnings": findings.warnings,
        "incomplete": findings.incomplete,
        "summary": summary,
    }
    if args.json_output:
        print(json.dumps(result, indent=2))
    else:
        status = "FAIL" if findings.errors else "INCOMPLETE" if findings.incomplete else "PASS"
        print(f"AI Product validation: {status} ({result['validation_level']})")
        print_summary(summary)
        for message in findings.errors:
            print(f"ERROR: {message}")
        for message in findings.incomplete:
            print(f"NOT CHECKED: {message}")
        for message in findings.warnings:
            print(f"WARNING: {message}")
        if result["valid"] and not final:
            print("NOTE: Format-test mode does not certify a final submission. Replace placeholders, set submission_mode to 'final', and run with --final.")
    return 0 if result["valid"] else 1


if __name__ == "__main__":
    sys.exit(main())
