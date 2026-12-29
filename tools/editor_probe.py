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
    # A commandlet can run before the asset registry has scanned engine content.
    world = unreal.load_object(None, "/Engine/Maps/Entry.Entry")
    if not isinstance(world, unreal.World):
        raise RuntimeError("Could not load /Engine/Maps/Entry as a World")
    report = {"project": str(project), "version": version, "map": world.get_path_name().split(".")[0]}
    Path(os.environ["BISHAN_REPORT"]).write_text(json.dumps(report), encoding="utf-8")
    unreal.log("Bishan project probe passed")


probe()
