// Version selector in the header: the versions the site documents (build.sh: main at
// the root, then each release under v<version>/, every page in each), from
// #mallard-versions. A click opens the menu and a click on a version goes there, to
// the same page and anchor. Which pages a version has, and which it renamed, comes
// from its assets/pages.json (hooks/versions.py). A version without the page is marked
// in the menu ("added in 0.11.0") and leads to its missing/ page, which says so and
// links the nearest version that has it: a switch never lands on another page.
(function () {
  var data = document.getElementById("mallard-versions");
  var topic = document.querySelector(".md-header__topic");
  if (!data || !topic) return;
  var versions;
  try {
    versions = JSON.parse(data.dataset.versions);
  } catch (e) {
    return;
  }
  if (!versions.length) return;
  var mine = Math.max(0, versions.map(function (v) { return v.title; }).indexOf(data.dataset.current));
  var cur = versions[mine];
  // The longest matching prefix: /mallard/v0.9.0/ over /mallard/
  var here = versions
    .filter(function (v) { return location.pathname.indexOf(v.path) === 0; })
    .sort(function (a, b) { return b.path.length - a.path.length; })[0];
  var rel = (here ? location.pathname.slice(here.path.length) : "").replace(/(^|\/)index\.html$/, "$1");
  // A version's missing/ page stands in for the page in its ?page=
  var missing = document.getElementById("mallard-missing");
  if (missing) rel = (new URLSearchParams(location.search).get("page") || "").replace(/^\/+/, "");
  var hash = missing ? "" : location.hash;

  function manifest(v) {
    return fetch(v.path + "assets/pages.json")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return null; });
  }
  // The page's path in a version's manifest m, following renames either way, or null;
  // the current version's manifest (ours) maps the page's former names to it
  function find(m, ours) {
    if (!m) return rel;   // no manifest: assume the page is there
    if (rel in m.pages) return rel;
    if (m.redirects[rel] in m.pages) return m.redirects[rel];
    var old = ours && Object.keys(ours.redirects).filter(function (o) {
      return ours.redirects[o] === rel && o in m.pages;
    })[0];
    return old || null;
  }
  // Per version: {path, title} where it has the page, else null
  var status;
  function load() {
    if (!status) {
      status = Promise.all(versions.map(manifest)).then(function (ms) {
        return versions.map(function (v, i) {
          var p = find(ms[i], ms[mine]);
          return p === null ? null : { path: p, title: ms[i] ? ms[i].pages[p] : null };
        });
      });
    }
    return status;
  }
  function targetOf(found, i) {
    var v = versions[i];
    if (found[i]) return v.path + found[i].path + (found[i].path === rel ? hash : "");
    return v.path + "missing/?page=" + encodeURIComponent(rel);
  }
  // Why version i (newest first) lacks the page
  function absence(found, i) {
    var has = found.map(function (f, j) { return f ? j : -1; }).filter(function (j) { return j >= 0; });
    var newer = has.filter(function (j) { return j < i; });
    var older = has.filter(function (j) { return j > i; });
    if (newer.length && !older.length) {
      var first = versions[newer[newer.length - 1]];
      return first.note === "development" ? "not yet released" : "added in " + first.title;
    }
    if (older.length && !newer.length) return "removed in " + versions[older[0] - 1].title;
    return "not in this version";
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function icon(path) {
    return '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="' + path +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  var root = el("div", "mallard-version");
  var button = el("button", "mallard-version__button");
  button.type = "button";
  button.id = "mallard-version-button";
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "mallard-version-menu");
  button.setAttribute("aria-label", "Documentation version: " + cur.title + (cur.note ? ", " + cur.note : ""));
  button.appendChild(el("span", "mallard-version__label", "Version"));
  button.appendChild(el("span", "mallard-version__value", cur.title));
  button.insertAdjacentHTML("beforeend", icon("M4 6l4 4 4-4"));

  var menu = el("div", "mallard-version__menu");
  menu.id = "mallard-version-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Documentation version");
  menu.hidden = true;
  var heading = el("div", "mallard-version__heading", "Documentation version");
  heading.setAttribute("aria-hidden", "true");
  menu.appendChild(heading);
  var items = versions.map(function (v, i) {
    var a = el("a", "mallard-version__item");
    a.href = v.path + rel + hash;
    a.setAttribute("role", "menuitemradio");
    a.setAttribute("aria-checked", String(v === cur));
    a.tabIndex = -1;
    a.insertAdjacentHTML("beforeend", icon("M3.5 8.5l3 3 6-7"));
    a.appendChild(el("span", "mallard-version__title", v.title));
    a.appendChild(el("span", "mallard-version__note", v.note));
    a.addEventListener("click", function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
      ev.preventDefault();
      if (v === cur) return close(true);
      a.setAttribute("aria-busy", "true");
      load().then(function (found) { location.href = targetOf(found, i); });
    });
    menu.appendChild(a);
    return a;
  });
  root.appendChild(button);
  root.appendChild(menu);

  // Versions without the page: dimmed, with the reason in place of the note
  function mark(found) {
    items.forEach(function (a, i) {
      a.href = targetOf(found, i);
      if (found[i]) return;
      var why = absence(found, i);
      a.classList.add("mallard-version__item--absent");
      a.querySelector(".mallard-version__note").textContent = why;
      a.setAttribute("aria-label", versions[i].title + ", page " + why);
    });
  }
  function open(focus) {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    load().then(mark);
    items[focus].focus();
  }
  function close(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (refocus) button.focus();
  }
  button.addEventListener("click", function () {
    if (menu.hidden) open(mine);
    else close(false);
  });
  button.addEventListener("keydown", function (ev) {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      open(ev.key === "ArrowDown" ? 0 : items.length - 1);
    }
  });
  menu.addEventListener("keydown", function (ev) {
    var i = items.indexOf(document.activeElement);
    var next = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[ev.key];
    if (next !== undefined) {
      ev.preventDefault();
      items[(next + items.length) % items.length].focus();
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      close(true);
    } else if (ev.key === " " && i >= 0) {
      ev.preventDefault();
      items[i].click();
    }
  });
  document.addEventListener("click", function (ev) {
    if (!root.contains(ev.target)) close(false);
  });
  root.addEventListener("focusout", function (ev) {
    if (ev.relatedTarget && !root.contains(ev.relatedTarget)) close(false);
  });
  topic.appendChild(root);

  // The missing/ page: which page, why it is not here, and where to read it
  if (missing) {
    load().then(function (found) {
      var name = (found.filter(Boolean)[0] || {}).title || rel;
      var has = found.map(function (f, i) { return f ? i : -1; }).filter(function (i) { return i >= 0; });
      var near = has.sort(function (a, b) { return Math.abs(a - mine) - Math.abs(b - mine) || a - b; })[0];
      var label = function (v) { return v.note === "development" ? "main (development)" : "Mallard " + v.title; };
      missing.textContent = "";
      var h = el("h1", null, name + " is not in Mallard " + cur.title);
      missing.appendChild(h);
      document.title = h.textContent + " - Mallard";
      var why = found[mine] ? "" : absence(found, mine);
      missing.appendChild(el("p", null,
        near === undefined ? "No documented version has this page." :
        why === "not yet released" ? "This page is new in the development version, after the latest release." :
        why.indexOf("added in ") === 0 ? "This page was added in Mallard " + why.slice(9) + ", after " + cur.title + "." :
        why.indexOf("removed in ") === 0 ? "This page was removed in Mallard " + why.slice(11) + "." :
        "This version's documentation has no such page."));
      var links = el("ul", "mallard-missing__links");
      if (near !== undefined) {
        var a = el("a", null, name + " in " + label(versions[near]));
        a.href = targetOf(found, near);
        links.appendChild(el("li")).appendChild(a);
      }
      var home = el("a", null, label(cur) + " documentation home");
      home.href = cur.path;
      links.appendChild(el("li")).appendChild(home);
      missing.appendChild(links);
    });
  }
})();
