---
name: pdf-to-markdown
description: "Use when needing to convert PDF files to markdown for ingestion, reference, or editing - handles text, tables, and mixed-content documents locally"
---

# PDF to Markdown Conversion

## Overview

Convert PDF files to clean Markdown using `pymupdf4llm` â€” a local-only library with strong table and layout support. No external APIs or services needed. Uses `uv` with `--no-project --with` for zero-setup dependency management.

## When to Use

- Ingesting PDF specs, manuals, or reports into a repo
- Converting documents for editing or referencing in markdown-based workflows
- Extracting content from PDFs with mixed text and tables

## Setup

Requires [uv](https://docs.astral.sh/uv/). No separate install step or virtual environment needed â€” `uv run --no-project --with pymupdf4llm` uses a cached environment managed by uv.

## Quick Reference

Base command (abbreviated as `UV_RUN` below):
```bash
uv run --no-project --with pymupdf4llm -- python
```

| Action | Command |
|--------|---------|
| Convert full PDF | `UV_RUN convert_pdf.py document.pdf` |
| Custom output path | `UV_RUN convert_pdf.py doc.pdf -o docs/notes.md` |
| Specific pages | `UV_RUN convert_pdf.py doc.pdf -p 1-5` |
| Mixed page selection | `UV_RUN convert_pdf.py doc.pdf -p 1,3,5-8` |

Default: output is saved next to the PDF with a `.md` extension. Use `-o` to specify a path within the project; parent directories are created automatically.

The script lives at `.github/skills/pdf-to-markdown/convert_pdf.py`.

## Project Boundary

Both input and output must resolve within the project containing the installed
`.github/skills/pdf-to-markdown/convert_pdf.py` script. The script's location defines
the boundary, not the working directory or an agent-supplied argument. Relative
paths are interpreted from the working directory, so run from the project root.
Absolute paths are accepted only inside the project.

Traversal (`..`), symbolic links, and Windows junctions cannot be used to access
paths outside this boundary. Hard-linked files are rejected because they may also
refer to data outside the project. Windows device paths and alternate data streams
are rejected. Invalid paths fail before the PDF is opened or output is created,
including when calling the Python function directly.

These checks are not an operating-system sandbox: they do not protect against
another process changing filesystem links concurrently.

## Usage from Agent Context

When asked to convert a PDF:

1. Run the conversion script:
   ```bash
    uv run --no-project --with pymupdf4llm -- python ".github/skills/pdf-to-markdown/convert_pdf.py" <path-to-pdf>
   ```
2. Use `-o <path>` to control output location and filename (directories are created automatically)
3. On corporate networks with TLS issues, add `--native-tls` after `uv run`
4. If `uv` is unavailable, use a configured Python environment with installed dependencies:
    ```bash
    .venv/Scripts/python.exe ".github/skills/pdf-to-markdown/convert_pdf.py" <path-to-pdf>
    ```

## Programmatic Usage

```python
from pathlib import Path
# Add the skill directory to path if needed
from convert_pdf import convert_pdf_to_markdown

output = convert_pdf_to_markdown(Path("input.pdf"))
# Or with options:
output = convert_pdf_to_markdown(
    Path("input.pdf"),
    output_path=Path("output.md"),
    pages=[0, 1, 2],  # 0-indexed page numbers
)
```

## Common Issues

| Problem | Fix |
|---------|-----|
| `uv` not found | Install uv: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 \| iex"` (Windows) or `curl -LsSf https://astral.sh/uv/install.sh \| sh` (Unix) |
| Access denied / venv blocked | Corporate AppLocker may block `.venv\Scripts\python.exe`. The `--no-project` flag avoids this by using uv's cached env in AppData |
| TLS/certificate errors | Add `--native-tls` flag to use the system certificate store |
| Tables render poorly | Library handles most tables; very complex layouts may need manual cleanup |
| Scanned PDFs produce no text | This tool handles text-based PDFs; scanned docs need OCR (e.g., `pytesseract`) first |
| Encoding issues | Output is UTF-8; re-encode source if needed |
