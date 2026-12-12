// Version selector in the header: the versions the site documents (build.sh: main at
// the root, then each release under v<version>/), from #mallard-versions. A click opens
// the menu and a click on a version goes there. Switching keeps the page (and its
// anchor) when the other version has it, else goes to its closest existing ancestor,
// else to that version's documentation index. Each candidate is checked with a HEAD
// request: a release lacks the pages added after it and the root-only pages (home,
// gallery, validation, install, API reference).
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
  var cur = versions.filter(function (v) { return v.title === data.dataset.current; })[0] || versions[0];
  // The longest matching prefix: /mallard/v0.9.0/ over /mallard/
  var here = versions
    .filter(function (v) { return location.pathname.indexOf(v.path) === 0; })
    .sort(function (a, b) { return b.path.length - a.path.length; })[0];
  var rel = (here ? location.pathname.slice(here.path.length) : "").replace(/(^|\/)index\.html$/, "$1");

  // The page itself (with its anchor), then its ancestors below docs/, then docs/
  function candidates(v) {
    var list = [v.path + rel];
    var parts = rel.split("/").filter(Boolean);
    for (var n = parts.length - 1; n > 0; n--) {
      var up = parts.slice(0, n).join("/") + "/";
      if (up !== "docs/") list.push(v.path + up);
    }
    return list;
  }
  var targets = {};
  function resolve(v) {
    if (!targets[v.path]) {
      var list = candidates(v);
      var fallback = v.path + "docs/";
      var tryFrom = function (i) {
        if (i === list.length) return Promise.resolve(fallback);
        return fetch(list[i], { method: "HEAD", cache: "no-cache" })
          .then(function (r) { return r.ok; }, function () { return false; })
          .then(function (ok) { return ok ? list[i] + (i === 0 ? location.hash : "") : tryFrom(i + 1); });
      };
      targets[v.path] = tryFrom(0);
    }
    return targets[v.path];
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
  var items = versions.map(function (v) {
    var a = el("a", "mallard-version__item");
    a.href = v.path + rel + location.hash;
    a.setAttribute("role", "menuitemradio");
    a.setAttribute("aria-checked", String(v === cur));
    a.tabIndex = -1;
    a.insertAdjacentHTML("beforeend", icon("M3.5 8.5l3 3 6-7"));
    a.appendChild(el("span", "mallard-version__title", v.title));
    if (v.note) a.appendChild(el("span", "mallard-version__note", v.note));
    a.addEventListener("click", function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
      ev.preventDefault();
      if (v === cur) return close(true);
      a.setAttribute("aria-busy", "true");
      resolve(v).then(function (url) { location.href = url; });
    });
    menu.appendChild(a);
    return a;
  });
  root.appendChild(button);
  root.appendChild(menu);

  function open(focus) {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    // Resolve every target now, so a click goes straight there and a middle click is right
    versions.forEach(function (v, i) {
      if (v !== cur) resolve(v).then(function (url) { items[i].href = url; });
    });
    items[focus].focus();
  }
  function close(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (refocus) button.focus();
  }
  button.addEventListener("click", function () {
    if (menu.hidden) open(versions.indexOf(cur));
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
})();
