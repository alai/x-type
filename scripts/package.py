"""Validate and package the unpacked X Type extension using only local tools."""

import hashlib
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "X-Type"
DIST = ROOT / "dist"


def collect():
    manifest_path = SOURCE / "manifest.json"
    if SOURCE.is_symlink() or manifest_path.is_symlink():
        raise SystemExit("Expected a local extension directory and manifest.")
    raw = manifest_path.read_bytes()
    manifest = json.loads(raw)
    version = manifest["version"]
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]+){2}", version):
        raise SystemExit("Expected a three-part version number.")
    if manifest["manifest_version"] != 3 or set(manifest["permissions"]) != {"storage", "fontSettings"}:
        raise SystemExit("Review the manifest version and permissions before packaging.")
    if any(k in manifest for k in ("host_permissions", "optional_host_permissions", "optional_permissions")):
        raise SystemExit("Review the new permissions before packaging.")

    entries = {"manifest.json": raw}

    def include(name, suffix):
        if not re.fullmatch(r"[a-z0-9-]+\." + suffix, name):
            raise SystemExit(f"Unexpected extension filename: {name!r}")
        path = SOURCE / name
        if path.is_symlink() or not path.is_file():
            raise SystemExit(f"Expected a regular file: {name}")
        data = path.read_bytes()
        if suffix == "js":
            subprocess.run(["node", "--check", "-"], input=data, check=True)
        entries[name] = data

    include(manifest["background"]["service_worker"], "js")
    for group in manifest["content_scripts"]:
        if group["matches"] != ["https://x.com/*"]:
            raise SystemExit("Review site access before packaging.")
        for suffix in ("js", "css"):
            for name in group[suffix]:
                include(name, suffix)
    return version, entries


def main():
    version, entries = collect()
    DIST.mkdir(exist_ok=True)
    archive = DIST / f"X-Type-v{version}.zip"
    with ZipFile(archive, "w") as package:
        for name, data in sorted(entries.items()):
            # Use stable metadata and omit machine-specific attributes.
            info = ZipInfo(f"X-Type/{name}")
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            package.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as package:
        for name, data in entries.items():
            if package.read(f"X-Type/{name}") != data:
                raise SystemExit(f"Archive verification failed for {name}")
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    checksum = archive.with_name(archive.name + ".sha256")
    checksum.write_text(f"{digest}  {archive.name}\n", encoding="ascii")
    print(f"{archive.name} ({len(entries)} files)  {digest}")


if __name__ == "__main__":
    main()
