#!/usr/bin/env python3
"""Generate one unique key and a local Espruino upload snippet; never print secrets."""
import argparse
import json
import os
from pathlib import Path
import secrets


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="private output directory, e.g. secrets/watch1")
    args = parser.parse_args()
    args.directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    paths = [args.directory / "watch.key", args.directory / "watch-key-upload.js"]
    if any(path.exists() for path in paths):
        parser.error("output exists; choose a new directory to rotate a key")
    key = secrets.token_hex(32)
    snippet = 'require("Storage").writeJSON("k9teleop.key.json", ' + json.dumps({"key": key}) + ');\n'
    for path, content in zip(paths, [key + "\n", snippet]):
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w") as stream:
            stream.write(content)
    print("Created private key and upload snippet in", args.directory)
    print("Transfer watch.key privately to the Jetson; execute watch-key-upload.js once on the watch.")


if __name__ == "__main__":
    main()
