#!/usr/bin/env python3
"""Turn a copy of this repository into the documentation of one release, under its path.

    devsite.py COPY OUT_DIR PATH      before pages.py assembles the release's pages

build.sh copies mkdocs.yml, pages.py, hooks/, overrides/, data/, the pages of content/
(home, gallery, validation, missing) and its assets/, docs/ and examples.json into COPY;
this script points the copy's site at OUT_DIR (out/v0.9.0) and its site URL at PATH
(v0.9.0/). Home, gallery and validation are the same in every version; hooks/versions.py
takes their media from the root site (extra.root_url). The API reference, generated
from main only, is a link to the root's. The dashboard measures main, so its links to
documentation pages go to the root's too.
"""
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit


def main():
    copy, out, path = Path(sys.argv[1]), Path(sys.argv[2]).resolve(), sys.argv[3]
    config = (copy / "mkdocs.yml").read_text()
    site = re.search(r"^site_url: (\S+)$", config, re.M).group(1)
    config = config.replace(f"site_url: {site}", f"site_url: {site}{path}", 1)
    config = re.sub(r"^site_dir: .*$", f"site_dir: {out}", config, flags=re.M)
    config = re.sub(r"^( *- [^:\n]+: )docs/api/index\.html$", rf"\g<1>{site}docs/api/", config, flags=re.M)
    # install/, the install picker's former page, redirects to the installation page (pages.py does it for the root)
    config = config.replace("      redirect_maps:\n", "      redirect_maps:\n        install.md: docs/installation.md\n", 1)
    config = config.replace("\nextra:\n", f"\nextra:\n  root_url: {urlsplit(site).path}\n", 1)
    # A release keeps its own guide/quick_start.md, where it has one
    config = config.replace("        docs/guide/quick_start.md: docs/installation.md\n", "", 1)
    (copy / "mkdocs.yml").write_text(config)
    dashboard = copy / "content" / "docs" / "dashboard.md"
    dashboard.write_text(re.sub(r"\]\(([\w/.-]+)\.md(#[^)]*)?\)", lambda m: f"]({site}docs/{m.group(1)}/{m.group(2) or ''})",
                                dashboard.read_text()))


if __name__ == "__main__":
    main()
