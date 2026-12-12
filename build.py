#!/usr/bin/env python3
"""Scan course folders, prepare audio for the web, and write data.js.

Usage:  python3 build.py

Every folder in courses/ that contains audio files is treated as a course.
Each course folder gets a course.json (created on first run) that holds the
course info and your per-record titles, lecture tags and notes. Existing
values in course.json are never overwritten; new recordings are appended.

Requires ffmpeg and ffprobe on PATH.
"""

import array
import datetime as dt
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
COURSES_DIR = os.path.join(ROOT, "courses")
MEDIA_DIR = os.path.join(ROOT, "media")
DATA_FILE = os.path.join(ROOT, "data.js")
AUDIO_EXT = {".ogg", ".opus", ".m4a", ".mp3", ".wav", ".aac", ".flac", ".webm"}
PEAKS = 160  # waveform bars per recording
TOOL_TIMEOUT = 600  # seconds before a stuck ffmpeg or ffprobe is stopped
# A slug names the course's folder in media/, and the build deletes files in
# that folder, so a slug must not be able to point anywhere else.
SLUG_RE = re.compile(r"[A-Za-z0-9_-]+")
# The only formats ffmpeg may read. It picks a format from a file's contents,
# not its name, so without this a text file named .ogg could act as a script
# that pulls in other files.
SAFE_INPUT = ["-format_whitelist", "ogg,mov,mp3,wav,aac,flac,matroska,webm"]

WHATSAPP_RE = re.compile(
    r"(\d{4})-(\d{2})-(\d{2}) at (\d{1,2})\.(\d{2})\.(\d{2})\s*([AP]M)?", re.I
)

# Known course presets, keyed by folder name.
PRESETS = {
    "Linear Algebra - MIT": {
        "title": "Linear Algebra - MIT",
        "subtitle": "18.06 · Prof. Gilbert Strang · MIT OpenCourseWare",
        "link": "https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/",
        "color": "#4f46e5",
        "lectures": [
            "1 · The geometry of linear equations",
            "2 · Elimination with matrices",
            "3 · Multiplication and inverse matrices",
            "4 · Factorization into A = LU",
            "5 · Transposes, permutations, spaces Rⁿ",
            "6 · Column space and nullspace",
            "7 · Solving Ax = 0: pivot variables, special solutions",
            "8 · Solving Ax = b: row reduced form R",
            "9 · Independence, basis, and dimension",
            "10 · The four fundamental subspaces",
            "11 · Matrix spaces; rank 1; small world graphs",
            "12 · Graphs, networks, incidence matrices",
            "13 · Quiz 1 review",
            "14 · Orthogonal vectors and subspaces",
            "15 · Projections onto subspaces",
            "16 · Projection matrices and least squares",
            "17 · Orthogonal matrices and Gram-Schmidt",
            "18 · Properties of determinants",
            "19 · Determinant formulas and cofactors",
            "20 · Cramer's rule, inverse matrix, and volume",
            "21 · Eigenvalues and eigenvectors",
            "22 · Diagonalization and powers of A",
            "23 · Differential equations and exp(At)",
            "24 · Markov matrices; Fourier series",
            "24b · Quiz 2 review",
            "25 · Symmetric matrices and positive definiteness",
            "26 · Complex matrices; fast Fourier transform",
            "27 · Positive definite matrices and minima",
            "28 · Similar matrices and Jordan form",
            "29 · Singular value decomposition",
            "30 · Linear transformations and their matrices",
            "31 · Change of basis; image compression",
            "32 · Quiz 3 review",
            "33 · Left and right inverses; pseudoinverse",
            "34 · Final course review",
        ],
    },
    "Python - Big Data بالعربي": {
        "title": "Python - Big Data بالعربي",
        "subtitle": "Big Data بالعربي · YouTube",
        "link": [
            {"label": "Part 1", "url": "https://youtu.be/XKQaCF_Om8o"},
            {"label": "Part 2", "url": "https://youtu.be/mlbe7Vxr7yA"},
        ],
        "color": "#0d9488",
        "lectures": [
            "1 · Python Fundamental Concepts",
        ],
    },
}

PALETTE = ["#4f46e5", "#0d9488", "#c2410c", "#be185d", "#2563eb", "#65a30d"]


def slugify(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "course"


def recorded_at(path):
    """Datetime from a WhatsApp-style filename, else file modification time."""
    m = WHATSAPP_RE.search(os.path.basename(path))
    if m:
        y, mo, d, h, mi, s, ampm = m.groups()
        h = int(h)
        if ampm:
            ampm = ampm.upper()
            if ampm == "PM" and h != 12:
                h += 12
            elif ampm == "AM" and h == 12:
                h = 0
        return dt.datetime(int(y), int(mo), int(d), h, int(mi), int(s))
    return dt.datetime.fromtimestamp(os.path.getmtime(path)).replace(microsecond=0)


def lecture_from_name(filename, lectures):
    """Lecture whose number starts the file name, e.g. "3- Inverses.ogg" -> lecture 3."""
    m = re.match(r"\s*(?:lec(?:ture)?\.?\s*)?(\d+[a-z]?)\s*[-–._)\s]", filename, re.I)
    if not m:
        return ""
    num = m.group(1).lower()
    return next((l for l in lectures if l.split(" ", 1)[0].lower() == num), "")


def duration_of(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", *SAFE_INPUT, "-show_entries", "format=duration",
         "-of", "default=nw=1:nk=1", path],
        stdout=subprocess.PIPE, text=True, check=True, timeout=TOOL_TIMEOUT,
    )
    try:
        seconds = float(out.stdout.strip())
    except ValueError:
        seconds = math.nan
    # "nan" and "inf" parse as numbers but would break the page.
    if not math.isfinite(seconds) or seconds < 0:
        print(f"  warning: no duration found for {path}", file=sys.stderr)
        return 0.0
    return round(seconds, 2)


def peaks_of(path, n=PEAKS):
    """Normalised waveform peaks (0..1) computed from 8 kHz mono PCM."""
    out = subprocess.run(
        ["ffmpeg", "-v", "error", *SAFE_INPUT, "-i", path, "-ac", "1", "-ar", "8000",
         "-f", "s16le", "-"],
        stdout=subprocess.PIPE, check=True, timeout=TOOL_TIMEOUT,
    )
    samples = array.array("h")
    samples.frombytes(out.stdout[: len(out.stdout) // 2 * 2])
    if sys.byteorder == "big":
        samples.byteswap()
    if not samples:
        return [0.0] * n
    step = max(1, len(samples) // n)
    raw = []
    for i in range(n):
        chunk = samples[i * step:(i + 1) * step]
        if not chunk:
            raw.append(0.0)
            continue
        # RMS reads more naturally than max for speech.
        raw.append((sum(x * x for x in chunk[::4]) / len(chunk[::4])) ** 0.5)
    top = max(raw) or 1.0
    return [round(max(0.04, v / top), 3) for v in raw]


def to_web_audio(src, dest):
    """AAC/M4A copy that plays in every browser (including older Safari)."""
    if os.path.exists(dest) and os.path.getmtime(dest) >= os.path.getmtime(src):
        return False
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    tmp = dest + ".part.m4a"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", *SAFE_INPUT, "-i", src, "-vn", "-ac", "1",
         "-c:a", "aac", "-b:a", "40k", "-movflags", "+faststart", tmp],
        check=True, timeout=TOOL_TIMEOUT,
    )
    os.replace(tmp, dest)
    return True


def url(rel_path):
    return "/".join(urllib.parse.quote(p) for p in rel_path.split(os.sep))


def load_json(path):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    return None


def unique_slug(base, taken):
    """`base`, or `base-2`, `base-3`… if another course already uses it.

    Folder names that are only Arabic (or only symbols) all slugify to
    "course". Without this they would share one media folder, and building
    the second course would delete the first course's audio copies.
    """
    slug, n = base, 2
    while slug in taken:
        slug, n = f"{base}-{n}", n + 1
    taken.add(slug)
    return slug


def build_course(folder, index, taken_slugs):
    course_dir = os.path.join(COURSES_DIR, folder)
    files = sorted(
        f for f in os.listdir(course_dir)
        if os.path.splitext(f)[1].lower() in AUDIO_EXT and not f.startswith(".")
    )
    meta_path = os.path.join(course_dir, "course.json")
    # A folder with a course.json is shown even before its first recording.
    if not files and not os.path.exists(meta_path):
        return None

    meta = load_json(meta_path)
    created = meta is None
    if created:
        preset = PRESETS.get(folder, {})
        meta = {
            "title": preset.get("title", folder),
            "subtitle": preset.get("subtitle", ""),
            "link": preset.get("link", ""),
            "color": preset.get("color", PALETTE[index % len(PALETTE)]),
            "order": index + 1,
            "lectures": preset.get("lectures", []),
            "records": {},
        }
    meta.setdefault("records", {})
    meta.setdefault("lectures", [])

    base_slug = meta.get("slug") or slugify(folder)
    if not isinstance(base_slug, str) or not SLUG_RE.fullmatch(base_slug):
        sys.exit(f'error: bad "slug" in {meta_path}: {base_slug!r}. '
                 "Use only letters, numbers, - and _.")
    slug = unique_slug(base_slug, taken_slugs)
    records_meta = meta["records"]
    added = renamed = 0
    changed = created
    # Keep the slug in course.json so it never changes when another course
    # folder is added later: listeners' saved progress is keyed by it.
    if meta.get("slug") != slug:
        meta["slug"] = slug
        changed = True

    # Find metadata for each file. A file without an entry whose size matches
    # the entry of a file that is gone was renamed: move its metadata over, so
    # the recording time, notes and tags survive the rename.
    for f in files:
        if f in records_meta:
            continue
        size = os.path.getsize(os.path.join(course_dir, f))
        old = next(
            (k for k, e in records_meta.items()
             if k not in files and e.get("bytes") == size),
            None,
        )
        if old is not None:
            entry = records_meta.pop(old)
            if entry.get("title") in ("", os.path.splitext(old)[0]):
                entry["title"] = os.path.splitext(f)[0]
            renamed += 1
        else:
            entry = {"title": os.path.splitext(f)[0], "lecture": "", "notes": "", "reviewed": False}
            added += 1
        records_meta[f] = entry
        changed = True

    infos = []
    for f in files:
        src = os.path.join(course_dir, f)
        entry = records_meta[f]
        # Remember the recording time and size the first time a file is
        # seen; the time stays correct even if the file is renamed later.
        if not entry.get("recordedAt"):
            entry["recordedAt"] = recorded_at(src).isoformat()
            changed = True
        if entry.get("bytes") != os.path.getsize(src):
            entry["bytes"] = os.path.getsize(src)
            changed = True
        if not entry.get("lecture"):
            lec = lecture_from_name(f, meta["lectures"])
            if lec:
                entry["lecture"] = lec
                changed = True
        infos.append({"file": f, "at": dt.datetime.fromisoformat(entry["recordedAt"])})
    infos.sort(key=lambda r: (r["at"], r["file"]))

    converted, records, used = 0, [], set()
    for n, info in enumerate(infos, start=1):
        f = info["file"]
        src = os.path.join(course_dir, f)
        entry = records_meta[f]
        web_name = info["at"].strftime("%Y-%m-%d_%H-%M-%S") + ".m4a"
        if web_name in used:  # two files recorded in the same second
            web_name = web_name[:-4] + "_" + str(n) + ".m4a"
        used.add(web_name)
        web_path = os.path.join(MEDIA_DIR, slug, web_name)
        if to_web_audio(src, web_path):
            converted += 1
        records.append({
            "id": f,
            "n": n,
            "title": entry.get("title") or os.path.splitext(f)[0],
            "lecture": entry.get("lecture", ""),
            "notes": entry.get("notes", ""),
            "reviewed": bool(entry.get("reviewed", False)),
            "recordedAt": info["at"].isoformat(),
            "bytes": entry["bytes"],
            "duration": duration_of(src),
            "src": url(os.path.relpath(web_path, ROOT)),
            "original": url(os.path.relpath(src, ROOT)),
            "peaks": peaks_of(web_path),
        })

    # Remove web copies whose source recording is gone. Metadata in
    # course.json is kept, so notes survive if a file is moved out and back.
    media_course = os.path.join(MEDIA_DIR, slug)
    for old in (os.listdir(media_course) if os.path.isdir(media_course) else []):
        if old not in used:
            os.remove(os.path.join(media_course, old))

    if changed:
        with open(meta_path, "w", encoding="utf-8") as fh:
            json.dump(meta, fh, ensure_ascii=False, indent=2)
            fh.write("\n")

    print(f"  {folder}: {len(records)} records ({added} new, {renamed} renamed, {converted} converted)")
    return {
        "slug": slug,
        "folder": folder,
        "title": meta.get("title", folder),
        "subtitle": meta.get("subtitle", ""),
        "link": meta.get("link", ""),
        "color": meta.get("color", PALETTE[index % len(PALETTE)]),
        "order": meta.get("order", index + 1),
        "lectures": meta.get("lectures", []),
        "records": records,
    }


# The handbook pages live one folder down, so their links start with "../".
ASSET_REF_RE = re.compile(
    r'((?:src|href)="(?:\.\./)?)((?:data\.js|assets/[^"?]+\.(?:js|css)))(?:\?v=[0-9a-f]+)?(")'
)
PAGE_DIRS = ("", "handbooks")


def stamp_pages():
    """Add ?v=<content hash> to local JS/CSS links in the HTML pages.

    GitHub Pages caches every file for 10 minutes. A new hash gives a changed
    file a new URL, so browsers fetch it at once. Unchanged files keep their URL
    and stay cached.
    """
    hashes = {}

    def version(rel):
        if rel not in hashes:
            path = os.path.join(ROOT, rel)
            try:
                with open(path, "rb") as fh:
                    hashes[rel] = hashlib.sha1(fh.read()).hexdigest()[:10]
            except OSError:
                hashes[rel] = None
        return hashes[rel]

    def repl(m):
        v = version(m.group(2))
        return m.group(1) + m.group(2) + (f"?v={v}" if v else "") + m.group(3)

    for sub in PAGE_DIRS:
        folder = os.path.join(ROOT, sub)
        if not os.path.isdir(folder):
            continue
        for name in sorted(os.listdir(folder)):
            if not name.endswith(".html"):
                continue
            path = os.path.join(folder, name)
            with open(path, encoding="utf-8") as fh:
                html = fh.read()
            new = ASSET_REF_RE.sub(repl, html)
            if new != html:
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(new)


def main():
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"error: {tool} not found. Install with: brew install ffmpeg")

    folders = sorted(
        d for d in os.listdir(COURSES_DIR)
        if os.path.isdir(os.path.join(COURSES_DIR, d)) and not d.startswith(".")
    )
    print("Building site…")
    courses, taken_slugs = [], set()
    for d in folders:
        c = build_course(d, len(courses), taken_slugs)
        if c:
            courses.append(c)
    courses.sort(key=lambda c: (c["order"], c["title"]))

    site = {"generatedAt": dt.datetime.now().replace(microsecond=0).isoformat(), "courses": courses}
    with open(DATA_FILE, "w", encoding="utf-8") as fh:
        fh.write("// Generated by build.py. Do not edit by hand: run `python3 build.py`.\n")
        fh.write("window.SITE = ")
        json.dump(site, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    stamp_pages()
    total = sum(len(c["records"]) for c in courses)
    print(f"Done: {len(courses)} course(s), {total} record(s). Open index.html.")


if __name__ == "__main__":
    main()
