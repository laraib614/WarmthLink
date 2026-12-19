"""
Zero-Docker Lambda builder for WarmthLink (Linux arm64 / Python 3.12).

Builds the exact `infra/.aws-sam/build/` directory expected by `sam deploy`,
using pre-built manylinux2014_aarch64 wheels so Windows developers can deploy
FastAPI + Pydantic v2 to AWS Lambda without installing Docker Desktop.

Usage:
    .\backend\.venv\Scripts\python.exe .\scripts\build_lambda.py
"""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
INFRA_DIR = ROOT_DIR / "infra"
BUILD_ROOT = INFRA_DIR / ".aws-sam" / "build"
FUNCTION_DIR = BUILD_ROOT / "WarmthLinkBackendFunction"


def dir_size_mb(path: Path) -> float:
    total = sum(p.stat().st_size for p in path.rglob("*") if p.is_file())
    return total / (1024 * 1024)


def main() -> None:
    requirements_file = BACKEND_DIR / "requirements.txt"
    app_src = BACKEND_DIR / "app"
    template_src = INFRA_DIR / "template.yaml"

    if not requirements_file.exists() or not app_src.exists() or not template_src.exists():
        raise FileNotFoundError("Run this script from the WarmthLink repository.")

    if BUILD_ROOT.exists():
        shutil.rmtree(BUILD_ROOT)
    FUNCTION_DIR.mkdir(parents=True, exist_ok=True)

    print("1/3 Installing Linux arm64 (Python 3.12) wheels...")
    cmd = [
        sys.executable,
        "-m",
        "pip",
        "install",
        "--platform",
        "manylinux2014_aarch64",
        "--implementation",
        "cp",
        "--python-version",
        "3.12",
        "--only-binary=:all:",
        "--upgrade",
        "-r",
        str(requirements_file),
        "--target",
        str(FUNCTION_DIR),
    ]
    subprocess.run(cmd, check=True)

    # Strip unnecessary metadata/caches to keep Lambda cold starts tiny
    for pattern in ("*.dist-info", "__pycache__", "*.pyc"):
        for match in FUNCTION_DIR.rglob(pattern):
            if match.is_dir():
                shutil.rmtree(match)
            elif match.is_file():
                match.unlink()

    print("2/3 Copying FastAPI backend application...")
    shutil.copytree(
        app_src,
        FUNCTION_DIR / "app",
        ignore=shutil.ignore_patterns("__pycache__", "*.pyc", ".pytest_cache"),
    )

    print("3/3 Preparing SAM build template...")
    template_text = template_src.read_text(encoding="utf-8")
    if "CodeUri: ../backend/" not in template_text:
        raise RuntimeError("Expected 'CodeUri: ../backend/' in infra/template.yaml")
    built_template = template_text.replace(
        "CodeUri: ../backend/",
        "CodeUri: WarmthLinkBackendFunction",
        1,
    )
    (BUILD_ROOT / "template.yaml").write_text(built_template, encoding="utf-8")

    # Sanity-check native Linux arm64 binary and ensure zero Windows .pyd files leaked
    linux_sos = list(FUNCTION_DIR.rglob("*aarch64-linux-gnu.so"))
    win_pyds = list(FUNCTION_DIR.rglob("*.pyd"))
    if not linux_sos:
        raise RuntimeError("Missing Linux arm64 compiled extension (pydantic_core).")
    if win_pyds:
        raise RuntimeError(f"Unexpected Windows binary in Lambda bundle: {win_pyds}")

    size_mb = dir_size_mb(FUNCTION_DIR)
    print(f"\nSuccess! Built Linux arm64 Lambda bundle in {FUNCTION_DIR}")
    print(f"Unzipped bundle size: {size_mb:.2f} MB (verified {len(linux_sos)} Linux aarch64 .so file(s), 0 Windows .pyd files).")
    print("\nNext step: run `sam deploy --guided` inside the `infra` folder.")


if __name__ == "__main__":
    main()
