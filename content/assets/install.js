// The install picker, at the top of the installation page. install_picker.py writes its data from
// Mallard's installation guide and Spack package: the commands of uv, the desktop app, the Python API,
// the container and the portable binaries (one per combination of choices), and the Spack variants and
// CMake options from which the Spack and source lines are built. The first row is a multi-select: the
// solver includes the Python API (checked and locked while the solver is), the API and the desktop app can
// also go alone. A choice that does not apply stays visible, grayed, with the reason as its tooltip. The
// query string holds the choices (?product=solver,gui&method=pip&hw=nvidia&gpu=h100...; product=everything
// is solver,gui), so a link preselects them. Without JavaScript the page shows a link to the Quick start
// below it.
(function () {
  var root = document.querySelector(".mallard-install");
  var script = document.getElementById("mallard-install-data");
  if (!root || !script) return;
  var code = root.querySelector("pre > code");
  if (!code) return;
  var data = JSON.parse(script.textContent);
  var GUIDE = "";
  var HOST = { openmp: "OpenMP", threads: "C++ threads", serial: "Serial" };
  var SUB = [
    { id: "tool", label: "Container", options: [["docker", "Docker"], ["apptainer", "Apptainer"]] },
    { id: "family", label: "MPI", options: [["mpich", "MPICH family (MPICH, Cray MPICH, Intel MPI, MVAPICH)"],
                                          ["openmpi", "Open MPI 4.x or 5.x"]] },
    { id: "arch", label: "Architecture", options: [["auto", "Detect (uname -m)"], ["x86_64", "x86-64"],
                                                    ["aarch64", "arm64"]] },
  ];

  var KEYS = ["product", "version", "machine", "hw", "method", "gpu", "tool", "family", "arch"];
  var ROW = {};
  data.rows.forEach(function (r) { ROW[r.id] = r; });
  var params = new URLSearchParams(location.search);
  var sel = {}, adv = {};
  params.forEach(function (v, k) { (KEYS.indexOf(k) >= 0 ? sel : adv)[k] = v; });
  // Defaults until the visitor (or the link) picks: the solver on a cluster with Spack; everything else on
  // this machine's OS, with uv
  var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
  var thisOS = /mac/i.test(platform) ? "macos" : /win/i.test(platform) ? "wsl" : "linux";
  var chosen = {};   // what the visitor or the link picked, kept while other choices gray it out
  Object.keys(sel).forEach(function (k) { if (k !== "product") chosen[k] = sel[k]; });
  var moreOpen = Object.keys(adv).length > 0;
  var touched = false;   // the URL records the choices once the visitor makes one
  var detected = !params.get("machine") && !!params.get("method");

  // The first row: what the visitor checked. The solver includes the API, so api here is the visitor's own
  // check, which shows (unlocked) again when the solver is unchecked.
  var comp = { solver: false, api: false, gui: false };
  (sel.product === "everything" ? "solver,gui" : sel.product || "solver").split(",")
    .forEach(function (p) { if (p in comp) comp[p] = true; });
  var kind;   // the entries' product: solver, everything (solver and app), gui or api; null for nothing
  function hasProduct(p) { return data.entries.some(function (e) { return matches(e, "product", p); }); }
  function apiEntry() { return data.entries.filter(function (e) { return matches(e, "product", "api") && e.when.product[0] === "api"; })[0]; }
  // Versions: the site's version selector's, newest release first and main last, with what each channel has
  var LATEST = data.version;
  var VERSIONS = data.versions.filter(function (v) { return v.id !== "main"; })
    .concat(data.versions.filter(function (v) { return v.id === "main"; }));
  var VER = {};
  VERSIONS.forEach(function (v) { VER[v.id] = v; });
  function ver() { return VER[sel.version] || VER[LATEST]; }
  function since(has) {
    var rel = VERSIONS.filter(function (v) { return v.id !== "main" && has(v); });
    return rel.length ? rel[rel.length - 1].id : null;
  }
  var CHANNEL = { pip: "PyPI", binary: "The portable binaries", container: "The images", spack: "Spack's package" };
  var HAS = {
    pip: function (v) { return !!v.pip; }, binary: function (v) { return !!(v.binary && v.binary.length); },
    container: function (v) { return !!v.container; }, spack: function (v) { return !!v.spack; },
    source: function (v) { return !!v.source; }, gui: function (v) { return !!v.gui; }, python: function (v) { return !!v.python; },
    api: function (v) { return !!(v.python || v.pysource); },
  };
  function verWhy(m, v) {
    v = v || ver();
    if (v.id === "main") return { pip: "No wheels of main: build it with Spack or from source",
                                  binary: "No portable binaries of main: build it with Spack or from source",
                                  container: "No images of main: build it with Spack or from source" }[m] ||
                                (CHANNEL[m] || m) + " has no main";
    var first = since(HAS[m]);
    return first ? (CHANNEL[m] || m) + " has Mallard from " + first + " on" : (CHANNEL[m] || m) + " has no " + v.id;
  }
  // The latest release's commands, for the version picked
  function pin(cmd, m) {
    var v = ver(), x = v.id, img = "ghcr.io/matthewbonanni/mallard";
    if (!v.verify) cmd = cmd.replace(/mallard install verify/g, "mallard --version");
    if (m === "binary") cmd = cmd.replace(/^v=\S+/, "v=" + x);
    if (m === "source" && x !== "main")
      cmd = cmd.replace("git clone https://", "git clone --branch v" + x + (v.submodules ? " --recurse-submodules" : "") + " https://");
    if (x === LATEST) return cmd;
    if (m === "spack") cmd = cmd.replace(/^spack install mallard\b/m, "spack install mallard@" + x);
    if (m === "container") cmd = cmd.split(img + ":cuda").join(img + ":" + x + "-cuda").replace(new RegExp(img.replace(/\./g, "\\.") + "(?=\\s|$)", "gm"), img + ":" + x);
    if (m === "pip") cmd = cmd.replace(/mallard-(solver(\[[\w,]+\])?|python)(?=["\s]|$)/gm, "mallard-$1==" + x);
    return cmd;
  }
  function label(id, v) { return (ROW[id].options.filter(function (o) { return o[0] === v; })[0] || [v, v])[1]; }
  var head = el("p", "mallard-install__head", "Install Mallard: pick what you want, then copy the commands.");
  var installs = el("p", "mallard-install__installs");
  var form = el("div", "mallard-install__rows");
  var more = el("details", "mallard-install__more");
  var foot = el("p", "mallard-install__note");
  var fallback = root.querySelector(".mallard-install__fallback");
  if (fallback) fallback.remove();
  root.insertBefore(head, root.firstChild);
  root.insertBefore(form, head.nextSibling);
  root.insertBefore(more, form.nextSibling);
  root.insertBefore(installs, more.nextSibling);
  root.appendChild(foot);
  foot.addEventListener("click", function (ev) {
    var a = ev.target.closest("a[data-product]");
    if (!a) return;
    ev.preventDefault();
    comp[a.dataset.product] = true;
    touched = true;
    render();
  });
  more.addEventListener("toggle", function () { moreOpen = more.open; });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  // A row of choices, one of which is picked. Those not in avail stay, grayed, with why(value) as their
  // tooltip; off (a reason) grays the whole row, which then does not apply.
  function row(id, text, options, avail, why, off) {
    if (off) avail = [];
    else if (avail.indexOf(chosen[id]) >= 0) sel[id] = chosen[id];
    else if (avail.indexOf(sel[id]) < 0) sel[id] = avail[0];
    var group = el("div", "mallard-install__row" + (off ? " is-off" : ""));
    group.setAttribute("role", "radiogroup");
    group.dataset.row = id;
    if (off) group.dataset.off = "1";
    var l = el("span", "mallard-install__label", text);
    l.id = "mallard-install-" + id;
    group.setAttribute("aria-labelledby", l.id);
    group.appendChild(l);
    var opts = el("div", "mallard-install__options");
    options.forEach(function (o) {
      var ok = avail.indexOf(o[0]) >= 0;
      var b = button(o, id, "radio", !off && sel[id] === o[0], ok ? "" : off || (why && why(o[0])) || "Not available with these choices");
      b.addEventListener("click", function () {
        if (!ok) return;
        sel[id] = o[0];
        chosen[id] = o[0];
        touched = true;
        rerender(id, o[0]);
      });
      opts.appendChild(b);
    });
    group.appendChild(opts);
    form.appendChild(group);
  }

  // The version, a dropdown styled like the header's version selector: the latest release, the older ones,
  // then main. A version the checked components can't use is disabled, with the reason in its text.
  function versionRow(avail, why, off) {
    if (off) avail = [];
    else if (avail.indexOf(chosen.version) >= 0) sel.version = chosen.version;
    else if (avail.indexOf(sel.version) < 0) sel.version = avail.indexOf(LATEST) >= 0 ? LATEST : avail[0];
    var group = el("div", "mallard-install__row" + (off ? " is-off" : ""));
    group.dataset.row = "version";
    if (off) group.dataset.off = "1";
    var l = el("label", "mallard-install__label", "Version");
    l.htmlFor = "mallard-install-version";
    group.appendChild(l);
    var wrap = el("div", "mallard-install__options mallard-install__options--select");
    var select = el("select", "mallard-install__select");
    select.id = "mallard-install-version";
    VERSIONS.forEach(function (v) {
      var ok = avail.indexOf(v.id) >= 0;
      var op = el("option", null, v.id + (v.id === LATEST ? " (latest)" : v.id === "main" ? " (development)" : "") +
                                  (ok || off ? "" : " \u2014 " + why(v.id)));
      op.value = v.id;
      op.disabled = !ok && !off;
      select.appendChild(op);
    });
    select.value = sel.version;
    if (off) { select.disabled = true; select.title = off; wrap.appendChild(el("span", "mallard-install__why", off)); }
    select.addEventListener("change", function () {
      sel.version = chosen.version = select.value;
      touched = true;
      render();
      var again = form.querySelector("#mallard-install-version");
      if (again) again.focus();
    });
    wrap.insertBefore(select, wrap.firstChild);
    group.appendChild(wrap);
    form.appendChild(group);
  }

  // An option: its label, and its note (o[2]) in small type; a disabled one keeps its focus and tooltip
  function button(o, id, role, checked, reason, sub) {
    var b = el("button", null, o[1]);
    b.type = "button";
    b.setAttribute("role", role);
    b.setAttribute("aria-checked", String(checked));
    b.dataset.row = id;
    b.dataset.value = o[0];
    if (sub || o[2]) b.appendChild(el("span", "mallard-install__sub", sub || "(" + o[2] + ")"));
    if (reason) {
      b.setAttribute("aria-disabled", "true");
      b.title = reason;
      var d = el("span", "mallard-install__sr", ". " + reason);
      b.appendChild(d);
    }
    return b;
  }

  function rerender(id, v) {
    render();
    var again = form.querySelector('button[data-row="' + id + '"][data-value="' + v + '"]');
    if (again) again.focus();
  }

  // The first row, a multi-select: the solver checks and locks the Python API
  function productRow() {
    var group = el("div", "mallard-install__row");
    group.setAttribute("role", "group");
    group.dataset.row = "product";
    var l = el("span", "mallard-install__label", ROW.product.label);
    l.appendChild(el("span", "mallard-install__hint", "one or more"));
    l.id = "mallard-install-product";
    group.setAttribute("aria-labelledby", l.id);
    group.appendChild(l);
    var opts = el("div", "mallard-install__options mallard-install__options--multi");
    ROW.product.options.forEach(function (o) {
      var p = o[0], reason = "", sub = "", checked = comp[p];
      if (p === "api" && comp.solver) { checked = true; reason = "Included with the solver"; sub = "included with the solver"; }
      if (p === "gui" && comp.solver && !hasProduct("everything")) reason = "Not offered with the solver yet";
      var b = button(o, "product", "checkbox", checked, reason, sub);
      var box = el("span", "mallard-install__box");
      box.setAttribute("aria-hidden", "true");
      // The check, symmetric about the centre of its viewBox, so it sits centred in the box at any zoom
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 12 12");
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M2.5 6.25 L5 8.75 L9.5 3.25");
      svg.appendChild(path);
      box.appendChild(svg);
      b.insertBefore(box, b.firstChild);
      b.addEventListener("click", function () {
        if (reason) return;
        comp[p] = !comp[p];
        touched = true;
        rerender("product", p);
      });
      opts.appendChild(b);
    });
    group.appendChild(opts);
    form.appendChild(group);
  }

  function matches(e, id, v) { return !e.when[id] || e.when[id].indexOf(v) >= 0; }
  function ids(options) { return options.map(function (o) { return o[0]; }); }

  // The guide's one command for the solver with the desktop app, from PyPI, where it fits this machine and hardware
  function everythingEntry(anyVersion) {
    return data.entries.filter(function (e) {
      return matches(e, "product", "everything") && matches(e, "machine", sel.machine) && matches(e, "hw", sel.hw) &&
             (anyVersion || (ver().gui && (sel.hw !== "nvidia" || ver().cuda)));
    })[0];
  }
  function guiEntry() {
    return data.entries.filter(function (e) { return matches(e, "product", "gui") && matches(e, "machine", sel.machine); })[0];
  }
  // The Python API of the version picked: its wheel, else its package built from Git (no compiler; from 0.10.0)
  function apiCommand() {
    var v = ver(), wheel = apiEntry();
    if (v.python && wheel) return { cmd: pin(wheel.cmd, "pip"), note: wheel.note };
    return { cmd: 'uv pip install "mallard-python @ git+https://github.com/MatthewBonanni/mallard@' +
                  (v.id === "main" ? "main" : "v" + v.id) + '#subdirectory=tools"',
             note: "Builds the package from source with Git (no compiler). It has no reader library of its own, as the " +
                   "wheel has: it reads output through a Mallard " + v.id + " install's, its <code>mallard</code> on " +
                   "<code>PATH</code> (or <code>MALLARD_LIBRARY</code>). Needs " +
                   '<a href="https://docs.astral.sh/uv/getting-started/installation/">uv</a>.' };
  }
  function methodOK(m, anyVersion) {
    return methodAvailable(m, anyVersion) || (kind === "everything" && m === "pip" && !!everythingEntry(anyVersion));
  }

  function methodAvailable(m, anyVersion) {
    if (!anyVersion && !HAS[m](ver())) return false;
    if (m === "spack" || m === "source") return !!data[m] && data[m].machine.indexOf(sel.machine) >= 0;
    return data.entries.some(function (e) {
      return matches(e, "product", "solver") && matches(e, "method", m) && matches(e, "machine", sel.machine) && matches(e, "hw", sel.hw);
    });
  }
  // The hardware a product offers on this machine: every one for the solver, else those of its entries
  function hwAvailable(h) {
    if (sel.machine === "macos" && h !== "cpu") return false;
    if (kind === "solver" || kind === "everything") return true;
    return data.entries.some(function (e) { return matches(e, "product", kind) && matches(e, "machine", sel.machine) && matches(e, "hw", h); });
  }

  // A choice of the "More options" panel: its value from the URL, else the picker's default
  function opt(key, fallbackValue) { return key in adv ? adv[key] : fallbackValue; }
  function onoff(key, def) {
    var v = opt(key, null);
    return v === null ? def : v === "on" || v === "ON" || v === "1" || v === "true";
  }
  function setAdv(key, value, def) {
    touched = true;
    if (value === def) delete adv[key]; else adv[key] = value === true ? "on" : value === false ? "off" : value;
    render();
  }

  function control(container, o) {
    var item = el("label", "mallard-install__opt");
    var input;
    if (o.values) {
      item.appendChild(el("span", "mallard-install__optlabel", o.label));
      input = el("select");
      o.values.forEach(function (v) {
        var op = el("option", null, v[1]);
        op.value = v[0];
        input.appendChild(op);
      });
      input.value = o.value;
      input.addEventListener("change", function () { setAdv(o.key, input.value, o.def); });
      item.appendChild(input);
    } else {
      input = el("input");
      input.type = "checkbox";
      input.checked = o.value;
      input.addEventListener("change", function () { setAdv(o.key, input.checked, o.def); });
      item.appendChild(input);
      item.appendChild(el("span", "mallard-install__optlabel", o.label));
    }
    input.disabled = !!o.disabled;
    if (o.disabled) item.classList.add("is-disabled");
    item.title = o.title || "";
    container.appendChild(item);
  }

  function gpu() {
    var list = data.gpus[sel.hw] || [];
    return list.filter(function (g) { return g.id === sel.gpu; })[0];
  }

  function spack(plat) {
    var s = data.spack, tokens = ["spack install mallard"], vals = {}, controls = [];
    vals.cuda = sel.hw === "nvidia"; vals.rocm = sel.hw === "amd"; vals.sycl = sel.hw === "intel";
    var g = gpu();
    if (vals.cuda) tokens.push("+cuda cuda_arch=" + g.spack);
    if (vals.rocm) tokens.push("+rocm amdgpu_target=" + g.spack);
    if (vals.sycl) tokens.push("+sycl");
    var host = opt("host", s.hostDefault[plat]);
    controls.push({ key: "host", label: "Host backend", values: s.host.map(function (h) { return [h[0], HOST[h[0]] || h[0]]; }),
                    value: host, def: s.hostDefault[plat], title: "Kokkos host backend" });
    s.host.forEach(function (h) {
      var on = h[0] === host;
      vals[h[0]] = on;
      if (on !== s.bools[h[0]][plat]) tokens.push((on ? "+" : "~") + h[0]);
    });
    function holds(spec) {
      var re = /([+~])(\w+)|(\w+)=(\w+)/g, m, ok = true;
      while ((m = re.exec(spec))) ok = ok && (m[1] ? vals[m[2]] === (m[1] === "+") : String(vals[m[3]]) === m[4]);
      return ok;
    }
    s.variants.forEach(function (v) {
      var def = v.default[plat];
      if (v.values) {
        var choices = v.multi ? [[String(def), v.values.join(" and ")]].concat(v.values.map(function (x) { return [x, x + " only"]; }))
                              : v.values.map(function (x) { return [x, x]; });
        var val = opt(v.name, String(def));
        controls.push({ key: v.name, label: v.label, values: choices, value: val, def: String(def), title: v.description });
        if (val !== String(def)) tokens.push(v.name + "=" + val);
        return;
      }
      var exists = !v.when || holds(v.when);
      var pick = v.name === "nccl" && sel.machine === "cluster" && vals.cuda ? true : def;
      var value = exists && onoff(v.name, pick), title = v.description + " (" + (def ? "+" : "~") + v.name + " by default)";
      var forced = s.conflicts.filter(function (c) { return c.spec === "+" + v.name && holds(c.when); })[0];
      if (forced) { value = false; title = forced.msg; }
      else if (!exists) title = v.description + " (needs " + v.when + ")";
      vals[v.name] = value;
      controls.push({ key: v.name, label: v.label, value: value, def: pick, disabled: !exists || !!forced, title: title });
      if (exists && value !== def) tokens.push((value ? "+" : "~") + v.name);
    });
    return { lines: s.before.concat([tokens.join(" ")], s.after), controls: controls, anchor: s.anchor, note: s.note };
  }

  // The configure line, wrapped as the guide wraps it: a unit (the GPU backend with its compiler) stays whole
  function wrap(units) {
    var lines = [units[0]];
    units.slice(1).forEach(function (u) {
      var last = lines[lines.length - 1];
      if ((last + " " + u).length > 92) lines.push("    " + u); else lines[lines.length - 1] = last + " " + u;
    });
    return lines.join(" \\\n");
  }

  function source(plat) {
    var s = data.source, flags = [s.base], controls = [], vals = {};
    var hostDef = plat === "macos" ? "threads" : "openmp";
    var host = opt("host", hostDef);
    controls.push({ key: "host", label: "Host backend", values: s.host.map(function (h) { return [h[0], HOST[h[0]] || h[0]]; }),
                    value: host, def: hostDef, title: "Kokkos host backend" });
    var g = gpu();
    var backend = s.host.filter(function (h) { return h[0] === host; })[0][1];
    flags.push(s.device[sel.hw] ? s.device[sel.hw].replace("{arch}", g.kokkos) + " " + backend : backend);
    s.options.forEach(function (o) {
      if (o.values) {
        var val = opt(o.name, o.default);
        controls.push({ key: o.name, label: o.label, values: o.values.map(function (x) { return [x, x + "D"]; }),
                        value: val, def: o.default, title: o.description });
        if (val !== o.default) flags.push("-D" + o.name + "=" + val);
        return;
      }
      var ok = o.needs.every(function (n) { return vals[n]; }) && (!o.hw || o.hw.indexOf(sel.hw) >= 0);
      var pick = o.default;
      if (sel.machine === "cluster" && (o.name === "Mallard_ENABLE_MPI" || (o.name === "Mallard_ENABLE_NCCL" && sel.hw === "nvidia"))) pick = true;
      var value = ok && onoff(o.name, pick);
      vals[o.name] = value;
      var title = o.name + ": " + o.description;
      if (!ok) title = "Needs " + o.needs.concat(o.hw ? [o.hw.join(" or ") + " GPU"] : []).join(", ") + ". " + title;
      controls.push({ key: o.name, label: o.label, value: value, def: pick, disabled: !ok, title: title });
      if (value !== o.default) flags.push("-D" + o.name + "=" + (value ? "ON" : "OFF"));
    });
    if (sel.hw === "amd" && vals.Mallard_ENABLE_MPI && vals.Mallard_ENABLE_KAMINPAR) flags.push(s.pic);
    var note = { nvidia: "Needs CUDA 13.4 or newer and GCC 15 as the host compiler.",
                 amd: "Needs ROCm 10.1, with the HIP development headers and hipCUB.",
                 intel: "Needs oneAPI 2026.2 (icpx)." }[sel.hw] || "";
    return { lines: s.before.concat([wrap(flags)], s.after), controls: controls, anchor: s.anchor, note: note };
  }

  function render() {
    form.textContent = "";
    productRow();
    var api = comp.api || comp.solver;
    kind = comp.solver ? (comp.gui ? "everything" : "solver") : comp.gui ? "gui" : api ? "api" : null;
    var solver = kind === "solver";
    if (detected && sel.method && (solver || kind === "everything")) {
      // A link that names the way to install but not the machine: this machine if it has it, else the first that does
      detected = false;
      var guess = thisOS;
      sel.hw = sel.hw || "cpu";
      var found = (guess ? [guess] : []).concat(ids(ROW.machine.options)).some(function (m) {
        sel.machine = m;
        return methodAvailable(sel.method);
      });
      if (!found) sel.machine = guess;
      chosen.machine = sel.machine;
    }
    var none = kind ? "" : "Pick what to install first";
    var S = solver || kind === "everything";

    // The version: any for the solver (a source build takes every one); the API needs its package (a wheel, or Git)
    var apiOnly = kind === "api" || (kind === "gui" && comp.api);
    var versions = !kind || (kind === "gui" && !comp.api) ? []
      : VERSIONS.filter(function (v) { return !apiOnly || HAS.api(v); }).map(function (v) { return v.id; });
    sel.version = chosen.version || sel.version || LATEST;
    if (versions.length && versions.indexOf(sel.version) < 0) sel.version = versions.indexOf(LATEST) >= 0 ? LATEST : versions[0];
    versionRow(versions, function () { return "no Python package of its own (from " + since(HAS.api) + " on)"; },
               none || (kind === "gui" && !comp.api && "The desktop app has releases of its own"));
    var what = kind === "api" ? "The Python API" : comp.api && !comp.solver ? "The desktop app and the Python API" : "The desktop app";

    // The machine: any for the solver or the API alone; the desktop app's machines with the app
    sel.machine = chosen.machine || (solver ? "cluster" : thisOS);
    var machines = ids(ROW.machine.options).filter(function (m) {
      return !comp.gui || data.entries.some(function (e) { return matches(e, "product", "gui") && matches(e, "machine", m); });
    });
    if (machines.indexOf(sel.machine) < 0) sel.machine = machines.indexOf(thisOS) >= 0 ? thisOS : machines[0];
    row("machine", ROW.machine.label, ROW.machine.options, machines, function (m) {
      return m === "cluster" ? "The desktop app isn't installed on a cluster: pick the machine you sit at (it can install the solver on a cluster for you)"
                             : "The desktop app isn't available on this machine (" + label("machine", m) + ")";
    }, none);
    var plat = sel.machine === "macos" ? "macos" : "linux";

    var hws = S ? ids(ROW.hw.options).filter(hwAvailable) : [];
    row("hw", ROW.hw.label, ROW.hw.options, hws, function () {
      return "Mallard runs on the CPU on macOS: it has no GPU backend there";
    }, none || (!S && what + " runs the same on any hardware"));

    var methods = [];
    if (S) {
      methods = ids(ROW.method.options).filter(function (m) { return methodOK(m); });
      sel.method = methods.indexOf(chosen.method) >= 0 ? chosen.method
                 : sel.machine === "cluster" && methods.indexOf("spack") >= 0 ? "spack" : methods[0];
    }
    row("method", ROW.method.label, ROW.method.options, methods, function (m) {
      if (methodOK(m, true) && !HAS[m](ver())) return verWhy(m);
      var hw = sel.hw;
      sel.hw = "cpu";
      var onMachine = methodOK(m, true);
      sel.hw = hw;
      return onMachine ? "Not available for this hardware (" + label("hw", hw) + ")"
                       : "Not available on this machine (" + label("machine", sel.machine) + ")";
    }, none || (!S && what + " installs one way, below"));

    var out, ev = kind === "everything" && sel.method === "pip" && everythingEntry();
    if (!kind) {
      out = { lines: [], controls: [], anchor: "#quick-start", note: "", installs: "nothing yet: pick what to install" };
    } else if (ev) {
      out = { lines: [pin(ev.cmd, "pip")], controls: [], anchor: ev.anchor, note: ev.note, installs: ev.installs };
    } else if (S && (sel.method === "spack" || sel.method === "source")) {
      var gpus = (data.gpus[sel.hw] || []).filter(function (g) { return sel.method === "source" || g.spack; });
      if (gpus.length) row("gpu", "GPU", gpus.map(function (g) { return [g.id, g.label]; }), ids(gpus.map(function (g) { return [g.id]; })));
      out = sel.method === "spack" ? spack(plat) : source(plat);
      out.installs = data[sel.method].installs;
      out.lines = out.lines.map(function (l) { return pin(l, sel.method); });
    } else if (S) {
      var v = ver();
      var cands = data.entries.filter(function (e) {
        return matches(e, "product", "solver") && matches(e, "method", sel.method) && matches(e, "machine", sel.machine) &&
               matches(e, "hw", sel.hw) &&
               (!e.when.family || e.when.family.some(function (f) { return (v.binary || []).indexOf(f) >= 0; })) &&
               (!e.when.tool || e.when.tool.indexOf("apptainer") < 0 || v.apptainer);
      });
      SUB.forEach(function (r) {
        var rel = cands.filter(function (e) { return e.when[r.id]; });
        if (!rel.length) return;
        var avail = ids(r.options).filter(function (x) { return rel.some(function (e) { return e.when[r.id].indexOf(x) >= 0; }); });
        row(r.id, r.label, r.options, avail, function () { return "Not offered for this machine and hardware"; });
        cands = cands.filter(function (e) { return matches(e, r.id, sel[r.id]); });
      });
      var e = cands[0];
      out = { lines: [pin(e.cmd, sel.method)], controls: [], anchor: e.anchor, note: e.note, installs: e.installs };
    } else if (kind === "gui") {
      var g = guiEntry();
      out = { lines: [g.cmd], controls: [], anchor: g.anchor, note: g.note, installs: g.installs };
    } else {
      var a = apiCommand();
      out = { lines: [a.cmd], controls: [], anchor: "#the-python-api", note: a.note, installs: "Python API" };
    }
    function addNote(n) { out.note = (out.note ? out.note + " " : "") + n; }
    if (S && sel.method === "source") addNote("Builds from source: needs a C++20 compiler and CMake.");
    // The desktop app with a solver from elsewhere than its one PyPI command: its own install after the solver's
    if (kind === "everything" && !ev) {
      var gi = guiEntry();
      out.lines = out.lines.concat(gi.cmd.split("\n"));
      addNote("The desktop app: " + gi.note.split(" The app drives")[0].replace("<strong>Download: ", "<strong>download ").replace("(Needs ", "(needs ") +
              " It drives the solver installed here.");
      out.installs += " + desktop app";
    }
    // The Python API: after the binaries and a source build (the version's wheel), and with the app alone
    var missingApi = "";
    var noPy = S && !ev && (data.noPython || []).indexOf(sel.method) >= 0;
    if (noPy && !ver().python) {
      missingApi = sel.method === "source"
        ? "A source build installs no Python package: after <code>cmake --install</code>, <code>uv pip install " +
          "&lt;prefix&gt;/share/mallard/tools</code> adds it (<a href=\"#python-package\">Python package</a>)."
        : "The portable binaries have no Python package, nor the library it reads through, and mallard-python is on PyPI from " +
          since(HAS.python) + " on.";
      addNote(missingApi);
      out.installs = out.installs.replace(" + Python API", "");
    } else if (noPy || (kind === "gui" && comp.api)) {
      var ap = apiCommand();
      out.lines = out.lines.concat([ap.cmd]);
      addNote(noPy ? (sel.method === "binary" ? "The portable binaries have no Python package" : "A source build installs no Python package") +
                     ": the last command adds the Python API to a Python project (3.10 or newer)."
                   : "The last command adds the Python API to a Python project (3.10 or newer)." + (ver().python ? "" : " " + ap.note));
      if (kind === "gui") out.installs = out.installs + " + Python API";
    }
    var apiButton = form.querySelector('button[data-row="product"][data-value="api"]');
    if (missingApi && apiButton) {
      apiButton.querySelector(".mallard-install__sub").textContent = "not in this install";
      apiButton.title = "This version's " + (sel.method === "source" ? "source build" : "portable binaries") + " leave it out: see below";
      apiButton.querySelector(".mallard-install__sr").textContent = ". " + apiButton.title;
    }
    installs.textContent = "Installs: " + out.installs;
    code.textContent = out.lines.join("\n");
    root.classList.toggle("is-empty", !kind);

    more.textContent = "";
    more.hidden = !out.controls.length;
    if (out.controls.length) {
      more.appendChild(el("summary", null, "More options"));
      var grid = el("div", "mallard-install__grid");
      out.controls.forEach(function (c) { control(grid, c); });
      more.appendChild(grid);
      more.open = moreOpen;
    }

    foot.innerHTML = out.note ? out.note + " " : "";
    foot.hidden = !kind;
    var link = el("a", null, "below");
    link.href = GUIDE + out.anchor;
    foot.append("Details ", link, ".");

    var q = new URLSearchParams();
    var picked = ["solver", "api", "gui"].filter(function (p) { return comp[p] && !(p === "api" && comp.solver); });
    if (picked.length) q.set("product", picked.join(","));
    KEYS.forEach(function (k) {
      if (k !== "product" && form.querySelector('.mallard-install__row[data-row="' + k + '"]:not([data-off])') && sel[k]) q.set(k, sel[k]);
    });
    var keys = out.controls.map(function (c) { return c.key; });
    Object.keys(adv).forEach(function (k) { if (keys.indexOf(k) >= 0) q.set(k, adv[k]); });
    var url = location.pathname + "?" + q.toString().replace(/%2C/g, ",") + location.hash;
    if (touched && url !== location.pathname + location.search + location.hash) history.replaceState(null, "", url);
  }
  render();
  root.classList.add("is-ready");
})();
