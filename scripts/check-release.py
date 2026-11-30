"""Validate the SDK's independent SemVer, version constants and release metadata."""
import hashlib
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = 'package.json'
MANIFEST_PATTERN = '"version"\\s*:\\s*"([^"]+)"'
CONSTANT = 'src/version.ts'
CONSTANT_PATTERN = 'SDK_VERSION\\s*=\\s*[\\\'"]([^\\\'"]+)'

version = re.search(MANIFEST_PATTERN, (ROOT / MANIFEST).read_text(), re.MULTILINE).group(1)
constant = re.search(CONSTANT_PATTERN, (ROOT / CONSTANT).read_text()).group(1)
assert re.fullmatch(r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?", version), "Invalid SemVer"
assert version == constant, "Package metadata and SDK User-Agent version disagree"
meta = json.loads((ROOT / "openapi/contract-meta.json").read_text(encoding="utf-8"))
contract = (ROOT / "openapi/backend.json").read_text(encoding="utf-8")
assert meta["sdkVersion"] == version, "Package metadata and SDK contract version disagree"
assert hashlib.sha256(contract.encode("utf-8")).hexdigest() == meta["generatedFromBackend"]["sha256"], (
    "API contract checksum disagrees with contract metadata"
)
tag = os.environ.get("RELEASE_TAG")
if not tag and os.environ.get("GITHUB_REF_TYPE") == "tag":
    tag = os.environ["GITHUB_REF_NAME"]
if tag:
    assert tag == "v" + version, "Tag and SDK version disagree"
for required in ("LICENSE", "README.md", "GUIDE.md", "CHANGELOG.md"):
    assert (ROOT / required).is_file(), "Missing package document: " + required
assert "MIT License" in (ROOT / "LICENSE").read_text(), "Review SDK licensing"
print("SDK release metadata valid:", version)
