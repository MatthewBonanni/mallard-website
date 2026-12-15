---
template: home.html
title: Mallard
hide:
  - navigation
  - toc
hero_image: media/hero_riemann_1200.webp
hero_image_small: media/hero_riemann_720.webp
hero_width: 1200
hero_height: 1050
hero_alt: Density of the 2D Riemann problem on 4096 by 4096 cells, a detail where Kelvin-Helmholtz vortices roll up along the slip lines inside the jet
hero_caption: "Configuration 3 of the 2D Riemann problem on 4096² quadrilaterals (16.8 million cells): Kelvin–Helmholtz roll-ups along the slip lines of the jet, a detail of 1600 × 1400 cells."
---

## What's inside

<div class="grid cards mallard-features" markdown>

-   :material-vector-triangle:{ .lg .middle } __Meshes__

    ---

    - Triangles and quadrilaterals in 2D; tetrahedra, hexahedra, prisms, pyramids, and mixed meshes in 3D
    - Reads Gmsh, CGNS, Fluent, OpenFOAM, and HDF5 meshes, or generates boxes and annuli
    - Translational and rotational periodicity, axisymmetry
    - Curved high-order boundaries

    [Meshes](docs/guide/meshes.md) · [Curved boundaries](docs/guide/meshes.md#curved-boundaries) · [Axisymmetric flows](docs/guide/physics.md#axisymmetric-flows)

-   :material-chart-bell-curve:{ .lg .middle } __Numerics__

    ---

    - [TENO-E](https://doi.org/10.1007/s10915-025-02918-w) reconstruction, orders 3–6, every cell type
    - High order by default: on smooth flow, the same accuracy as second order for a fraction of the cost ([measured](docs/guide/numerics.md#why-high-order))
    - Rusanov, HLL, HLLC, Roe, and RHLL Riemann solvers, with a low-Mach correction
    - Explicit Runge–Kutta with a fixed CFL number or error-controlled steps

    [Numerics guide](docs/guide/numerics.md) · [Numerical studies](docs/numerics/overview.md) · [What's original in Mallard](docs/numerics/originality.md)

-   :material-water:{ .lg .middle } __Physics__

    ---

    - Compressible Euler and Navier–Stokes
    - Thermally perfect gas mixtures from [Cantera](https://cantera.org) mechanisms
    - [Finite-rate chemistry](docs/guide/thermochemistry.md#finite-rate-chemistry): stiff Rosenbrock or BDF integration in every cell, with Strang or SIMPLER splitting
    - [Tabulated chemistry](docs/guide/flamelet.md): flamelet/progress-variable (FPV) tables from [chemtab](https://github.com/MatthewBonanni/chemtab), with LES and thickened flames
    - Detailed transport, Soret diffusion, optically thin radiation
    - [Rotating reference frames](docs/guide/sources.md#rotating-frame): Coriolis and centrifugal forces, for rotor and swirler sectors without mesh motion
    - Source terms and sponges given as expressions over named regions
    - Regions can be arrays of copies, move with `t`, wrap across periodic boundaries, or follow the solution (`T > 1500`, isosurfaces)
    - Regions from watertight STL and OBJ solids, in their drawing units

    [Physics](docs/guide/physics.md) · [Thermochemistry](docs/guide/thermochemistry.md) · [Flamelets](docs/guide/flamelet.md) · [Sources](docs/guide/sources.md) · [Regions](docs/guide/geometry.md#regions) · [CAD regions](docs/guide/geometry.md#regions-from-cad-surfaces)

-   :material-weather-windy:{ .lg .middle } __Large-eddy simulation__

    ---

    - Sigma, WALE, Vreman, and Smagorinsky models, with a kinetic-energy-preserving hybrid flux
    - Thickened flames with dynamic efficiency, synthetic turbulent inflow
    - Wall models: Griffin–Fu–Moin (compressible) and equilibrium ODE

    [Large-eddy simulation](docs/guide/les.md) · [Wall models](docs/guide/les.md#wall-models-wall_model) · [Validation](validation.md#les)

-   :material-grain:{ .lg .middle } __Particles__

    ---

    - Tracers follow the high-order reconstructed velocity, at the scheme's order in space and the integrator's in time
    - Solid particles: Stokes, Schiller–Naumann, and Singh et al. (compressible, rarefied) drag; gravity, pressure-gradient, added-mass, and Saffman lift forces; Ranz–Marshall heat transfer
    - Stiff particles integrated exponentially, so they never limit the time step
    - Wall bounces with restitution, located within the step; deposition on sticking walls
    - Path quantities (time integrals, extrema, first-arrival times, turns about an axis) and particle probes over regions
    - [Two-way coupling](docs/guide/particles.md#two-way-coupling) that conserves momentum and energy to round-off, with sources spread over a physical width and dispersed-phase fields
    - [Injectors](docs/guide/particles.md#injectors) at points, boundary zones, and regions, with Rosin–Rammler, log-normal or tabulated sizes; the same particles on any rank count
    - [Evaporating droplets](docs/guide/particles.md#evaporating-droplets) in gas mixtures: d²-law or Abramzon–Sirignano, film properties from the mechanism, and boiling; vapor sources conserve mass, species, momentum, and energy
    - [Secondary breakup](docs/guide/particles.md#secondary-breakup) (TAB, KH-RT) and [flash boiling](docs/guide/particles.md#flash-boiling) of droplets, for sprays, hot fuel, and cryogens in low-pressure chambers
    - [Named liquids](docs/guide/particles.md#named-liquids) (water, alkanes, alcohols, ammonia, and more) with saturated-liquid properties tabulated from CoolProp
    - Runs on GPUs and MPI, bitwise identical on any rank count and across restarts

    [Particles](docs/guide/particles.md) · [Theory](docs/theory/particles.md)

-   :material-border-outside:{ .lg .middle } __Boundary conditions__

    ---

    - Walls, inlets, outlets, far field, and symmetry, combined with NSCBC, averaging, turbulence, or wall models
    - Any value can be a number or an expression of x, y, z, and t
    - Profiles in boundary coordinates (wall distance, position along the boundary, radius, angle), as expressions or from tables and point clouds

    [Boundary conditions](docs/guide/boundary_conditions.md) · [Sponges](docs/guide/sources.md#sponge-layers)

-   :material-chip:{ .lg .middle } __Performance__

    ---

    - CPUs (OpenMP, threads) and NVIDIA and AMD GPUs, in single or double precision
    - MPI with GPU-aware or NCCL halo exchange overlapped with computation; multi-jagged, Hilbert-curve, or graph partitioning
    - [Weak scaling](docs/guide/performance.md#scaling-3d-taylor-green) on A100s (3D TENO-E): 99.4–100% on one node, 97.9% on 7 + 7 GPUs across two nodes
    - [Structured fast path](docs/guide/performance.md#structured-fast-path): Mallard finds the structured blocks of any mesh and reads their stencils by index, sharing TENO tables by stencil shape (1.05 kB instead of 32.0 kB per TENO5 hexahedron); walls and irregular cells stay unstructured
    - The whole time step runs as one CUDA graph
    - Bitwise identical results on any rank count and across restarts

    [Running in parallel](docs/guide/parallel.md) · [Performance](docs/guide/performance.md) · [Structured fast path](docs/guide/performance.md#structured-fast-path) · [Dashboard](docs/dashboard.md)

-   :material-file-chart:{ .lg .middle } __Input and output__

    ---

    - TOML input with units (`p = "1 atm"`); errors name the key, the line, and the fix
    - Initial states from expressions, layered regions, tables, or divergence-free synthetic turbulence with a prescribed spectrum
    - Command-line tools:
        - `mallard check`: pre-run checks, mesh-quality and stencil fields for ParaView; `--view` draws the domain, boundaries, and regions
        - `mallard ctl`: steer a running job
        - `mallard diff`: compare two solutions
        - `mallard info`: inspect any output file
        - `mallard input resolve`: every key with the value the run will use, without reading the mesh
        - `mallard new`: case templates
        - `mallard pack`: one archive that reproduces a run, with a SHA-256 manifest and `--verify`
        - `mallard post average`: means, RMS, Reynolds and Favre covariances, plane averages, PDFs, and conditional statistics
        - `mallard post convergence`: observed order, Richardson extrapolation, and grid convergence index across resolutions
        - `mallard post derive`: derived fields
        - `mallard post extract`: probes and region integrals from existing output
        - `mallard post flame`: premixed flame position, thermal thickness, and consumption and displacement speeds
        - `mallard table check`: check a tabulated-chemistry table with the reader a run uses
        - Tab completion for bash, zsh, and fish
    - [Triggers](docs/guide/running.md#triggers) on time, probes, forces, and integrals or reductions over regions (`max(T, "domain") > 2500`) stop the run, write output, start or stop statistics, log, or change a setting; steps land exactly on the tested times
    - A self-contained `report.html` for every run: outcome, configuration, health, monitor plots, cost, and output
    - On divergence, a report of where and when it happened, the likely causes ranked with evidence, and what to try
    - VTKHDF output for ParaView
    - Derived fields, in the run or afterward: Mach number, stagnation state, entropy, Q-criterion, λ<sub>2</sub>, enstrophy, helicity, numerical schlieren, and pressure coefficient; for flames, mixture fraction, progress variable, flame index, and scalar dissipation
    - [High-order view](docs/guide/output.md#high-order-view): snapshots, boundary zones, cut planes, and region surfaces written as VTK Lagrange cells of the reconstruction polynomials, so ParaView draws the solution inside each cell
    - Probes on points, curves, surfaces, boundaries, and regions
    - Statistics, spectra, phase averages, PDFs, and statistics conditioned on mixture fraction or progress variable
    - Initial-transient detection (MSER-5) and batch-means confidence intervals start statistics automatically and stop the run at convergence
    - C++ API: step a case from your own program with the same results as `mallard -i`; CMake package (`find_package(Mallard)`)
    - Python package: output files as NumPy arrays and post-processing commands as functions
    - [Desktop app](https://github.com/MatthewBonanni/mallard-gui) for macOS, Linux, and Windows: case setup, runs on your machine or a cluster, and results, through the `mallard` command line ([download](https://github.com/MatthewBonanni/mallard-gui/releases))

    [Input files](docs/guide/input_files.md) · [Command line](docs/guide/cli.md) · [Run report](docs/guide/output.md#run-report-reporthtml) · [Divergence report](docs/guide/running.md#the-divergence-report) · [Derived fields](docs/guide/output.md#derived-fields) · [Probes](docs/guide/probes.md) · [Grid convergence](docs/guide/convergence.md) · [C++ API](docs/guide/cpp_api.md) · [Python](docs/guide/python.md) · [Input reference](docs/input.md)

-   :material-check-decagram:{ .lg .middle } __Verification and validation__

    ---

    - 40 examples compared with exact solutions, other codes, DNS, and experiments
    - More than 1,600 tests and a verification manual of measured convergence orders
    - CPU and GPU CI before every merge; a performance dashboard
    - Every method cited

    [Verification and validation](validation.md) · [Verification manual](docs/verification.md) · [Feature matrix](docs/guide/features.md) · [Examples](docs/examples.md) · [Dashboard](docs/dashboard.md) · [Bibliography](docs/references.md)

</div>

!!! note "What's original here"
    Mallard runs TENO-E, a published unstructured TENO scheme, on every 3D cell type at orders 3 to 6. Two stencil rules make this stable, and we have not found either published: each cell's central stencil grows until its reconstruction's Lebesgue constant is bounded, and on thin cells candidate stencils are ranked in the metric of the local mesh spacing. All other numerics are published methods, cited where they are used. [What's original in Mallard](docs/numerics/originality.md)

## Verified and validated

Each number below is a Mallard result compared with an exact solution, theory, another code, or DNS. The [verification and validation page](validation.md) has the setups, figures, error tables, and comparisons with experiments.

<div class="mallard-stats" markdown>

-   __Orders 3, 4, 5, 6__

    measured convergence of TENO-E at design orders 3–6, on triangles and quadrilaterals ([isentropic vortex](validation.md#design-order-convergence))

-   __42.82° and 1.4984__

    shock angle and pressure ratio of a Mach 1.76 oblique shock; theory gives 42.82° and 1.4984 ([wedge](validation.md#oblique-shock))

-   __St 0.165, C<sub>D</sub> 1.37, C<sub>L</sub>′ 0.33__

    cylinder wake at Re = 100; reference computations give 0.164–0.165, 1.33–1.35, and 0.33–0.34 ([cylinder](validation.md#cylinder-at-re-100))

-   __0.7% RMS__

    difference in wall density (range 37 to 118) from the grid-converged reference of Zhou et al. ([viscous shock tube](validation.md#viscous-shock-tube))

-   __St 0.133, C<sub>D</sub> 0.669__

    hairpin-vortex shedding of a sphere at Re = 300; Johnson & Patel give 0.137 and 0.656 ([sphere](validation.md#sphere-re300))

-   __0.01%__

    error in the front speed of a planar 2H<sub>2</sub>-O<sub>2</sub>-7Ar detonation with finite-rate chemistry, against the Chapman–Jouguet speed ([CJ detonation](validation.md#detonation))

</div>

On every change, the test suite checks the Riemann solvers against an exact solver, design order on triangles and quadrilaterals, conservation, symmetry, free-stream preservation, shock tubes, an oblique shock, and exact viscous solutions.

## Quick start

```bash
uv tool install mallard-solver
mallard new sod && cd sod && mallard -i input.toml
```

This installs Mallard on Linux or macOS, with no compiler, and runs the Sod shock tube in about a second. `uv tool install "mallard-solver[gui]"` adds the Python API and the desktop GUI.

On a cluster, `spack install mallard` builds it for your compilers, MPI, and GPUs. The [installation guide](docs/installation.md) opens with a picker that gives the commands for your machine, whichever way you install (portable Linux binaries, from source, or a container), and covers GPU and MPI builds, every option, and the [supported platforms](docs/installation.md#supported-platforms).

`mallard list templates` lists ready-to-run cases; `mallard new cylinder` creates one with its mesh, run, and plot scripts. `mallard check input.toml` checks a case before a long run, and `mallard ctl <run-dir> status|stop` steers it while it runs. [First simulation](docs/tutorials/first_simulation.md) walks through the input, the output, and the comparison with the exact solution; the [tutorials](docs/tutorials/index.md) continue from there.

## Mission

Mallard's mission is to be a free and open source CFD solver that offers:

- state-of-the-art high-order numerics
- comprehensive state-of-the-art physical modeling
- state-of-the-art performance and near-perfect scaling on any hardware accelerator
- the flexibility of an unstructured solver with the performance of a structured one

while also being:

- the easiest open-source CFD code to install and use
- usable for both academic research and production workloads
- the most rigorously validated open-source CFD code in existence
- the most thoroughly documented open-source CFD code in existence

It may never achieve all of these goals, but with rapid iteration and comprehensive CI testing it may approach them asymptotically.

## Citing Mallard

Mallard is archived on Zenodo at [doi:10.5281/zenodo.23112953](https://doi.org/10.5281/zenodo.23112953), which covers all versions; each release also has its own DOI. Cite the software using [`CITATION.cff`](https://github.com/MatthewBonanni/mallard/blob/main/CITATION.cff) (GitHub's "Cite this repository" button), and cite the papers behind the methods you use; the [Bibliography](docs/references.md) lists them and where Mallard uses them.

