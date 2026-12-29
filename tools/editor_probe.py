"""Run only via UE's PythonScript commandlet, without changing any assets."""
import json
import os
from pathlib import Path

import unreal


def probe():
    version = unreal.SystemLibrary.get_engine_version()
    project_dir = Path(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()))
    project = (project_dir / "Bishan.uproject").resolve(strict=True)
    expected = Path(os.environ["BISHAN_EXPECT_PROJECT"]).resolve(strict=True)
    if not project.samefile(expected) or not version.startswith("5.9."):
        raise RuntimeError(f"Unexpected Unreal project or build: {project}, {version}")
    if not unreal.EditorAssetLibrary.does_asset_exist("/Engine/Maps/Entry"):
        raise RuntimeError("Missing default engine map /Engine/Maps/Entry")
    report = {"project": str(project), "version": version, "map": "/Engine/Maps/Entry"}
    Path(os.environ["BISHAN_REPORT"]).write_text(json.dumps(report), encoding="utf-8")
    unreal.log("Bishan project probe passed")


probe()
