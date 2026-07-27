#!/usr/bin/env python3
"""Detect Samsung / Google Motion Photos (JPEG + embedded MP4).

Looks for XMP markers (MicroVideoOffset, Item:Length, MotionPhoto) and a
fallback MP4 ``ftyp`` box after the JPEG EOI — same approach as
https://github.com/wjsoj/motion-photo

Usage:
  python detect_motion_photos.py "/path/to/folder"
  python detect_motion_photos.py "/path/to/folder" --json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

IMAGE_EXTS = {".jpg", ".jpeg", ".heic", ".heif"}

XMP_SIGNATURE = b"http://ns.adobe.com/xap/1.0/"
# Samsung / Google / CameraX patterns (value is usually video size in bytes
# measured from EOF, or an absolute length in Container Item:Length).
OFFSET_PATTERNS = [
    re.compile(rb'GCamera:MicroVideoOffset\s*=\s*"?(\d+)"?'),
    re.compile(rb'MicroVideoOffset\s*=\s*"?(\d+)"?'),
    re.compile(rb'MotionPhotoVideoOffset\s*=\s*"?(\d+)"?'),
    re.compile(rb'Camera:MotionPhotoPresentationTimestampUs\s*=\s*"?(-?\d+)"?'),
    re.compile(rb'GCamera:MotionPhoto\s*=\s*"?(\d+)"?'),
    re.compile(rb'MotionPhoto\s*=\s*"?1"?'),
    re.compile(rb'Item:Mime\s*=\s*"video/mp4"'),
    re.compile(rb'Container:Directory'),
]
ITEM_LENGTH_RE = re.compile(rb'Item:Length\s*=\s*"(\d+)"')
MIN_VIDEO_BYTES = 50_000  # ignore tiny false positives


@dataclass
class Result:
    path: str
    is_motion: bool
    method: str
    video_bytes: int | None
    file_bytes: int
    note: str = ""


def _find_xmp_window(data: bytes) -> bytes | None:
    idx = data.find(XMP_SIGNATURE)
    if idx < 0:
        # Also try plain xpacket / xmpmeta in first 256 KiB
        head = data[: 256 * 1024]
        for marker in (b"<x:xmpmeta", b"<?xpacket", b"MotionPhoto", b"MicroVideo"):
            idx = head.find(marker)
            if idx >= 0:
                break
        else:
            return None
    return data[idx : idx + 128 * 1024]


def _find_ftyp(data: bytes) -> int:
    """Return start of an MP4 box containing 'ftyp', or -1."""
    # Search from mid-file to avoid JPEG APP markers; still scan whole file
    # for reliability on smaller images.
    needle = b"ftyp"
    start = 0
    while True:
        i = data.find(needle, start)
        if i < 0:
            return -1
        # box type is at offset 4 from box start → ftyp at i means box at i-4
        box = i - 4
        if box >= 0 and i + 4 <= len(data):
            # Heuristic: after JPEG EOI (FF D9) is a strong motion-photo signal
            eoi = data.rfind(b"\xff\xd9", 0, box)
            if eoi >= 0 and box - eoi < 64:
                return box
            # Or ftyp not in first 64 KiB (unlikely to be EXIF noise)
            if box > 64 * 1024:
                return box
        start = i + 1


def inspect(path: Path) -> Result:
    data = path.read_bytes()
    size = len(data)

    xmp = _find_xmp_window(data)
    if xmp:
        # Explicit MotionPhoto / MicroVideo flags
        if re.search(rb'GCamera:MotionPhoto\s*=\s*"?1"?', xmp) or re.search(
            rb'MotionPhoto\s*=\s*"?1"?', xmp
        ):
            lengths = [int(m.group(1)) for m in ITEM_LENGTH_RE.finditer(xmp)]
            video = max(lengths) if lengths else None
            if video and video > MIN_VIDEO_BYTES:
                return Result(
                    str(path),
                    True,
                    "xmp-motionphoto+Item:Length",
                    video,
                    size,
                )
            ftyp = _find_ftyp(data)
            if ftyp >= 0:
                return Result(
                    str(path),
                    True,
                    "xmp-motionphoto+ftyp",
                    size - ftyp,
                    size,
                )
            return Result(
                str(path),
                True,
                "xmp-motionphoto-flag",
                video,
                size,
                note="flag set; video size unclear",
            )

        for pat in OFFSET_PATTERNS[:4]:
            m = pat.search(xmp)
            if m and m.lastindex:
                val = int(m.group(1))
                if val > MIN_VIDEO_BYTES:
                    return Result(
                        str(path),
                        True,
                        f"xmp-{pat.pattern.decode('latin1', 'ignore')[:32]}",
                        val,
                        size,
                    )

        lengths = [int(m.group(1)) for m in ITEM_LENGTH_RE.finditer(xmp)]
        if lengths:
            video = max(lengths)
            # Require a real video mime or MotionPhoto item semantic.
            # HDR GainMap also uses Container:Directory + Item:Length + image/jpeg.
            has_video_mime = b"video/" in xmp
            has_motion_sem = b'Item:Semantic="MotionPhoto"' in xmp
            if video > MIN_VIDEO_BYTES and (has_video_mime or has_motion_sem):
                return Result(
                    str(path),
                    True,
                    "xmp-Item:Length",
                    video,
                    size,
                )

    ftyp = _find_ftyp(data)
    if ftyp >= 0:
        video = size - ftyp
        if video > MIN_VIDEO_BYTES:
            return Result(str(path), True, "ftyp-after-jpeg", video, size)

    return Result(str(path), False, "none", None, size)


def collect_images(root: Path) -> list[Path]:
    files: list[Path] = []
    for p in sorted(root.rglob("*")):
        if p.is_file() and p.suffix.lower() in IMAGE_EXTS:
            files.append(p)
    return files


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("path", type=Path, help="Folder (or single image) to scan")
    ap.add_argument("--json", action="store_true", help="Print JSON array")
    ap.add_argument(
        "--all",
        action="store_true",
        help="List non-motion files too (default: only motion)",
    )
    args = ap.parse_args()
    root = args.path.expanduser().resolve()
    if not root.exists():
        print(f"Not found: {root}", file=sys.stderr)
        return 1

    paths = [root] if root.is_file() else collect_images(root)
    if not paths:
        print("No images found.", file=sys.stderr)
        return 1

    results = [inspect(p) for p in paths]
    motion = [r for r in results if r.is_motion]

    if args.json:
        out = results if args.all else motion
        print(json.dumps([asdict(r) for r in out], indent=2))
        return 0

    print(f"Scanned {len(results)} image(s) in {root}")
    print(f"Motion photos: {len(motion)}\n")
    if not motion:
        print("None detected.")
        return 0

    print(f"{'file':<55} {'method':<28} {'video':>10} {'file':>10}")
    print("-" * 108)
    for r in motion:
        name = Path(r.path).name
        vb = f"{r.video_bytes/1e6:.2f} MB" if r.video_bytes else "—"
        fb = f"{r.file_bytes/1e6:.2f} MB"
        print(f"{name:<55} {r.method:<28} {vb:>10} {fb:>10}")
        if r.note:
            print(f"  note: {r.note}")

    if args.all:
        static = [r for r in results if not r.is_motion]
        print(f"\nStatic / non-motion: {len(static)}")
        for r in static:
            print(f"  {Path(r.path).name}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
