"""MkDocs hook for the documented versions (build.sh, devsite.py, assets/versions.js):

- assets/pages.json: the version's pages (URL to title) and its redirects (former URL to
  current URL), so the version selector can tell which versions have the page shown;
- in a release (extra.root_url, from devsite.py), the pages that are the same in every
  version (home, gallery, validation) take their media, and figures the release does
  not have, from the root site rather than a copy per release; their links to pages the
  release does not have go to its missing/ page, and to sections it lacks, to the page.
"""
import json
import re
from pathlib import Path
from urllib.parse import quote, urlsplit

from markdown.extensions.toc import slugify

SHARED = {"index.md", "gallery.md", "validation.md"}
MEDIA = re.compile(r'(\]\(|(?:src|href|poster|data-poster)=")(?:\.\./)?((?:media|validation)/[^)"\s#]+\.\w+)')
DOC_LINK = re.compile(r"\]\((docs/[\w/.-]+\.\w+)(#[^)\s]*)?\)")
HEADING = re.compile(r"^#+\s+(.+?)\s*$", re.M)
EXPLICIT = re.compile(r"""(?:\{[^}]*#|\bid=["'])([\w-]+)""")
titles = {}


def url_of(src):
    """content-relative Markdown path as a site-relative directory URL: docs/x.md -> docs/x/"""
    path = src.removesuffix(".md").removesuffix("index")
    return path + "/" if path and not path.endswith("/") else path


def anchors(markdown):
    """The anchors a page's Markdown source defines: its headings' slugs and explicit ids."""
    found = set(EXPLICIT.findall(markdown))
    for heading in HEADING.findall(markdown):
        found.add(slugify(re.sub(r"\s*\{[^}]*\}$", "", heading), "-"))
    return found


def on_config(config):
    titles.clear()


def on_page_markdown(markdown, page, config, files):
    root = config.extra.get("root_url")
    if not root or page.file.src_uri not in SHARED:
        return markdown
    here = urlsplit(config.site_url).path
    for key in ("hero_image", "hero_image_small"):
        if key in page.meta:
            page.meta[key] = root + page.meta[key]

    def doc(m):
        target = files.get_file_from_path(m.group(1))
        if not target and not m.group(1).endswith(".md"):   # a figure added after the release: the root's
            return f"]({root}{m.group(1)}{m.group(2) or ''})"
        if not target:
            return f"]({here}missing/?page={quote(url_of(m.group(1)), safe='')})"
        if m.group(2) and m.group(2)[1:] not in anchors(target.content_string):
            return f"]({m.group(1)})"
        return m.group(0)

    return DOC_LINK.sub(doc, MEDIA.sub(lambda m: m.group(1) + root + m.group(2), markdown))


def on_page_context(context, page, config, nav):
    if page.file.src_uri != "missing.md":
        titles[page.url] = page.title
    return context


def on_post_build(config):
    redirects = {}
    if "redirects" in config.plugins:
        for old, new in config.plugins["redirects"].config["redirect_maps"].items():
            redirects[url_of(old)] = url_of(new.partition("#")[0])
    out = Path(config.site_dir) / "assets" / "pages.json"
    out.write_text(json.dumps({"pages": titles, "redirects": redirects}, sort_keys=True))
