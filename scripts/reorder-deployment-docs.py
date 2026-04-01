#!/usr/bin/env python3
"""
Reorder core deployment phases in WDROZENIE.md / DEPLOYMENT.md so the linear path is:
  1 Docker → 2 AWS → 3 RDS → 4 GitLab CI → 5 EC2 → 6 Domain → 7 CloudWatch → 8–15 optional AWS topics
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"


def split_at_phase_headers(lines: list[str], lang: str) -> tuple[list[str], dict[int | str, list[str]]]:
    """Preamble is everything before first ## Faza/Phase. Phases keyed by OLD number + 'tail'."""
    if lang == "pl":
        phase_re = re.compile(r"^## Faza (\d+): ")
        tail_markers = (
            ("## Rozwiązywanie problemów", "troubleshoot"),
            ("## Porady dotyczące zarządzania kosztami", "cost_tips"),
        )
    else:
        phase_re = re.compile(r"^## Phase (\d+): ")
        tail_markers = (
            ("## Troubleshooting", "troubleshoot"),
            ("## Cost Management Tips", "cost_tips"),
        )

    first_phase_idx = None
    for i, line in enumerate(lines):
        if phase_re.match(line):
            first_phase_idx = i
            break
    if first_phase_idx is None:
        raise RuntimeError("No phase header found")

    preamble = lines[:first_phase_idx]

    # Collect start index for each old phase number
    markers: list[tuple[int, int | str]] = []
    for i in range(first_phase_idx, len(lines)):
        m = phase_re.match(lines[i])
        if m:
            markers.append((i, int(m.group(1))))
    for needle, key in tail_markers:
        for i in range(first_phase_idx, len(lines)):
            if lines[i].startswith(needle):
                markers.append((i, key))
                break

    markers.sort(key=lambda x: x[0])

    chunks: dict[int | str, list[str]] = {}
    for j, (start, key) in enumerate(markers):
        end = markers[j + 1][0] if j + 1 < len(markers) else len(lines)
        chunks[key] = lines[start:end]

    return preamble, chunks


def renumber_subsections(block: str, old_prefix: str, new_prefix: str) -> str:
    return re.sub(rf"^### {re.escape(old_prefix)}\.", rf"### {new_prefix}.", block, flags=re.MULTILINE)


def transform_phase_body(body: str, *, old_num: int, new_num: int, pl: bool) -> str:
    if pl:
        title_pat = rf"^## Faza {old_num}: (.+)$"
        repl_title = f"## Faza {new_num}: \\1"
    else:
        title_pat = rf"^## Phase {old_num}: (.+)$"
        repl_title = f"## Phase {new_num}: \\1"

    body = re.sub(title_pat, repl_title, body, count=1, flags=re.MULTILINE)
    if old_num != new_num:
        body = renumber_subsections(body, str(old_num), str(new_num))
    return body


def polish_cross_refs(text: str) -> str:
    """Update prose references after phase renumbering (conservative replacements)."""
    repl = [
        (r"\(faza 7\)", "(faza 4)"),
        (r"fazy 7 \(GitLab", "fazy 4 (GitLab"),
        (r"fazy 7 —", "fazy 4 —"),
        (r"fazy 7,", "fazy 4,"),
        (r"fazy 7\.", "fazy 4."),
        (r"fazie 7", "fazie 4"),
        (r"z fazy 7", "z fazy 4"),
        (r"\*\*faza 7\*\*", "**faza 4**"),
        (r"faza 7:", "faza 4:"),
        # RDS was old phase 4 → now phase 3 (avoid touching TOC / headings already rewritten)
        (r"§ 4\.5", "§ 3.5"),
        (r"### 4\.5 ", "### 3.5 "),  # if any remain
        # CloudWatch moved to 7
        (r"Monitoring od pierwszego dnia\)", "Monitoring po uruchomieniu serwera)"),
    ]
    for a, b in repl:
        text = re.sub(a, b, text)
    # Opening line of CloudWatch section — clearer linear note
    text = text.replace(
        "Monitoring ustawiamy od samego początku, aby nie być zaskoczonym kosztami i awariami.",
        "Część ustawień (alarm kosztów) możesz zrobić wcześniej; alarmy EC2/RDS i dashboard mają sens **po** fazach 3–5. "
        "Ta faza domyka monitoring po działającej aplikacji.",
    )
    text = text.replace(
        "Ten alarm utworzysz po uruchomieniu instancji EC2 (faza 5).",
        "Ten alarm dodajesz po uruchomieniu instancji EC2 (**faza 5**).",
    )
    return text


def english_cross_refs(text: str) -> str:
    repl = [
        (r"Phase 7: GitLab", "Phase 4: GitLab"),
        (r"\bPhase 7\b(?=.*[Gg]it[Ll]ab)", "Phase 4"),
        (r"from Phase 7", "from Phase 4"),
        (r"Phase 4: RDS", "Phase 3: RDS"),
        (r"Phase 5\.7–5\.8 and Phase 7", "Phase 5.7–5.8 and Phase 4"),
    ]
    for a, b in repl:
        text = re.sub(a, b, text)
    text = text.replace(
        "We set up monitoring from day one so cost and availability surprises are rare.",
        "You can create the billing alarm early; EC2/RDS alarms and the dashboard are most useful **after** Phases 3–5. "
        "This phase finishes monitoring once the stack is running.",
    )
    return text


def build_doc(path: Path, lang: str) -> str:
    raw = path.read_text(encoding="utf-8")
    lines = raw.splitlines(keepends=True)
    preamble, chunks = split_at_phase_headers(lines, lang)

    # Old phase order in file → (new_phase_num,)
    # We take OLD 4→new3, OLD7→new4, OLD5→5, OLD6→6, OLD3→7, OLD8-15→8-15
    order_old = [1, 2, 4, 7, 5, 6, 3, 8, 9, 10, 11, 12, 13, 14, 15]
    new_nums = list(range(1, 16))

    out_parts: list[str] = []
    out_parts.extend(preamble)

    for old, new in zip(order_old, new_nums):
        body_lines = chunks[old]
        body = "".join(body_lines)
        body = transform_phase_body(body, old_num=old, new_num=new, pl=(lang == "pl"))
        out_parts.append(body)

    out_parts.append("".join(chunks["troubleshoot"]))
    out_parts.append("".join(chunks["cost_tips"]))

    text = "".join(out_parts)

    if lang == "pl":
        old_toc = """- [Faza 3: CloudWatch (Monitoring od pierwszego dnia)](#faza-3-cloudwatch-monitoring-od-pierwszego-dnia)
- [Faza 4: RDS PostgreSQL](#faza-4-rds-postgresql)
- [Faza 5: EC2 (Serwer aplikacji)](#faza-5-ec2-serwer-aplikacji)
- [Faza 6: Domena + Cloudflare](#faza-6-domena--cloudflare)
- [Faza 7: GitLab CI/CD](#faza-7-gitlab-cicd)
"""
        new_toc = """- [Faza 3: RDS PostgreSQL](#faza-3-rds-postgresql)
- [Faza 4: GitLab CI/CD](#faza-4-gitlab-cicd)
- [Faza 5: EC2 (Serwer aplikacji)](#faza-5-ec2-serwer-aplikacji)
- [Faza 6: Domena + Cloudflare](#faza-6-domena--cloudflare)
- [Faza 7: CloudWatch (Monitoring)](#faza-7-cloudwatch-monitoring)
"""
        if old_toc not in text:
            raise RuntimeError("Polish TOC block not found — update script")
        text = text.replace(old_toc, new_toc)
        text = text.replace(
            "## Faza 7: CloudWatch (Monitoring od pierwszego dnia)",
            "## Faza 7: CloudWatch (Monitoring)",
            1,
        )
        text = polish_cross_refs(text)
    else:
        old_toc = """- [Phase 3: CloudWatch (Monitoring from Day 1)](#phase-3-cloudwatch-monitoring-from-day-1)
- [Phase 4: RDS PostgreSQL](#phase-4-rds-postgresql)
- [Phase 5: EC2 (Application Server)](#phase-5-ec2-application-server)
- [Phase 6: Domain + Cloudflare](#phase-6-domain--cloudflare)
- [Phase 7: GitLab CI/CD](#phase-7-gitlab-cicd)
"""
        new_toc = """- [Phase 3: RDS PostgreSQL](#phase-3-rds-postgresql)
- [Phase 4: GitLab CI/CD](#phase-4-gitlab-cicd)
- [Phase 5: EC2 (Application Server)](#phase-5-ec2-application-server)
- [Phase 6: Domain + Cloudflare](#phase-6-domain--cloudflare)
- [Phase 7: CloudWatch (Monitoring)](#phase-7-cloudwatch-monitoring)
"""
        if old_toc not in text:
            raise RuntimeError("English TOC block not found — update script")
        text = text.replace(old_toc, new_toc)
        text = text.replace(
            "## Phase 7: CloudWatch (Monitoring from Day 1)",
            "## Phase 7: CloudWatch (Monitoring)",
            1,
        )
        text = english_cross_refs(text)

    return text


def main() -> None:
    for name, lang in [("WDROZENIE.md", "pl"), ("DEPLOYMENT.md", "en")]:
        p = DOCS / name
        out = build_doc(p, lang)
        p.write_text(out.replace("\r\n", "\n"), encoding="utf-8")
        print(f"Wrote {p}")


if __name__ == "__main__":
    main()
