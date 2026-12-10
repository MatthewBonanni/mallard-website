// The install picker, at the top of the installation page. install_picker.py writes its data from
// Mallard's installation guide and Spack package: the commands of uv, the desktop app, the Python API,
// the container and the portable binaries (one per combination of choices), and the Spack variants and
// CMake options from which the Spack and source lines are built. The query string holds the choices
// (?product=solver&method=spack&hw=nvidia&gpu=h100...), so a link preselects them. Without JavaScript
// the page shows a link to the Quick start below it.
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

  var KEYS = ["product", "machine", "hw", "method", "gpu", "tool", "family", "arch"];
  var ROW = {};
  data.rows.forEach(function (r) { ROW[r.id] = r; });
  var params = new URLSearchParams(location.search);
  var sel = {}, adv = {};
  params.forEach(function (v, k) { (KEYS.indexOf(k) >= 0 ? sel : adv)[k] = v; });
  // Defaults until the visitor (or the link) picks: the solver on a cluster with Spack; everything else on
  // this machine's OS, with uv
  var platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
  var thisOS = /mac/i.test(platform) ? "macos" : /win/i.test(platform) ? "wsl" : "linux";
  var chosen = { machine: sel.machine, method: sel.method };   // what the visitor or the link picked
  var moreOpen = Object.keys(adv).length > 0;
  var touched = false;   // the URL records the choices once the visitor makes one
  var detected = !params.get("machine") && !!params.get("method");

  if (sel.method && !sel.product) sel.product = "solver";
  var head = el("p", "mallard-install__head", "Install Mallard " + data.version + ": pick what you want, then copy the commands.");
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
    sel.product = a.dataset.product;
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

  function row(id, label, options, avail, showAll) {
    if (avail.indexOf(sel[id]) < 0) sel[id] = avail[0];
    var group = el("div", "mallard-install__row");
    group.setAttribute("role", "radiogroup");
    var l = el("span", "mallard-install__label", label);
    l.id = "mallard-install-" + id;
    group.setAttribute("aria-labelledby", l.id);
    group.appendChild(l);
    var opts = el("div", "mallard-install__options");
    options.forEach(function (o) {
      var ok = avail.indexOf(o[0]) >= 0;
      if (!ok && !showAll) return;
      var b = el("button", null, o[1]);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(sel[id] === o[0]));
      b.dataset.row = id;
      b.dataset.value = o[0];
      if (!ok) { b.disabled = true; b.title = "Not available with these choices"; }
      b.addEventListener("click", function () {
        sel[id] = o[0];
        chosen[id] = o[0];
        touched = true;
        render();
        var again = form.querySelector('button[data-row="' + id + '"][data-value="' + o[0] + '"]');
        if (again) again.focus();
      });
      opts.appendChild(b);
    });
    group.appendChild(opts);
    form.appendChild(group);
  }

  function matches(e, id, v) { return !e.when[id] || e.when[id].indexOf(v) >= 0; }
  function ids(options) { return options.map(function (o) { return o[0]; }); }

  function methodAvailable(m) {
    if (m === "spack" || m === "source") return !!data[m] && data[m].machine.indexOf(sel.machine) >= 0;
    return data.entries.some(function (e) {
      return matches(e, "product", "solver") && matches(e, "method", m) && matches(e, "machine", sel.machine) && matches(e, "hw", sel.hw);
    });
  }
  // The hardware a product offers on this machine: every one for the solver, else those of its entries
  function hwAvailable(h) {
    if (sel.machine === "macos" && h !== "cpu") return false;
    if (sel.product === "solver") return true;
    return data.entries.some(function (e) { return matches(e, "product", sel.product) && matches(e, "machine", sel.machine) && matches(e, "hw", h); });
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
    row("product", ROW.product.label, ROW.product.options, ids(ROW.product.options), true);
    var solver = sel.product === "solver";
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
    sel.machine = chosen.machine || (solver ? "cluster" : thisOS);
    var machines = ids(ROW.machine.options).filter(function (m) {
      return solver || data.entries.some(function (e) { return matches(e, "product", sel.product) && matches(e, "machine", m); });
    });
    if (machines.indexOf(sel.machine) < 0) sel.machine = machines.indexOf(thisOS) >= 0 ? thisOS : machines[0];
    // The Python API is the same everywhere: no machine, hardware or way to install to pick
    if (sel.product !== "api") row("machine", ROW.machine.label, ROW.machine.options.filter(function (o) { return machines.indexOf(o[0]) >= 0; }), machines, true);
    var plat = sel.machine === "macos" ? "macos" : "linux";
    if (solver || sel.product === "everything") {
      var hws = ids(ROW.hw.options).filter(hwAvailable);
      row("hw", ROW.hw.label, ROW.hw.options, hws, true);
    }
    var out;
    if (solver) {
      var methods = ids(ROW.method.options).filter(methodAvailable);
      sel.method = methods.indexOf(chosen.method) >= 0 ? chosen.method
                 : sel.machine === "cluster" && methods.indexOf("spack") >= 0 ? "spack" : methods[0];
      row("method", ROW.method.label, ROW.method.options, methods, true);
    }
    if (solver && (sel.method === "spack" || sel.method === "source")) {
      var gpus = (data.gpus[sel.hw] || []).filter(function (g) { return sel.method === "source" || g.spack; });
      if (gpus.length) row("gpu", "GPU", gpus.map(function (g) { return [g.id, g.label]; }), ids(gpus.map(function (g) { return [g.id]; })));
      out = sel.method === "spack" ? spack(plat) : source(plat);
      out.installs = data[sel.method].installs;
    } else {
      var cands = data.entries.filter(function (e) {
        return matches(e, "product", sel.product) && (!solver || matches(e, "method", sel.method)) &&
               (sel.product === "api" || matches(e, "machine", sel.machine)) &&
               (sel.product === "api" || sel.product === "gui" || matches(e, "hw", sel.hw));
      });
      SUB.forEach(function (r) {
        var rel = cands.filter(function (e) { return e.when[r.id]; });
        if (!rel.length) return;
        var avail = ids(r.options).filter(function (v) { return rel.some(function (e) { return e.when[r.id].indexOf(v) >= 0; }); });
        row(r.id, r.label, r.options, avail);
        cands = cands.filter(function (e) { return matches(e, r.id, sel[r.id]); });
      });
      var e = cands[0];
      out = { lines: [e.cmd], controls: [], anchor: e.anchor, note: e.note, installs: e.installs };
    }
    installs.textContent = "Installs: " + out.installs;
    code.textContent = out.lines.join("\n");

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
    var link = el("a", null, "below");
    link.href = GUIDE + out.anchor;
    foot.append("Details ", link, ".");

    var q = new URLSearchParams();
    KEYS.forEach(function (k) {
      if (form.querySelector('[data-row="' + k + '"]') && sel[k]) q.set(k, sel[k]);
    });
    var keys = out.controls.map(function (c) { return c.key; });
    Object.keys(adv).forEach(function (k) { if (keys.indexOf(k) >= 0) q.set(k, adv[k]); });
    var url = location.pathname + "?" + q.toString() + location.hash;
    if (touched && url !== location.pathname + location.search + location.hash) history.replaceState(null, "", url);
  }
  render();
  root.classList.add("is-ready");
})();
