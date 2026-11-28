import configparser
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import List

from .custom_types import AppEntry


# Linux apps register themselves with .desktop files (the same files your
# app launcher reads). These live in an `applications` folder inside each
# XDG data directory. Earlier directories take precedence (user over system).
def get_application_dirs() -> List[Path]:

    data_home = os.environ.get("XDG_DATA_HOME", str(Path.home() / ".local/share"))
    data_dirs = os.environ.get("XDG_DATA_DIRS", "/usr/local/share:/usr/share")

    dirs = [data_home] + data_dirs.split(":")

    # flatpak and snap dirs, in case XDG_DATA_DIRS doesn't list them
    # (it can be missing them when the server is started outside a desktop session)
    dirs += [
        str(Path.home() / ".local/share/flatpak/exports/share"),
        "/var/lib/flatpak/exports/share",
        "/var/lib/snapd/desktop",
    ]

    application_dirs: List[Path] = []

    for d in dirs:
        path = Path(d) / "applications"

        if d and path.is_dir() and path not in application_dirs:
            application_dirs.append(path)

    return application_dirs


# "Visual Studio Code" -> "visual-studio-code"
def make_command_name(display_name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", display_name.lower()).strip("-")


def parse_desktop_file(path: Path) -> configparser.SectionProxy | None:

    parser = configparser.ConfigParser(interpolation=None, strict=False)
    parser.optionxform = str  # type: ignore  # keys are case-sensitive

    try:
        parser.read_string(path.read_text(errors="replace"))
    except (configparser.Error, OSError):
        return None

    if not parser.has_section("Desktop Entry"):
        return None

    return parser["Desktop Entry"]


# decides whether a desktop entry is a real, launchable, visible app
def is_launchable(entry: configparser.SectionProxy) -> bool:

    if entry.get("Type") != "Application":
        return False

    if entry.get("NoDisplay", "false") == "true" or entry.get("Hidden", "false") == "true":
        return False

    if not entry.get("Name") or not entry.get("Exec"):
        return False

    # respect desktop-specific entries (e.g. GNOME-only settings panels)
    desktops = os.environ.get("XDG_CURRENT_DESKTOP", "").split(":")
    only_show_in = [d for d in entry.get("OnlyShowIn", "").split(";") if d]
    not_show_in = [d for d in entry.get("NotShowIn", "").split(";") if d]

    if only_show_in and not any(d in only_show_in for d in desktops):
        return False

    if any(d in not_show_in for d in desktops):
        return False

    # TryExec names a binary that must exist for the entry to be valid
    try_exec = entry.get("TryExec")

    if try_exec and shutil.which(try_exec) is None:
        return False

    return True


def get_apps() -> List[AppEntry]:

    seen_ids: set[str] = set()
    apps: List[AppEntry] = []

    for app_dir in get_application_dirs():
        for path in sorted(app_dir.rglob("*.desktop")):

            # the desktop id is the path relative to the dir, with / -> -
            desktop_id = str(path.relative_to(app_dir)).replace("/", "-")

            # a user-level file with the same id overrides the system one,
            # even when the override hides it, so mark it seen either way
            if desktop_id in seen_ids:
                continue
            seen_ids.add(desktop_id)

            entry = parse_desktop_file(path)

            if entry is None or not is_launchable(entry):
                continue

            display_name = entry.get("Name", "")

            apps.append({
                "name": make_command_name(display_name),
                "display_name": display_name,
                "id": desktop_id,
                "path": str(path),
            })

    # two apps can share a display name; disambiguate with the desktop id
    name_counts: dict[str, int] = {}

    for app in apps:
        name_counts[app["name"]] = name_counts.get(app["name"], 0) + 1

    for app in apps:
        if name_counts[app["name"]] > 1:
            app["name"] = make_command_name(app["id"].removesuffix(".desktop"))

    apps.sort(key=lambda app: app["name"])

    return apps


# Exact name wins. Otherwise, every app whose name starts with the query,
# and failing that, every app whose name or display name contains it.
def find_apps(query: str) -> List[AppEntry]:

    query = make_command_name(query)
    apps = get_apps()

    exact = [app for app in apps if app["name"] == query]
    if exact:
        return exact

    prefix = [app for app in apps if app["name"].startswith(query)]
    if prefix:
        return prefix

    return [
        app for app in apps
        if query in app["name"] or query in make_command_name(app["display_name"])
    ]


def launch_app(app: AppEntry) -> None:

    # `gio launch` runs the desktop file exactly like the app launcher would.
    # No shell is involved, and only paths from get_apps() are ever passed.
    # A new session detaches the app, so it keeps running if Askerisk quits.
    subprocess.Popen(
        ["gio", "launch", app["path"]],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
