#!/usr/bin/env python3
"""Convert PDF files to Markdown.

Uses pymupdf4llm for high-quality local conversion with table support.
Run with uv â€” dependency is supplied via --with flag.

Usage:
    uv run --no-project --with pymupdf4llm -- python convert_pdf.py <input.pdf> [--output <output.md>] [--pages <range>]

Examples:
    uv run --no-project --with pymupdf4llm -- python convert_pdf.py document.pdf
    uv run --no-project --with pymupdf4llm -- python convert_pdf.py document.pdf --output notes.md
    uv run --no-project --with pymupdf4llm -- python convert_pdf.py document.pdf --pages 1-5
"""

import argparse
import re
import sys
from pathlib import Path

import pymupdf
import pymupdf4llm


PROJECT_ROOT = Path(__file__).resolve().parents[3]


def _project_path(path: Path) -> Path:
    """Resolve a path and reject filesystem access outside the installed project."""
    resolved = path.resolve()
    if not resolved.is_relative_to(PROJECT_ROOT):
        raise ValueError(f"Path must stay within project {PROJECT_ROOT}: {path}")
    if sys.platform == "win32" and (
        resolved.is_reserved() or any(":" in part for part in resolved.parts[1:])
    ):
        raise ValueError(f"Device paths and alternate data streams are not allowed: {path}")
    if resolved.is_file() and resolved.stat().st_nlink > 1:
        raise ValueError(f"Hard-linked files are not allowed: {path}")
    return resolved


def parse_pages(pages_str: str) -> list[int] | None:
    """Parse a page range string like '1-5' or '3' into a list of page numbers.

    Returns 0-indexed page numbers for pymupdf4llm.
    """
    if not pages_str:
        return None

    pages = []
    for part in pages_str.split(","):
        part = part.strip()
        if "-" in part:
            start, end = part.split("-", 1)
            start_num = int(start.strip())
            end_num = int(end.strip())
            pages.extend(range(start_num - 1, end_num))  # Convert to 0-indexed
        else:
            pages.append(int(part) - 1)  # Convert to 0-indexed

    return sorted(set(pages))


# ---------------------------------------------------------------------------
# Page-boundary recovery
# ---------------------------------------------------------------------------
# pymupdf4llm's layout analysis can drop text that sits immediately after
# repeated page headers/footers.  The raw pymupdf text extractor *does*
# capture it, so we detect the gap and splice it back.
# ---------------------------------------------------------------------------


def _detect_page_header(raw_text: str, page_number: int) -> re.Match | None:
    """Match a repeated header/footer block at the top of a raw page.

    Looks for a short block (â‰¤4 lines) ending with a bare page number.
    This covers patterns like:
        SEC-6-2023
        CM-MC- Secure Development Policy - EN
        5
    """
    pattern = re.compile(
        rf"^\s*\n?(?:[^\n]{{0,80}}\n){{0,3}}\s*{page_number}\s*\n",
    )
    return pattern.match(raw_text)


def _normalize(text: str) -> str:
    """Strip markdown/URL noise for fuzzy comparison."""
    text = re.sub(r"[#*_\[\]()>`|]", "", text)
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"mailto:\S+", "", text)
    return " ".join(text.lower().split())


def _find_dropped_segments(
    raw_page_text: str, md_page_text: str, page_number: int
) -> list[tuple[str, str | None]]:
    """Return [(dropped_text, context_line_after), ...] for one page.

    *dropped_text* is raw content missing from the markdown.
    *context_line_after* is the first raw line that IS present in the markdown
    right after the gap (used to locate the splice point).
    """
    m = _detect_page_header(raw_page_text, page_number)
    if not m:
        return []

    raw_after = raw_page_text[m.end() :].strip()
    if not raw_after:
        return []

    md_norm = _normalize(md_page_text)
    segments: list[tuple[str, str | None]] = []
    current_missing: list[str] = []

    for line in raw_after.split("\n")[:20]:  # only inspect near the page top
        line_s = line.strip()
        if not line_s:
            if current_missing:
                current_missing.append("")
            continue

        line_norm = _normalize(line_s)
        if len(line_norm) < 8:
            continue

        if line_norm[:30] in md_norm:
            # Line is present in markdown â€” flush any accumulated missing text
            if current_missing:
                missing = " ".join(" ".join(current_missing).split())
                if len(missing) > 10:
                    segments.append((missing, line_s))
                current_missing = []
        else:
            current_missing.append(line_s)

    # Trailing missing text with no subsequent match
    if current_missing:
        missing = " ".join(" ".join(current_missing).split())
        if len(missing) > 10:
            segments.append((missing, None))

    return segments


def _splice_recovered_text(md_page: str, segments: list[tuple[str, str | None]]) -> str:
    """Insert recovered text into the markdown page chunk."""
    for dropped, context_line in segments:
        if context_line is None:
            # Append to the beginning of the page chunk
            md_page = dropped + "\n" + md_page
            continue

        # Find the context line in the markdown and insert the dropped text before it
        ctx_norm = _normalize(context_line)
        lines = md_page.split("\n")
        inserted = False
        for i, line in enumerate(lines):
            if ctx_norm[:30] in _normalize(line):
                lines.insert(i, dropped)
                inserted = True
                break
        if inserted:
            md_page = "\n".join(lines)
        else:
            # Fallback: prepend
            md_page = dropped + "\n" + md_page

    return md_page


def _recover_page_boundaries(doc: pymupdf.Document, chunks: list[dict]) -> str:
    """Join page chunks, recovering text lost at page boundaries."""
    page_texts = []
    for pno, chunk in enumerate(chunks):
        md = chunk["text"]

        if pno > 0:
            # metadata["page"] is 1-indexed
            page_idx = chunk["metadata"]["page"] - 1
            raw = doc[page_idx].get_text()
            segments = _find_dropped_segments(raw, md, chunk["metadata"]["page"])
            if segments:
                md = _splice_recovered_text(md, segments)

        page_texts.append(md)

    return "\n".join(page_texts)


def convert_pdf_to_markdown(
    input_path: Path,
    output_path: Path | None = None,
    pages: list[int] | None = None,
) -> Path:
    """Convert a PDF file to Markdown.

    Args:
        input_path: Path to the input PDF file.
        output_path: Path for the output .md file. Defaults to same dir with .md extension.
        pages: Optional list of 0-indexed page numbers to convert.

    Returns:
        Path to the created Markdown file.

    Both paths must resolve within the project containing this installed skill.
    Relative paths retain their normal working-directory semantics.
    """
    if output_path is None:
        output_path = input_path.with_suffix(".md")

    input_path = _project_path(input_path)
    output_path = _project_path(output_path)
    if not input_path.exists():
        raise FileNotFoundError(f"PDF not found: {input_path}")

    doc = pymupdf.open(str(input_path))

    kwargs: dict = {"doc": doc, "page_chunks": True}
    if pages is not None:
        kwargs["pages"] = pages

    chunks = pymupdf4llm.to_markdown(**kwargs)

    # Recover text lost at page boundaries and join pages
    markdown_text = _recover_page_boundaries(doc, chunks)

    doc.close()

    # Clean up common artifacts
    markdown_text = _clean_markdown(markdown_text)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(markdown_text, encoding="utf-8")
    return output_path


def _rejoin_broken_list_items(lines: list[str]) -> list[str]:
    """Remove stray blank lines that split numbered list items.

    pymupdf4llm often inserts a blank line in the middle of a numbered list
    item when the text wraps across a PDF line boundary.  Pattern detected:

        N. Start of sentence that continues on next line...
        <blank line>
        continuation text (lowercase or link)

    The blank line is removed so the item renders as one markdown list entry.
    """
    result: list[str] = []
    i = 0
    while i < len(lines):
        if (
            i + 2 < len(lines)
            and re.match(r"^\d+\.\s", lines[i])
            and lines[i + 1].strip() == ""
            and lines[i + 2].strip()
            and re.match(r"^[a-z\[\(]", lines[i + 2].strip())
            and not re.match(r"^\d+\.\s", lines[i + 2].strip())
        ):
            # Append the list-item line, skip the blank line
            result.append(lines[i])
            i += 2  # next iteration picks up the continuation line
        else:
            result.append(lines[i])
            i += 1
    return result


def _clean_markdown(text: str) -> str:
    """Clean up common conversion artifacts."""
    lines = text.split("\n")

    # Rejoin numbered list items broken by stray blank lines
    lines = _rejoin_broken_list_items(lines)

    # Collapse 3+ blank lines into 2
    cleaned = []
    prev_blank = False

    for line in lines:
        is_blank = line.strip() == ""

        if is_blank and prev_blank and cleaned and cleaned[-1].strip() == "":
            continue

        cleaned.append(line)
        prev_blank = is_blank

    return "\n".join(cleaned)


def main():
    parser = argparse.ArgumentParser(
        description="Convert PDF files to Markdown using pymupdf4llm."
    )
    parser.add_argument("input", type=Path, help="Path to the input PDF file")
    parser.add_argument(
        "--output",
        "-o",
        type=Path,
        default=None,
        help="Output Markdown file path (default: same dir, .md extension)",
    )
    parser.add_argument(
        "--pages",
        "-p",
        type=str,
        default=None,
        help="Page range to convert, e.g. '1-5' or '3' or '1,3,5-8' (1-indexed)",
    )

    args = parser.parse_args()
    pages = parse_pages(args.pages)

    try:
        output = convert_pdf_to_markdown(args.input, args.output, pages)
        print(f"Converted: {args.input} -> {output}")
    except FileNotFoundError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"ERROR: Conversion failed: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
