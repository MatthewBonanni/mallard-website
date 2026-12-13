"""The install picker, at the top of the installation page (drawn by content/assets/install.js): the
visitor picks what to install (any of the solver, which includes the Python API, the Python API and the
desktop app), a machine, hardware and way to install, and gets one block of commands.
install/ redirects to it, with its query string.

Everything it offers comes from Mallard's own files at build time:

- the commands: the blocks of the Quick start of docs/installation.md, with only the substitutions
  the guide names (the release, an MPI family, an architecture, the CUDA image), and the desktop
  app's download links;
- Spack's choices: the variants and conflicts of spack/spack_repo/mallard/packages/mallard/package.py,
  checked against the variant table of the guide;
- the source build's choices: the CMake option table of the guide;
- the versions: those of the site's version selector (build.sh), main and each release, with what each
  channel has of it from that release's own installation guide and from package.py's versions (PyPI wheels,
  portable binaries, images, Spack). install.js pins the latest release's commands to the version picked.

What the picker needs and the guide or the package no longer has fails the build, and so does a
variant, conflict or CMake option the picker does not know yet. A way to install the guide does
not document yet (the PyPI wheels, the desktop app, the Python API alone) is left out until its
Quick start block exists. Setting up a third-party tool (uv, Spack, Docker) is never shown, only
linked.
"""
import ast
import json
import re

ROWS = [
    # Several at once; the solver includes the Python API (install.js keeps it checked)
    {"id": "product", "label": "Install", "multi": True, "options": [
        ["solver", "Solver"], ["api", "Python API"], ["gui", "Desktop app (GUI)"]]},
    {"id": "machine", "label": "Machine", "options": [
        ["cluster", "Cluster or supercomputer", "Linux"], ["linux", "Linux workstation"], ["macos", "macOS workstation"],
        ["wsl", "Windows workstation", "WSL"]]},
    {"id": "hw", "label": "Hardware", "options": [
        ["cpu", "CPU"], ["nvidia", "NVIDIA GPU"], ["amd", "AMD GPU"], ["intel", "Intel GPU"]]},
    {"id": "method", "label": "Install with", "options": [
        ["pip", "uv / pip"], ["spack", "Spack"], ["binary", "Portable binary"], ["source", "From source"],
        ["container", "Container"]]},
]

LINUX = ["linux", "wsl", "cluster"]
ALL = ["linux", "macos", "wsl", "cluster"]
DESKTOP = ["linux", "macos", "wsl"]   # the GUI, and everything with it, are for a machine of your own

# What each product or way to install puts on the machine, shown above its commands. "everything" is the
# solver and the desktop app checked together. The portable binaries and a source build have no Python
# package: install.js adds the Python API's block after theirs.
INSTALLS = {"everything": "solver + Python API + desktop app", "gui": "desktop app", "api": "Python API",
            "pip": "solver + Python API", "spack": "solver + Python API", "binary": "solver + Python API",
            "source": "solver + Python API", "container": "solver + Python API"}
UV = "https://docs.astral.sh/uv/getting-started/installation/"
GUI_DOWNLOAD = re.compile(r"\[([^\]]+)\]\((https://github\.com/MatthewBonanni/mallard-gui/releases/latest/download/"
                          r"Mallard-(macos|linux|windows)-[\w.-]+)\)")
GUI_MACHINE = {"macos": ["macos"], "linux": ["linux"], "windows": ["wsl"]}

# GPU targets: Spack's cuda_arch / amdgpu_target and Kokkos' architecture option. The guide names
# the ones marked doc=True; a build fails if it stops naming them.
GPUS = {
    "nvidia": [
        {"id": "t4", "label": "T4, RTX 20xx", "spack": "75", "kokkos": "TURING75"},
        {"id": "a100", "label": "A100", "spack": "80", "kokkos": "AMPERE80", "doc": True},
        {"id": "a40", "label": "A40, RTX 30xx", "spack": "86", "kokkos": "AMPERE86"},
        {"id": "l40s", "label": "L40S, RTX 40xx", "spack": "89", "kokkos": "ADA89"},
        {"id": "h100", "label": "H100, H200, GH200", "spack": "90", "kokkos": "HOPPER90", "doc": True},
        {"id": "b200", "label": "B200, GB200", "spack": "100", "kokkos": "BLACKWELL100"},
        {"id": "rtx50", "label": "RTX 50xx, RTX PRO Blackwell", "spack": "120", "kokkos": "BLACKWELL120"},
    ],
    "amd": [
        {"id": "mi250x", "label": "MI250X, MI210", "spack": "gfx90a", "kokkos": "AMD_GFX90A", "doc": True},
        {"id": "mi300x", "label": "MI300X, MI300A", "spack": "gfx942", "kokkos": "AMD_GFX942", "doc": True},
        {"id": "mi350x", "label": "MI350X, MI355X", "spack": "gfx950", "kokkos": "AMD_GFX950", "doc": True},
    ],
    "intel": [
        {"id": "pvc", "label": "Data Center GPU Max", "spack": None, "kokkos": "INTEL_PVC"},
    ],
}

# Spack variants: how the picker shows each one. A variant of package.py missing here fails the build.
SPACK_HOST = ["openmp", "threads", "serial"]          # one host backend, a choice
SPACK_DEVICE = {"cuda": "nvidia", "rocm": "amd", "sycl": "intel"}   # from the Hardware row
SPACK_LABELS = {
    "dims": "Dimensions", "precision": "Precision", "mpi": "MPI", "gpu_aware_mpi": "GPU-aware MPI",
    "nccl": "NCCL halo exchanges", "kaminpar": "dKaMinPar partitioner", "coolprop": "CoolProp liquids",
    "hdf5": "HDF5", "cgns": "CGNS meshes", "zlib": "zlib compression", "python": "Python package",
}
# conflicts() the picker enforces by construction: one host backend, one device backend, a GPU target
SPACK_BUILT_IN = {("+openmp", "+threads"), ("+cuda", "+rocm"), ("+cuda", "+sycl"), ("+rocm", "+sycl"),
                  ("+cuda", "cuda_arch=none"), ("+rocm", "amdgpu_target=none")}

# CMake options of the guide's table: short label, and what each needs (other options, or a GPU).
# An option of the table missing here fails the build.
CMAKE = {
    "Mallard_DIM": {"label": "Dimension"},
    "Mallard_USE_DOUBLE": {"label": "Double precision"},
    "Mallard_ENABLE_MPI": {"label": "MPI"},
    "Mallard_GPU_AWARE_MPI": {"label": "GPU-aware MPI", "needs": ["Mallard_ENABLE_MPI"], "hw": ["nvidia", "amd"]},
    "Mallard_ENABLE_NCCL": {"label": "NCCL halo exchanges", "needs": ["Mallard_ENABLE_MPI"], "hw": ["nvidia"]},
    "Mallard_ENABLE_KAMINPAR": {"label": "dKaMinPar partitioner", "needs": ["Mallard_ENABLE_MPI"]},
    "Mallard_ENABLE_HDF5": {"label": "HDF5"},
    "Mallard_ENABLE_ZLIB": {"label": "zlib compression"},
    "Mallard_ENABLE_CGNS": {"label": "CGNS meshes", "needs": ["Mallard_ENABLE_HDF5"]},
    "Mallard_ENABLE_COOLPROP": {"label": "CoolProp liquids"},
    "Mallard_ENABLE_LIBRARY": {"label": "C++ library"},
    "Mallard_ENABLE_PYTHON": {"label": "Python package", "needs": ["Mallard_ENABLE_LIBRARY"]},
    "Mallard_PYTHON_INSTALL_DIR": None,   # a path, not a choice
    "Mallard_ENABLE_TESTS": {"label": "Test suite"},
    "Mallard_INSTALL_TESTS": {"label": "Install the tests", "needs": ["Mallard_ENABLE_TESTS"]},
    "Mallard_INSTALL_COMPLETION": {"label": "Shell completion"},
    "Mallard_WARNINGS_AS_ERRORS": {"label": "Warnings as errors"},
    "BUILD_DOCS": {"label": "Doxygen target"},
}

FENCE = re.compile(r"^```[^\n]*\n(.*?)^```[ \t]*$", re.M | re.S)


class Missing(list):
    def need(self, cond, what):
        if not cond:
            self.append(what)
        return cond


def section(text, title):
    m = re.search(rf"^## {re.escape(title)}\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return m.group(1) if m else ""


def quick_block(quick, first, what, missing, optional=False, anywhere=False):
    """The Quick start block whose first line (or, anywhere, any line) matches the regex first."""
    for m in FENCE.finditer(quick):
        block = m.group(1).rstrip("\n")
        if (re.search(first, block, re.M) if anywhere else re.match(first, block)):
            return block
    if not optional:
        missing.append(f"a Quick start block for {what} (first line /{first}/)")
    return None


def table(text, header):
    """Rows (lists of cells) of the Markdown table whose header row starts with header."""
    m = re.search(rf"^\| *{re.escape(header)} *\|.*\n\|[-| ]+\|\n((?:\|.*\n?)+)", text, re.M)
    if not m:
        return None
    return [[c.strip() for c in row.strip().strip("|").split(" | ")] for row in m.group(1).strip().split("\n")]


def plain(md):
    """Table text as plain text, for tooltips."""
    md = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", md)
    return md.replace("`", "").replace("**", "")


def enumerated(quick, text, version, missing):
    """Container, portable binary and pip commands: one per combination of choices."""
    out = []

    def add(cmd, method, anchor, note="", product="solver", **when):
        if cmd is not None:
            head = {"product": [product]} | ({"method": [method]} if product in ("solver", "everything") else {})
            out.append({"when": head | {k: v if isinstance(v, list) else [v] for k, v in when.items()},
                        "cmd": cmd, "anchor": anchor, "note": note,
                        "installs": INSTALLS[method if product == "solver" else product]})

    docker = quick_block(quick, r"docker run ", "Docker", missing)
    image = "ghcr.io/matthewbonanni/mallard"
    if docker and missing.need(docker.startswith("docker run --rm ") and image + " " in docker,
                               f"'docker run --rm' and the image {image} in the Quick start's Docker block") \
            and missing.need("docker run --rm --gpus all ... ghcr.io/matthewbonanni/mallard:cuda ..." in text,
                             "the Docker command for NVIDIA GPUs in Container"):
        add(docker, "container", "#container", machine=ALL, hw="cpu", tool="docker")
        add(docker.replace("docker run --rm ", "docker run --rm --gpus all ", 1).replace(image + " ", image + ":cuda ", 1),
            "container", "#container", 'Needs the <a href="https://docs.nvidia.com/datacenter/cloud-native/'
            'container-toolkit/latest/install-guide.html">NVIDIA Container Toolkit</a>.',
            machine=LINUX, hw="nvidia", tool="docker")
    apptainer = quick_block(quick, r"apptainer pull ", "Apptainer", missing)
    pull = "mallard.sif docker://ghcr.io/matthewbonanni/mallard\n"
    if apptainer and missing.need(pull in apptainer + "\n", f"'apptainer pull {pull.strip()}' in the Quick start") \
            and missing.need("docker://ghcr.io/matthewbonanni/mallard:cuda" in text, "the Apptainer CUDA image") \
            and missing.need("apptainer exec --nv mallard-cuda.sif" in text, "Apptainer on an NVIDIA GPU"):
        add(apptainer, "container", "#container", machine=LINUX, hw="cpu", tool="apptainer")
        gpu = (apptainer + "\n").replace(pull, "mallard-cuda.sif docker://ghcr.io/matthewbonanni/mallard:cuda\n", 1)
        add(gpu.rstrip("\n").replace("apptainer exec mallard.sif", "apptainer exec --nv mallard-cuda.sif"),
            "container", "#container", machine=LINUX, hw="nvidia", tool="apptainer")

    binary = quick_block(quick, r"v=\S+ mpi=", "the portable binaries", missing)
    arches = [row for row in table(text, "Platform") or [] if row[0].startswith("Portable binaries")]
    if binary and missing.need(arches and arches[0][1] == "x86-64, arm64",
                               "the portable binaries' architectures (x86-64, arm64) in Supported platforms") \
            and missing.need("$(uname -m)" in binary, "$(uname -m) in the Quick start's portable binary block"):
        lines = binary.split("\n")
        for mpi in ("mpich", "openmpi"):
            if not missing.need(f"mpi={mpi}" in binary, f"mpi={mpi} in the portable binary block"):
                continue
            for arch, uname in (("auto", None), ("x86_64", "x86_64"), ("aarch64", "aarch64")):
                cmd = "\n".join([f"v={version} mpi={mpi}"] + lines[1:])
                if uname:
                    cmd = cmd.replace("$(uname -m)", uname)
                add(cmd, "binary", "#portable-binaries",
                    "Across nodes, <code>module load</code> the site's MPI first and start Mallard with its "
                    "launcher (<code>srun</code>, <code>mpiexec</code>).",
                    machine=LINUX, hw="cpu", family=mpi, arch=arch)

    needs_uv = f'Needs <a href="{UV}">uv</a>.'
    solver = quick_block(quick, r"^uv tool install mallard-solver(?=\s|$)", "the solver's wheel", missing, optional=True)
    add(solver, "pip", "#pypi", needs_uv, machine=ALL, hw="cpu")
    everything = quick_block(quick, r'^uv tool install "mallard-solver\[gui\]"', "everything", missing, optional=True)
    if everything:
        cuda = '"mallard-solver[gui,cuda]"'
        add(uncomment(everything), "pip", "#everything", needs_uv, product="everything", machine=DESKTOP, hw="cpu")
        if cuda in everything:
            add(uncomment(everything).replace('"mallard-solver[gui]"', cuda, 1), "pip", "#everything", needs_uv,
                product="everything", machine=["linux", "wsl"], hw="nvidia")
    gui = quick_block(quick, r"^uv tool install mallard-gui$", "the desktop app", missing, optional=True, anywhere=True)
    if gui:
        needs = (' The app drives a Mallard solver install and needs one: <a href="?product=solver,gui" data-product="solver">'
                 'install the solver</a> too, here or on a remote machine (the app can install it there).')
        found = set()
        for label, url, os_ in GUI_DOWNLOAD.findall(quick):
            found.add(os_)
            add(gui, "gui", "#the-desktop-app",
                f'<strong>Download: <a href="{url}">{label}</a></strong>, or install it from a terminal ({needs_uv[:-1]}).'
                + needs, product="gui", machine=GUI_MACHINE[os_])
        missing.need(found == set(GUI_MACHINE), "the desktop app's download links for macOS, Linux and Windows")
    add(quick_block(quick, r"^uv pip install mallard-python$", "the Python API", missing, optional=True),
        "api", "#the-python-api", "In a Python project (3.10 or newer), to read Mallard's output into numpy arrays "
        "and script post-processing; the wheel carries Mallard's reader library. With Mallard installed (Spack, a "
        "module, a source build), it uses that install's library, next to <code>mallard</code> on "
        f"<code>PATH</code>. {needs_uv}", product="api", machine=ALL)
    return out


def uncomment(block):
    """A block without its trailing # comments, which name the other choices of the picker."""
    return "\n".join(re.sub(r"\s+# .*$", "", line) for line in block.split("\n"))


def spec_value(node):
    """A variant's default: a constant, or the macOS-dependent defaults of the host backends."""
    if isinstance(node, ast.Constant):
        return {"linux": node.value, "macos": node.value}
    if isinstance(node, ast.Name) and node.id == "IS_DARWIN":
        return {"linux": False, "macos": True}
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not) and getattr(node.operand, "id", "") == "IS_DARWIN":
        return {"linux": True, "macos": False}
    raise ValueError(ast.dump(node))


def spack_variants(package, text, missing):
    tree = ast.parse(package)
    cls = next((n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "Mallard"), None)
    if not missing.need(cls, "class Mallard in package.py"):
        return None
    bases = {getattr(b, "id", "") for b in cls.bases}
    missing.need({"CudaPackage", "ROCmPackage"} <= bases, "Mallard(CudaPackage, ROCmPackage) in package.py")
    variants, conflicts = {}, []
    for stmt in cls.body:
        call = stmt.value if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call) else None
        if not call or not isinstance(call.func, ast.Name):
            continue
        kw = {k.arg: k.value for k in call.keywords}
        if call.func.id == "variant":
            name = call.args[0].value
            v = {"name": name, "description": ast.literal_eval(kw["description"])}
            if "values" in kw:
                v["values"] = list(ast.literal_eval(kw["values"]))
                v["multi"] = bool(ast.literal_eval(kw.get("multi", ast.Constant(False))))
                d = ast.literal_eval(kw["default"])
                v["default"] = {"linux": d, "macos": d}
            else:
                v["default"] = spec_value(kw["default"])
            if "when" in kw:
                v["when"] = ast.literal_eval(kw["when"])
            variants[name] = v
        elif call.func.id == "conflicts":
            a = call.args[0].value
            if a.startswith("%"):
                continue
            conflicts.append({"spec": a, "when": ast.literal_eval(kw["when"]),
                              "msg": ast.literal_eval(kw["msg"]) if "msg" in kw else ""})
    # the variant table of the guide names the same variants
    rows = table(section(text, "Spack"), "Variant")
    if missing.need(rows, "the variant table of the Spack section"):
        documented = {n for row in rows for n in re.findall(r"`([a-z0-9_]+)`", row[0])}
        expected = set(variants) | {"cuda", "cuda_arch", "rocm", "amdgpu_target"}
        missing.need(documented == expected, "the same variants in package.py and the guide's table "
                     f"(only in package.py: {sorted(expected - documented)}, only in the guide: {sorted(documented - expected)})")
    known = set(SPACK_HOST) | set(SPACK_DEVICE) | set(SPACK_LABELS)
    for name in variants:
        missing.need(name in known, f"the picker knows the Spack variant {name} (add it to install_picker.py)")
    for c in conflicts:
        pair = (c["spec"], c["when"])
        simple = re.fullmatch(r"\+(\w+)", c["spec"]) and re.fullmatch(r"~(\w+)", c["when"])
        missing.need(pair in SPACK_BUILT_IN or simple,
                     f"the picker handles the Spack conflict {c['spec']} when {c['when']} (add it to install_picker.py)")
    for name in SPACK_HOST:
        missing.need(name in variants, f"the Spack variant {name}")
    out = {"host": [[n, variants[n]["description"]] for n in SPACK_HOST if n in variants],
           "hostDefault": {m: next((n for n in SPACK_HOST if variants.get(n, {}).get("default", {}).get(m)), "serial")
                           for m in ("linux", "macos")},
           "variants": [variants[n] | {"label": SPACK_LABELS[n]} for n in SPACK_LABELS if n in variants],
           "bools": {n: variants[n]["default"] for n in SPACK_HOST if n in variants},
           "conflicts": [c for c in conflicts if (c["spec"], c["when"]) not in SPACK_BUILT_IN]}
    return out


def spack_method(quick, text, package, missing):
    """The Quick start's Spack block, with the install line built from the variants. Setting up
    Spack is Spack's own guide, which the note links, as the Quick start does."""
    block = quick_block(quick, r"spack install mallard\b", "Spack", missing)
    setup = re.search(r"\[Spack set up\]\((https://spack\.readthedocs\.io/[^)\s]+)\)", quick)
    missing.need(setup, "the Quick start's link to Spack's getting started guide ([Spack set up](https://spack.readthedocs.io/...))")
    if not block or not setup:
        return None
    lines = block.split("\n")
    missing.need(all(line.startswith("spack ") for line in lines), "only spack commands in the Quick start's Spack block")
    spack = text.split("## Spack", 1)[-1]
    missing.need(re.search(r"^spack install mallard \+cuda cuda_arch=80 +# NVIDIA A100 \(90: H100\)$", spack, re.M),
                 "the Spack line for an A100 (+cuda cuda_arch=80, 90: H100)")
    missing.need(re.search(r"^spack install mallard \+rocm amdgpu_target=gfx90a +# AMD MI250X \(gfx942: MI300X\)$",
                           spack, re.M), "the Spack line for an MI250X (+rocm amdgpu_target=gfx90a, gfx942: MI300X)")
    missing.need(re.search(r"\| `cuda` \+ `cuda_arch`, `rocm` \+ `amdgpu_target`, `sycl` \|", spack),
                 "the GPU backends (cuda + cuda_arch, rocm + amdgpu_target, sycl) in the variant table")
    variants = spack_variants(package, text, missing)
    if variants is None:
        return None
    return {"before": [], "after": lines[1:], "anchor": "#spack", "installs": INSTALLS["spack"],
            "note": f'Needs Spack: <a href="{setup.group(1)}">getting started</a>.',
            "machine": ALL, **variants}


def source_method(quick, text, missing):
    block = quick_block(quick, r"git clone https://github.com/MatthewBonanni/mallard\.git", "a source build", missing)
    base = "cmake -S . -B build -DCMAKE_BUILD_TYPE=Release"
    if not block or not missing.need(re.search(rf"^{re.escape(base)} ", block, re.M),
                                     f"'{base}' in the Quick start's source build"):
        return None
    lines = block.split("\n")
    i = next(k for k, line in enumerate(lines) if line.startswith(base))
    src = section(text, "From source")
    for flag in ("-DKokkos_ENABLE_OPENMP=ON", "-DKokkos_ENABLE_THREADS=ON",
                 "-DKokkos_ENABLE_CUDA=ON -DKokkos_ARCH_AMPERE80=ON -DCMAKE_CXX_COMPILER=g++",
                 "-DKokkos_ENABLE_HIP=ON", "-DCMAKE_CXX_COMPILER=/opt/rocm/bin/amdclang++",
                 "With MPI and dKaMinPar, also pass `-DCMAKE_POSITION_INDEPENDENT_CODE=ON`"):
        missing.need(flag in src, f"{flag!r} in From source")
    for g in GPUS["amd"]:
        missing.need(g["kokkos"] in src, f"Kokkos_ARCH_{g['kokkos']} in From source")
    missing.need("oneAPI `icpx`" in text, "oneAPI icpx for Intel GPUs in Supported platforms")
    missing.need(re.search(r"`Kokkos_ENABLE_\*`, `Kokkos_ARCH_\*`", text), "the Kokkos_ENABLE_* and Kokkos_ARCH_* options")
    rows = table(src, "CMake option")
    if not missing.need(rows, "the CMake option table of From source"):
        return None
    options = []
    for name, default, desc in ((r[0].strip("`"), r[1].strip("`"), r[2]) for r in rows):
        if not missing.need(name in CMAKE, f"the picker knows the CMake option {name} (add it to install_picker.py)"):
            continue
        spec = CMAKE[name]
        if spec is None:
            continue
        o = {"name": name, "label": spec["label"], "description": plain(desc), "needs": spec.get("needs", []),
             "hw": spec.get("hw")}
        if default in ("ON", "OFF"):
            o["default"] = default == "ON"
        elif name == "Mallard_DIM" and missing.need(default == "2" and desc.startswith("Spatial dimension, `2` or `3`"),
                                                    "Mallard_DIM: default 2, `2` or `3`"):
            o["default"], o["values"] = "2", ["2", "3"]
        else:
            missing.append(f"a default of ON or OFF for {name}")
            continue
        options.append(o)
    for name in CMAKE:
        missing.need(any(r[0].strip("`") == name for r in rows), f"the CMake option {name} in the guide's table")
    return {"before": lines[:i], "base": base, "after": lines[i + 1:], "anchor": "#from-source", "installs": INSTALLS["source"],
            "options": options, "machine": ALL,
            "host": [["openmp", "-DKokkos_ENABLE_OPENMP=ON"], ["threads", "-DKokkos_ENABLE_THREADS=ON"],
                     ["serial", "-DKokkos_ENABLE_SERIAL=ON"]],
            "device": {"nvidia": "-DKokkos_ENABLE_CUDA=ON -DKokkos_ARCH_{arch}=ON -DCMAKE_CXX_COMPILER=g++",
                       "amd": "-DKokkos_ENABLE_HIP=ON -DKokkos_ARCH_{arch}=ON -DCMAKE_CXX_COMPILER=/opt/rocm/bin/amdclang++",
                       "intel": "-DKokkos_ENABLE_SYCL=ON -DKokkos_ARCH_{arch}=ON -DCMAKE_CXX_COMPILER=icpx"},
            "pic": "-DCMAKE_POSITION_INDEPENDENT_CODE=ON"}


def version_facts(listed, version, package, show, missing):
    """Each version of the site's selector, with the channels that have it: a release's own installation
    guide (or README, before the guide had its page) names what it shipped; Spack has the versions of
    package.py; main is built from source, with Spack (mallard@main) or by hand."""
    spack = set(re.findall(r'^\s*version\(\s*"([^"]+)"', package, re.M))
    missing.need(version in spack, f"version {version} in package.py")
    out = []
    for title in listed or [version]:
        if title == "main":
            out.append({"id": "main", "spack": "main" in spack, "source": True, "verify": True,
                        "pysource": show("HEAD", "tools/pyproject.toml") is not None})
            continue
        guide = show(f"v{title}", "docs/installation.md") or show(f"v{title}", "README.md") or ""
        if not missing.need(guide, f"the installation guide of v{title}"):
            continue
        out.append({
            "id": title, "spack": title in spack, "source": True,
            "pip": "install mallard-solver" in guide, "python": "install mallard-python" in guide,
            "gui": "mallard-solver[gui" in guide, "cuda": bool(re.search(r"mallard-solver\[(gui,)?cuda\]", guide)),
            "binary": ["mpich"] + (["openmpi"] if "mpi=openmpi" in guide else []) if "releases/download" in guide else [],
            "container": "ghcr.io/matthewbonanni/mallard" in guide, "apptainer": "apptainer pull" in guide,
            "verify": "install verify" in guide,
            # the Python package alone from Git: its pyproject.toml (pure Python, no compiler)
            "pysource": show(f"v{title}", "tools/pyproject.toml") is not None,
            "submodules": "toml11" in (show(f"v{title}", ".gitmodules") or "")})
    missing.need(any(v["id"] == version for v in out), f"the latest release {version} among the versions")
    return out


def picker(text, package, version, listed=None, show=lambda tag, path: None):
    """The picker, with its data, generated from the guide and the Spack package: Markdown for the top of
    the installation page."""
    missing = Missing()
    quick = section(text, "Quick start")
    missing.need(quick, "a '## Quick start' section")
    for hw, gpus in GPUS.items():
        for g in gpus:
            if g.get("doc"):
                missing.need((g["spack"] and g["spack"] in text) or g["kokkos"] in text, f"the {g['label']} in the guide")
    data = {"version": version, "rows": ROWS, "gpus": GPUS,
            "entries": enumerated(quick, text, version, missing),
            "spack": spack_method(quick, text, package, missing),
            "source": source_method(quick, text, missing),
            "versions": version_facts(listed, version, package, show, missing)}
    if missing:
        raise SystemExit("install picker: Mallard's docs/installation.md or Spack package no longer has\n  "
                         + "\n  ".join(missing))
    products = {p for e in data["entries"] for p in e["when"]["product"]} | {"solver"}
    data["noPython"] = ["binary", "source"]
    methods = {m for e in data["entries"] for m in e["when"].get("method", [])} | {"spack", "source"}
    keep = {"product": products, "method": methods}
    data["rows"] = [dict(r, options=[o for o in r["options"] if o[0] in keep.get(r["id"], [o[0]])]) for r in ROWS]
    blob = json.dumps(data, separators=(",", ":")).replace("</", "<\\/")
    order = [o[0] for o in data["rows"][-1]["options"]]
    first = min(data["entries"], key=lambda e: (e["when"]["product"][0] != data["rows"][0]["options"][0][0],
                                                order.index(e["when"].get("method", [order[0]])[0])))
    return f"""<div class="mallard-install" markdown>

<p class="mallard-install__fallback">The picker needs JavaScript. The <a href="#quick-start">Quick start</a>
below has the commands for each way to install.</p>

```sh
{first["cmd"]}
```

</div>

<script type="application/json" id="mallard-install-data">{blob}</script>

"""


def redirect():
    """install/: the picker's former page, sent to the installation page with its choices."""
    return """---
title: Install Mallard
search:
  exclude: true
hide:
  - navigation
  - toc
---

# Install Mallard

<script>location.replace("../docs/installation/" + location.search + location.hash);</script>

The install picker is at the top of the [installation guide](docs/installation.md).
"""
