"""Validate static portfolio links, image descriptions, and switch targets."""
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlparse

SITE = Path(__file__).resolve().parent


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.file = file
        self.ids = set()
        self.refs = []
        self.controls = []
        self.h1s = 0
        self.images = 0
        self.captions = 0
        self.feed(file.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            assert attrs["id"] not in self.ids, (self.file, attrs["id"])
            self.ids.add(attrs["id"])
        if "aria-controls" in attrs:
            self.controls.append(attrs["aria-controls"])
        if tag == "h1":
            self.h1s += 1
        if tag == "figcaption":
            self.captions += 1
        if tag == "img":
            self.images += 1
            assert {"alt", "src", "width", "height"} <= attrs.keys(), attrs
        if tag == "a" and "data-view" in attrs:
            assert attrs["aria-label"] and attrs["href"], attrs
        if attrs.get("target") == "_blank":
            assert "noopener" in attrs["rel"], attrs
        for field in ("src", "href"):
            if field in attrs:
                self.refs.append(attrs[field])


pages = {p: Page(p) for p in SITE.glob("*.html")}
assert set(p.name for p in pages) == {"index.html", "about.html"}
for file, page in pages.items():
    assert page.h1s == 1
    assert set(page.controls) <= page.ids
    for ref in page.refs:
        url = urlparse(ref)
        if url.scheme in {"https", "mailto"}:
            continue
        assert ref not in {"", "#"} and not url.scheme, ref
        target = (file.parent / url.path).resolve() if url.path else file
        if target.is_dir():
            target = target / "index.html"
        assert SITE in target.parents and target.is_file(), (file, ref)
        if url.fragment:
            assert url.fragment in pages[target].ids, (file, ref)
    print(file.name, len(page.refs), "references,", page.images, "images")
home = pages[SITE / "index.html"]
assert home.captions >= 10 and len(home.controls) == 4
assert {"case-study", "problem", "process", "testing", "development", "outcome"} <= home.ids
css = SITE / "assets/site.css"
for path in re.findall(r'url\("([^"]+)"\)', css.read_text()):
    assert (css.parent / path).is_file(), path
print("All static checks passed.")
