"""Extract an authenticated ZIP into a new private directory, never over a tree."""
import json
import os
from pathlib import Path
import re
import shutil
import stat
import sys
import unicodedata
import zipfile

MAX_ARCHIVE = 512 * 1024 * 1024
MAX_FILE = 128 * 1024 * 1024
MAX_TOTAL = 2 * 1024 * 1024 * 1024
MAX_ENTRIES = 100000


def extract(archive, destination, profile=None):
    if profile not in (None, "checkpoint"):
        raise ValueError("SUCCESSOR_ZIP_PROFILE_INVALID")
    max_archive, max_file, max_total, max_entries = ((2 * 1024 * 1024, 1536 * 1024, 1536 * 1024, 3) if profile == "checkpoint" else (MAX_ARCHIVE, MAX_FILE, MAX_TOTAL, MAX_ENTRIES))
    archive, destination = Path(archive), Path(destination)
    if not archive.is_file() or archive.is_symlink() or archive.stat().st_size > max_archive:
        raise ValueError("SUCCESSOR_ZIP_ARCHIVE_INVALID")
    with zipfile.ZipFile(archive) as source:
        entries, seen, file_paths, total = source.infolist(), set(), set(), 0
        if not entries or len(entries) > max_entries:
            raise ValueError("SUCCESSOR_ZIP_ENTRY_LIMIT")
        for entry in entries:
            name = entry.filename
            normalized = name[:-1] if entry.is_dir() else name
            mode = entry.external_attr >> 16
            if (name != entry.orig_filename or not normalized or len(name.encode("utf-8")) > 1024 or
                    unicodedata.normalize("NFC", name) != name or
                    re.search(r"[\\:\x00-\x1f\x7f]", name) or
                    any(p in ("", ".", "..") or p.endswith((".", " ")) for p in normalized.split("/")) or
                    normalized.casefold() in seen or
                    entry.flag_bits & 1 or entry.compress_type not in (0, 8) or
                    stat.S_IFMT(mode) not in (0, stat.S_IFDIR if entry.is_dir() else stat.S_IFREG) or
                    entry.file_size < 0 or entry.file_size > max_file or
                    (entry.is_dir() and entry.file_size != 0)):
                raise ValueError("SUCCESSOR_ZIP_ENTRY_INVALID")
            seen.add(normalized.casefold())
            if not entry.is_dir():
                file_paths.add(normalized.casefold())
            total += entry.file_size
        if total > max_total:
            raise ValueError("SUCCESSOR_ZIP_EXPANSION_LIMIT")
        for name in seen:
            parts = name.split("/")
            if any("/".join(parts[:i]) in file_paths for i in range(1, len(parts))):
                raise ValueError("SUCCESSOR_ZIP_PARENT_FILE")
        # Destination must be absent. Parent is an owned private workspace.
        destination.mkdir(mode=0o700)
        try:
            written = 0
            for entry in entries:
                target = destination / entry.filename
                if entry.is_dir():
                    target.mkdir(mode=0o700, parents=True, exist_ok=True)
                    continue
                target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
                fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
                count = 0
                with os.fdopen(fd, "wb") as output, source.open(entry) as input_file:
                    while chunk := input_file.read(1024 * 1024):
                        count += len(chunk)
                        written += len(chunk)
                        if count > max_file or written > max_total:
                            raise ValueError("SUCCESSOR_ZIP_EXPANSION_LIMIT")
                        output.write(chunk)
                if count != entry.file_size:
                    raise ValueError("SUCCESSOR_ZIP_SIZE_MISMATCH")
            return {"files": len(file_paths), "bytes": written}
        except BaseException:
            shutil.rmtree(destination)
            raise


if __name__ == "__main__":
    try:
        if len(sys.argv) not in (3, 4):
            raise ValueError("SUCCESSOR_ZIP_ARGUMENTS_REQUIRED")
        print(json.dumps(extract(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) == 4 else None)))
    except Exception:
        # Paths, signed URLs, content and parser exceptions are not operator logs.
        print("SUCCESSOR_ZIP_REJECTED", file=sys.stderr)
        sys.exit(1)
