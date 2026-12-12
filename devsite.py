#!/usr/bin/env python3
"""Turn a copy of this repository into the documentation of one release, under its path.

    devsite.py COPY OUT_DIR PATH      before pages.py assembles the release's pages

build.sh copies mkdocs.yml, pages.py, hooks/, overrides/, data/ and content's assets/,
docs/ and examples.json into COPY; this script points the copy's site at OUT_DIR
(out/v0.9.0) and its site URL at PATH (v0.9.0/), and makes the pages it leaves out
(home, gallery, validation, install picker, API reference), which only the root site (main) has, links
to the root's. The dashboard measures main, so its links to documentation pages go to the root's too.
"""
import re
import sys
from pathlib import Path


def main():
    copy, out, path = Path(sys.argv[1]), Path(sys.argv[2]).resolve(), sys.argv[3]
    config = (copy / "mkdocs.yml").read_text()
    site = re.search(r"^site_url: (\S+)$", config, re.M).group(1)
    config = config.replace(f"site_url: {site}", f"site_url: {site}{path}", 1)
    config = re.sub(r"^site_dir: .*$", f"site_dir: {out}", config, flags=re.M)
    for page, url in (("index.md", ""), ("validation.md", "validation/"), ("gallery.md", "gallery/"), ("install.md", "install/"),
                      ("docs/api/index.html", "docs/api/")):
        config = re.sub(rf"^( *- [^:\n]+: ){re.escape(page)}$", rf"\g<1>{site}{url}", config, flags=re.M)
    config = config.replace("      redirect_maps:\n", "      redirect_maps:\n        index.md: docs/installation.md\n", 1)
    # The logo and the site name go to the root site's home page, which a release does not have
    config = config.replace("\nextra:\n", f"\nextra:\n  homepage: {site}\n", 1)
    # A release keeps its own guide/quick_start.md, where it has one
    config = config.replace("        docs/guide/quick_start.md: docs/installation.md\n", "", 1)
    (copy / "mkdocs.yml").write_text(config)
    dashboard = copy / "content" / "docs" / "dashboard.md"
    dashboard.write_text(re.sub(r"\]\(([\w/.-]+)\.md(#[^)]*)?\)", lambda m: f"]({site}docs/{m.group(1)}/{m.group(2) or ''})",
                                dashboard.read_text()))


if __name__ == "__main__":
    main()
