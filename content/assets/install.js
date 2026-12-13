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
    var opts = el("div", "mallard-install__options" + (id === "version" ? " mallard-install__options--compact" : ""));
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
    if (kind === "solver") return true;
    if (h === "nvidia" && !ver().cuda) return false;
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
    var app = kind === "everything" || kind === "gui";
    if (detected && sel.method && solver) {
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

    var vneed = kind === "everything" ? "gui" : kind === "api" || (kind === "gui" && comp.api) ? "python" : null;
    var versions = !kind || kind === "gui" && !comp.api ? [] : VERSIONS.filter(function (v) { return !vneed || HAS[vneed](v); }).map(function (v) { return v.id; });
    sel.version = chosen.version || sel.version || LATEST;
    if (versions.length && versions.indexOf(sel.version) < 0) sel.version = versions.indexOf(LATEST) >= 0 ? LATEST : versions[0];
    row("version", "Version", VERSIONS.map(function (v) {
      return [v.id, v.id, v.id === LATEST ? "latest" : v.id === "main" ? "development" : ""].filter(function (x, i) { return i < 2 || x; });
    }), versions, function (x) {
      if (vneed === "gui") return x === "main" ? "No wheels of main, which the desktop app comes with: uncheck the desktop app to build main"
                                               : "The desktop app comes with the solver from PyPI from " + since(HAS.gui) + " on";
      return x === "main" ? "No wheel of main's Python API: check the solver to build main, which includes it"
                          : "mallard-python is on PyPI from " + since(HAS.python) + " on";
    }, none || (kind === "gui" && !comp.api && "The desktop app has releases of its own"));
    var what = kind === "api" ? "The Python API" : comp.api && !comp.solver ? "The desktop app and the Python API" : "The desktop app";

    sel.machine = chosen.machine || (solver ? "cluster" : thisOS);
    var machines = ids(ROW.machine.options).filter(function (m) {
      return solver || data.entries.some(function (e) { return matches(e, "product", kind) && matches(e, "machine", m); });
    });
    if (machines.indexOf(sel.machine) < 0) sel.machine = machines.indexOf(thisOS) >= 0 ? thisOS : machines[0];
    row("machine", ROW.machine.label, ROW.machine.options, machines, function (m) {
      return m === "cluster" ? "The desktop app isn't installed on a cluster: pick the machine you sit at (it can install the solver on a cluster for you)"
                             : "The desktop app isn't available on this machine (" + label("machine", m) + ")";
    }, none || (kind === "api" && "The Python API installs the same way on every machine"));
    var plat = sel.machine === "macos" ? "macos" : "linux";

    var hws = solver || kind === "everything" ? ids(ROW.hw.options).filter(hwAvailable) : [];
    row("hw", ROW.hw.label, ROW.hw.options, hws, function (h) {
      if (sel.machine === "macos") return "Mallard runs on the CPU on macOS: it has no GPU backend there";
      return "With the desktop app, the solver installs from PyPI, whose GPU builds are for NVIDIA GPUs on Linux";
    }, none || (kind !== "solver" && kind !== "everything" && what + " runs the same on any hardware"));

    var methods = [];
    if (solver) {
      methods = ids(ROW.method.options).filter(function (m) { return methodAvailable(m); });
      sel.method = methods.indexOf(chosen.method) >= 0 ? chosen.method
                 : sel.machine === "cluster" && methods.indexOf("spack") >= 0 ? "spack" : methods[0];
    } else if (kind === "everything") {
      methods = ids(ROW.method.options).filter(function (m) {
        return data.entries.some(function (e) { return matches(e, "product", "everything") && e.when.method && matches(e, "method", m); });
      });
    }
    row("method", ROW.method.label, ROW.method.options, methods, function (m) {
      if (!solver) return "With the desktop app, the solver installs from PyPI (" + label("method", methods[0] || "pip") + ")";
      if (methodAvailable(m, true) && !HAS[m](ver())) return verWhy(m);
      var hw = sel.hw;
      sel.hw = "cpu";
      var onMachine = methodAvailable(m, true);
      sel.hw = hw;
      return onMachine ? "Not available for this hardware (" + label("hw", hw) + ")"
                       : "Not available on this machine (" + label("machine", sel.machine) + ")";
    }, none || (!solver && kind !== "everything" && what + " installs one way, below"));

    var out;
    if (!kind) {
      out = { lines: [], controls: [], anchor: "#quick-start", note: "", installs: "nothing yet: pick what to install" };
    } else if (solver && (sel.method === "spack" || sel.method === "source")) {
      var gpus = (data.gpus[sel.hw] || []).filter(function (g) { return sel.method === "source" || g.spack; });
      if (gpus.length) row("gpu", "GPU", gpus.map(function (g) { return [g.id, g.label]; }), ids(gpus.map(function (g) { return [g.id]; })));
      out = sel.method === "spack" ? spack(plat) : source(plat);
      out.installs = data[sel.method].installs;
      out.lines = out.lines.map(function (l) { return pin(l, sel.method); });
    } else {
      var cands = data.entries.filter(function (e) {
        return matches(e, "product", kind) && (!solver || matches(e, "method", sel.method)) &&
               (kind === "api" || matches(e, "machine", sel.machine)) &&
               (kind === "api" || kind === "gui" || matches(e, "hw", sel.hw));
      });
      var v = ver();
      cands = cands.filter(function (e) {
        return (!e.when.family || e.when.family.some(function (f) { return (v.binary || []).indexOf(f) >= 0; })) &&
               (!e.when.tool || e.when.tool.indexOf("apptainer") < 0 || v.apptainer);
      });
      SUB.forEach(function (r) {
        var rel = cands.filter(function (e) { return e.when[r.id]; });
        if (!rel.length) return;
        var avail = ids(r.options).filter(function (v) { return rel.some(function (e) { return e.when[r.id].indexOf(v) >= 0; }); });
        row(r.id, r.label, r.options, avail, function () { return "Not offered for this machine and hardware"; });
        cands = cands.filter(function (e) { return matches(e, r.id, sel[r.id]); });
      });
      var e = cands[0];
      out = { lines: [pin(e.cmd, solver || kind === "everything" ? sel.method : "pip")], controls: [], anchor: e.anchor,
              note: e.note, installs: e.installs };
    }
    // The Python API after the binaries and a source build (the wheel of that version), and with the app alone
    var extra = apiEntry(), missingApi = "";
    var noPy = solver && (data.noPython || []).indexOf(sel.method) >= 0;
    if (noPy && !(extra && ver().python)) {
      missingApi = sel.method === "source"
        ? "A source build installs no Python package: after <code>cmake --install</code>, <code>uv pip install " +
          "&lt;prefix&gt;/share/mallard/tools</code> adds it (<a href=\"#python-package\">Python package</a>)."
        : "The portable binaries have no Python package, and mallard-python is on PyPI from " + since(HAS.python) + " on.";
      out.note = (out.note ? out.note + " " : "") + missingApi;
      out.installs = "solver";
    } else if (extra && (noPy || (kind === "gui" && comp.api))) {
      out.lines = out.lines.concat([pin(extra.cmd, "pip")]);
      out.note = (out.note ? out.note + " " : "") + (kind === "gui"
        ? "The last command adds the Python API to a Python project (3.10 or newer)."
        : (sel.method === "binary" ? "The portable binaries have no Python package" : "A source build installs no Python package") +
          ": the last command adds the Python API to a Python project (3.10 or newer).");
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
