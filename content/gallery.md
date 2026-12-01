---
title: Gallery
description: Animations of Mallard simulations - a 16.8-million-cell 2D Riemann problem, double Mach reflection, 3D turbulence and wakes, particles in a vortex street and over a backward-facing step, detonations, flames and the viscous shock tube.
hide:
  - navigation
  - toc
---

# Gallery

Every case here is one of Mallard's [examples](docs/examples.md). Quantitative comparisons with exact solutions and reference data are on the [verification and validation](validation.md) page.

<div class="mallard-gallery" markdown>

<figure class="mallard-gallery__feature" id="riemann-4k" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/riemann4k_poster.jpg" aria-label="Density and numerical schlieren of the 2D Riemann problem on 4096 by 4096 quadrilaterals, t = 0 to 0.8"><source src="../media/riemann4k.mp4" type="video/mp4"></video>
<figcaption markdown>**2D Riemann problem, configuration 3, at 4096 × 4096** (Lax & Liu 1998). Four shocks interact, and the slip lines between the quadrants roll up into cascades of Kelvin–Helmholtz vortices that fill the mushroom-shaped jet. [Example: `riemann_2d_quads`](docs/examples.md#riemann-2d-quads)</figcaption>
</figure>

<figure class="mallard-gallery__duo" markdown>
<div class="mallard-gallery__duo-media">
<a href="../media/riemann4k_detail.jpg"><img src="../media/riemann4k_detail.jpg" width="1600" height="1400" loading="lazy" alt="Detail of the density at t = 0.8: Kelvin-Helmholtz roll-ups along the slip lines inside the jet"></a>
<a href="../media/riemann4k_detail_slip.jpg"><img src="../media/riemann4k_detail_slip.jpg" width="1600" height="1400" loading="lazy" alt="Detail of the density at t = 0.8: vortices along the slip line that runs to the upper right"></a>
</div>
<figcaption markdown>**Details at full resolution**, t = 0.8: the roll-ups inside the jet (left) and along the slip line that runs to the upper right (right), each 1600 × 1400 cells of the 4096² mesh.</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="2100" height="1540" poster="../media/double_mach_poster.jpg" aria-label="Density in the double Mach reflection, t = 0 to 0.2"><source src="../media/double_mach.mp4" type="video/mp4"></video>
<figcaption markdown>**Double Mach reflection.** A Mach 10 shock reflecting off a 30° wedge (Woodward & Colella 1984), t = 0 to 0.2, on 1.84 million triangles. [Example: `double_mach`](docs/examples.md#double-mach)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/tgv_poster.jpg" aria-label="Q-criterion isosurfaces of the Taylor-Green vortex at 256 cubed, beside the dissipation rate against the spectral DNS and the 128 cubed run"><source src="../media/tgv.mp4" type="video/mp4"></video>
<figcaption markdown>**Taylor–Green vortex at Re = 1600 on the full periodic box**, 256³ (16.8 million hexahedra), fifth-order TENO-E: Q-criterion isosurfaces colored by vorticity magnitude, and the dissipation rate tracing the 512³ spectral DNS (peak within 0.3%) beside the 128³ run. [Example: `taylor_green_3d`](docs/examples.md#taylor-green-3d) · [validation](validation.md#taylor-green-vortex) · [scaling on A100s](docs/guide/parallel.md#scaling-3d-taylor-green)</figcaption>
</figure>

<figure id="taylor-green-mixed" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/tgv_mixed_poster.jpg" aria-label="Q-criterion isosurface of the Taylor-Green vortex on a box of hexahedra, pyramids and prisms, beside the dissipation rate against the spectral DNS and the same scheme on hexahedra"><source src="../media/tgv_mixed.mp4" type="video/mp4"></video>
<figcaption markdown>**Taylor–Green vortex on hexahedra, pyramids and prisms.** One cell type per third of the periodic box (1.59 million cells), fourth-order TENO-E: the Q = 1 isosurface drawn from each cell's reconstruction polynomial, and the dissipation rate, peaking at 0.01249 at t = 8.38 against 0.01181 at t = 8.46 for the same scheme on 117³ hexahedra and 0.01286 at t = 8.97 for the 512³ spectral DNS. 38 minutes on one A100. [Example: `taylor_green_3d`](docs/examples.md#taylor-green-3d)</figcaption>
</figure>

<figure id="ellipsoid" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/ellipsoid_poster.jpg" aria-label="Entropy error on the meridian plane of Mach 0.3 flow past a 2:1 spheroid, flat wall faces above and curved faces below, with the wall pressure against potential flow and the drag histories"><source src="../media/ellipsoid.mp4" type="video/mp4"></video>
<figcaption markdown>**Flat or curved wall faces, in 3D.** Inviscid Mach 0.3 flow past a 2:1 spheroid on the same 627,507 tetrahedra, fifth-order TENO-E. The exact flow has no drag and no entropy. With flat facets the flow separates at their corners and turns unsteady, shedding entropy and scattering the wall pressure; with the faces curved onto the spheroid (`[[mesh.curved]]`) it stays steady, with the wall pressure of potential flow, Cd = 2·10⁻⁴ and an entropy error of 4·10⁻⁶. [Example: `ellipsoid`](docs/examples.md#ellipsoid)</figcaption>
</figure>

<figure id="curved-boundaries" markdown>
![A coarse torus: flat triangles on the left, the same triangles curved by Mallard's cubic face map on the right](validation/curved_faces_torus.png){ loading=lazy width=2000 height=760 .mallard-gallery__plot }
<figcaption markdown>**Curved boundaries in 3D.** A coarse torus of cubic triangles: flat faces through their corners (left) and the faces Mallard maps from the high-order elements (right), which follow the surface. [Validation details](validation.md#curved-boundaries).</figcaption>
</figure>

<figure class="mallard-gallery__pair" id="curved-boundaries-2d" markdown>
![The mallard outline meshed coarse: straight wall faces cutting off the bill, head, wing tips and tail, against curved faces following the outline](validation/curved_faces_mallard.png){ loading=lazy width=1800 height=2040 .mallard-gallery__plot }
<figcaption markdown>**Curved boundaries in 2D.** The `mallard` example's outline meshed coarse with cubic Gmsh elements; only the wall cells are drawn. Top: chords through the corners, which cut off the shaded slivers at the bill, head, wing tips and tail. Bottom: Mallard's curved faces, which follow the outline. [Validation details](validation.md#curved-boundaries).</figcaption>
</figure>

<figure id="isotropic-turbulence" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/isotropic_turbulence_poster.jpg" aria-label="Q-criterion isosurfaces of decaying compressible isotropic turbulence colored by dilatation, a dilatation slice, and enstrophy and dilatation variance against Johnsen et al."><source src="../media/isotropic_turbulence.mp4" type="video/mp4"></video>
<figcaption markdown>**Decaying compressible isotropic turbulence, in 3D.** The case of Johnsen et al. (2010), turbulent Mach number 0.6 and Re<sub>λ</sub> = 100, with eddy shocklets. [Example: `isotropic_turbulence`](docs/examples.md#isotropic-turbulence) · [validation](validation.md#isotropic-turbulence)</figcaption>
</figure>

<figure id="volvo-bluff-body" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/volvo_midspan_poster.jpg" aria-label="Axial velocity and vorticity on the mid-span plane of the Volvo bluff-body channel, cold-flow LES, t = 0 to 200 ms"><source src="../media/volvo_midspan.mp4" type="video/mp4"></video>
<figcaption markdown>**Volvo bluff-body combustor, cold-flow LES, in 3D.** Air at 16.6 m/s past a 40 mm triangle (Re<sub>D</sub> = 45,000) with digital-filter inflow turbulence, the Sigma model and the hybrid KEEP/HLLC flux on 2.7 million hexahedra, every cell drawn flat on the mid-span plane. 417,000 steps (200 ms) in 5.2 hours on one A100. [Example: `volvo_bluff_body`](docs/examples.md#volvo-bluff-body)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/volvo_q_poster.jpg" aria-label="Q-criterion isosurface behind the Volvo bluff body seen along the span and at an angle, t = 10 to 200 ms"><source src="../media/volvo_q.mp4" type="video/mp4"></video>
<figcaption markdown>The same run in 3D: the Q-criterion isosurface (Q = 1.7·10⁶ s⁻²) from just upstream of the body to 10 D downstream, every 10 ms, its triangles drawn as written. Seen along the span (top), the alternating vortices of the wake.</figcaption>
</figure>

<figure markdown>
![Mean and RMS axial velocity of the Volvo cold-flow LES at five stations and on the centerline against the LDA measurements](media/volvo_cold_profiles.png){ loading=lazy width=2000 height=1014 .mallard-gallery__plot }
<figcaption markdown>Statistics over 80-200 ms (14 shedding periods) against the LDA data of Sjunnesson et al.: recirculation length 1.27 D (measured 1.35 D), centerline minimum −0.66 U<sub>b</sub> at x/D = 0.61 (−0.64 at 0.75), and a mean deviation of 0.11 U<sub>b</sub> in the mean and 0.05 U<sub>b</sub> in the RMS axial velocity.</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/sphere_poster.jpg" aria-label="Mach 3 flow over a sphere: Mach number on the horizontal meridian, numerical schlieren on the vertical one and the revolved bow shock, with the standoff distance against Billig's correlation and the stagnation-line pressure"><source src="../media/sphere.mp4" type="video/mp4"></video>
<figcaption markdown>**Mach 3 flow over a sphere, in 3D.** Mach number on the horizontal meridian, numerical schlieren on the vertical one, and the revolved bow shock. [Example: `sphere_mach3`](docs/examples.md#sphere-mach3) · [validation](validation.md#mach-3-sphere)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/sphere_re300_poster.jpg" aria-label="Q-criterion isosurfaces of the hairpin vortices shed by a sphere at Re = 300, colored by streamwise velocity, with drag and lift histories"><source src="../media/sphere_re300.mp4" type="video/mp4"></video>
<figcaption markdown>**Sphere at Re = 300, in 3D.** Periodic shedding of hairpin vortices from a wake with one plane of symmetry: smoothed Q-criterion isosurfaces (Q = 0.02 (U/D)²) colored by streamwise velocity, and the drag and lift coefficients. [Example: `sphere_re300`](docs/examples.md#sphere-re300) · [validation](validation.md#sphere-re300)</figcaption>
</figure>

<figure id="particle-wake" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/particle_wake_poster.jpg" aria-label="Solid particles of Stokes numbers 0, 0.25, 1 and 4 seeded upstream of a cylinder and swept through its Karman vortex street, over the vorticity of the gas"><source src="../media/particle_wake.mp4" type="video/mp4"></video>
<figcaption markdown>**Solid particles in a Kármán vortex street.** A cylinder at Re = 100 and Mach 0.2, fifth-order TENO on 245,760 quadrilaterals, and 134,000 particles for each Stokes number St = τU/D seeded upstream once the shedding is developed. Tracers wrap into the vortices; at St = 1 the particles are flung out of the vortex cores and the recirculation and gather on the braids between them (20 to 54 particles in the cores, against about 1,100 tracers); at St = 4 they are only bent by the street, rebound off the front of the cylinder and leave a shadow behind it. [Example: `particle_wake`](docs/examples.md#particle-wake) · [guide](docs/guide/particles.md)</figcaption>
</figure>

<figure id="particle-step" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/particle_step_poster.jpg" aria-label="Tracers and solid particles of Stokes numbers 1 and 4 seeded in the inlet channel of a backward-facing step and carried through its separated shear layer, over the vorticity of the gas"><source src="../media/particle_step.mp4" type="video/mp4"></video>
<figcaption markdown>**Solid particles over a backward-facing step** (after Fessler & Eaton 1997, 1999). Laminar channel flow at Re<sub>H</sub> = 3000 and Mach 0.3 separates at a step of expansion ratio 5:3 into a shear layer that rolls up into vortices; 45,600 particles per Stokes number St = τU<sub>0</sub>/5H, one-way coupled, are seeded in the inlet channel. Tracers roll up with the vortices and fill the recirculation zone; at St = 1 the particles are flung out of the vortex cores and enter the zone only in tongues between them (0.28 as many under the shear layer as tracers); at St = 4 they cross the shear layer and never reach the floor upstream of 8 H: the trends Fessler & Eaton measured. Fifth-order TENO on 29,280 quadrilaterals. [Example: `particle_step`](docs/examples.md#particle-step) · [guide](docs/guide/particles.md)</figcaption>
</figure>

<figure id="pulsed-jet" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/pulsed_jet_poster.jpg" aria-label="Azimuthal vorticity of a pulsed round jet launching a train of vortex rings, with the rings' core positions and the inlet velocity against its target"><source src="../media/pulsed_jet.mp4" type="video/mp4"></video>
<figcaption markdown>**Pulsed jet launching vortex rings** (axisymmetric, Re<sub>D</sub> = 2000). A nozzle in an adiabatic wall, a `mass_flow_inlet` whose mass flux is an expression of time, ejects a slug of L / D = 3 per period, below the formation number, and each slug rolls up into a vortex ring. The first ring travels at 0.40 U<sub>0</sub>, the rings in its wake at 0.45–0.46 U<sub>0</sub>, with 1.02–1.12 times the circulation of the slug model; 442,368 quadrilaterals (D / 96). [Example: `pulsed_jet`](docs/examples.md#pulsed-jet)</figcaption>
</figure>

<figure id="shock-bubble" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/shock_bubble_3d_poster.jpg" aria-label="Helium surface and vortex ring of a shock-accelerated helium bubble, numerical schlieren on the symmetry plane and interface positions against Haas and Sturtevant"><source src="../media/shock_bubble_3d.mp4" type="video/mp4"></video>
<figcaption markdown>**Shock–helium bubble interaction, in 3D** (Haas & Sturtevant 1987). A Mach 1.25 shock in air hits a helium bubble, which rolls up into a vortex ring: the helium surface, the vortex sheet and ring colored by helium fraction, and numerical schlieren on the symmetry plane. [Example: `shock_bubble_3d`](docs/examples.md#shock-bubble-3d) · [validation](validation.md#shock-bubble)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/sedov_poster.jpg" aria-label="Density of the Sedov-Taylor blast wave on three symmetry planes, with the shock radius and density profile against the exact similarity solution"><source src="../media/sedov.mp4" type="video/mp4"></video>
<figcaption markdown>**Sedov–Taylor blast wave, in 3D.** A point explosion: density on the three symmetry planes of the computed octant, the shock radius against the exact similarity solution, and the radial density profile. [Example: `sedov_3d`](docs/examples.md#sedov-3d) · [validation](validation.md#sedov-taylor)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/detonation_2d_poster.jpg" aria-label="Pressure and numerical soot foil of a cellular detonation in hydrogen-oxygen-argon"><source src="../media/detonation_2d.mp4" type="video/mp4"></video>
<figcaption markdown>**Cellular detonation.** A detonation in 2H<sub>2</sub>–O<sub>2</sub>–7Ar at 6.67 kPa, started from its ZND structure with six seeded pockets of fresh gas, in a 6 cm channel: pressure, and the numerical soot foil (the peak pressure of each cell), on which triple points trace the detonation cells. [Example: `detonation_2d`](docs/examples.md#detonation-2d) · [validation](validation.md#cellular-detonation)</figcaption>
</figure>

<figure id="detonation-3d" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/detonation_3d_poster.jpg" aria-label="Leading shock of a cellular detonation in a square duct colored by the pressure behind it, and the numerical soot foils of the four walls"><source src="../media/detonation_3d.mp4" type="video/mp4"></video>
<figcaption markdown>**Cellular detonation in 3D.** The 2H<sub>2</sub>–O<sub>2</sub>–7Ar detonation of the 2D case in a 3 cm square duct: the leading shock colored by the pressure behind it, and the numerical soot foils of the four walls. [Example: `detonation_3d`](docs/examples.md#detonation-3d) · [validation](validation.md#cellular-detonation-3d)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/flame_2d_poster.jpg" aria-label="Temperature of a lean hydrogen-air flame with mixture-averaged and unity Lewis number transport, and the consumption speed"><source src="../media/flame_2d.mp4" type="video/mp4"></video>
<figcaption markdown>**Differential diffusion in a lean H<sub>2</sub>/air flame.** φ = 0.4, 700 K, 1 atm, from the same initial wrinkle with mixture-averaged transport (left) and unity Lewis numbers (right): with mixture-averaged transport the burnt gas behind the bulges is superadiabatic (up to 1.017 T<sub>ad</sub>) and the flame burns faster; with unity Lewis numbers it stays within 0.4% of T<sub>ad</sub>. [Example: `flame_2d`](docs/examples.md#flame-2d) · [validation](validation.md#lean-flame)</figcaption>
</figure>

<figure class="mallard-gallery__pair" id="counterflow-flame" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1000" height="520" poster="../media/counterflow_poster.jpg" aria-label="Temperature and streamlines of a counterflow diffusion flame blown out at high strain, with the peak temperature over time"><source src="../media/counterflow.mp4" type="video/mp4"></video>
<figcaption markdown>**Counterflow diffusion flame and extinction, in 3D.** H<sub>2</sub>/N<sub>2</sub> (1:3) against air at 300 K and 1 atm, from opposed round jets 10 mm apart with N<sub>2</sub> coflows, on a quarter domain of 46,464 hexahedra (15 cells per flame width), against Cantera's `CounterflowDiffusionFlame`. [Example: `counterflow_diffusion`](docs/examples.md#counterflow-diffusion)</figcaption>
</figure>

<figure markdown>
![Peak temperature of the counterflow diffusion flame against local strain rate and against spread rate, Mallard runs on the Cantera curve within 2%](media/counterflow_strain.png){ loading=lazy width=2053 height=683 .mallard-gallery__plot }
<figcaption markdown>Peak temperature against strain: within 2% of Cantera from 344 to 1640 1/s at matched local strain rate (+0.35% to +1.92%, up to 91% of Cantera's extinction strain of 1811 1/s), and within 1.1% at matched spread rate. Mallard's points are the runs of [#171](https://github.com/MatthewBonanni/mallard/pull/171); the Cantera curve is the grid-converged reference of [#1228](https://github.com/MatthewBonanni/mallard/pull/1228), converged at every strain rate.</figcaption>
</figure>

<figure id="counterflow-flamelet" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/counterflow_flamelet_poster.jpg" aria-label="Temperature of the counterflow flame with an FPV flamelet table as its jets accelerate until it goes out, with the stagnation-line peak temperature against the table's S-curve"><source src="../media/counterflow_flamelet.mp4" type="video/mp4"></video>
<figcaption markdown>**Counterflow flame with flamelet tables, strained to extinction.** The same flame with an FPV table from chemtab (`gas = "flamelet"`), its jets accelerated from 2 m/s: the stagnation-line peak temperature follows the table's burning branch (1214.7 K at χ<sub>st</sub> = 451 1/s, the table 1212.2 K) and the flame goes out at χ<sub>st</sub> = 556 1/s, 7.5% past the steady extinction point, falling to the extinguished branch. 88,305 hexahedra, 61 minutes on one A100. [Example: `counterflow_diffusion`](docs/examples.md#counterflow-diffusion)</figcaption>
</figure>

<figure id="flame-turbulence-dns" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="720" poster="../media/flame_dns_midplane_poster.jpg" aria-label="Temperature, heat release rate and vorticity on the midplane of a premixed hydrogen-air flame propagating into decaying turbulence, t = 0 to 0.4 ms"><source src="../media/flame_dns_midplane.mp4" type="video/mp4"></video>
<figcaption markdown>**Premixed H<sub>2</sub>/air flame in decaying turbulence, DNS, in 3D.** Stoichiometric, 300 K, 1 atm, finite-rate chemistry with mixture-averaged transport, u′ = 2.1 S<sub>L</sub> and Ka = 2 on 224 × 128 × 128 hexahedra (10 cells per flame thickness), every cell drawn flat on the midplane. The turbulent flame speed is 1.141 S<sub>L</sub> over 0.2–0.4 ms and 1.235 S<sub>L</sub> over 0.3–0.4 ms, against 1.132 and 1.233 for the same DNS in the LES validation. 67,252 steps in about 7 hours on one A100. [Example: `flame_turbulence`](docs/examples.md#flame-turbulence)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/flame_dns_surface_poster.jpg" aria-label="The 1300 K temperature surface of the turbulent premixed flame colored by heat release rate, wrinkling over 0.4 ms"><source src="../media/flame_dns_surface.mp4" type="video/mp4"></video>
<figcaption markdown>The flame surface (T = 1300 K) colored by heat release rate, every 20 µs, wrinkled by the turbulence as it burns into it; its triangles are drawn as written.</figcaption>
</figure>

<figure id="triple-flame" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/triple_flame_poster.jpg" aria-label="Heat release and streamlines of triple flames in hydrogen/air mixing layers of two thicknesses, and their propagation speed over time"><source src="../media/triple_flame.mp4" type="video/mp4"></video>
<figcaption markdown>**Triple flames** (Ruetsch, Vervisch & Liñán 1995). H<sub>2</sub>:N<sub>2</sub> = 1:1 against air at 300 K and 1 atm, in inlet mixing layers 4 and 12 thermal thicknesses thick, with detailed chemistry and mixture-averaged transport; the inflow is raised to the flame's speed to hold it in place. [Example: `triple_flame`](docs/examples.md#triple-flame)</figcaption>
</figure>

<figure id="flame-vortex" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/flame_vortex_poster.jpg" aria-label="Temperature of eleven premixed flame-vortex interactions, their place on the spectral diagram and their heat release over time"><source src="../media/flame_vortex.mp4" type="video/mp4"></video>
<figcaption markdown>**Premixed flame–vortex interactions** on the spectral diagram of Poinsot, Veynante & Candel (1991). [Example: `flame_vortex`](docs/examples.md#flame-vortex)</figcaption>
</figure>

<figure id="flame-vortex-quenching" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/flame_vortex_quenching_poster.jpg" aria-label="A vortex pair against a radiating lean methane flame at phi 0.42 and 0.44 and an adiabatic one: the pocket quenches only in the strongest losses"><source src="../media/flame_vortex_quenching.mp4" type="video/mp4"></video>
<figcaption markdown>**Flame–vortex quenching by radiative heat loss.** A vortex pair (r = 4 δ<sub>L</sub>, u′ = 30 S<sub>L</sub>) cuts a pocket of fresh gas out of a lean CH<sub>4</sub>/air flame near its radiative limit (φ = 0.42), and the pocket goes out in burnt gas that radiation has cooled. [Example: `flame_vortex_quenching`](docs/examples.md#flame-vortex-quenching) · [validation](validation.md#flame-vortex-quenching)</figcaption>
</figure>

<figure id="droplet-turbulence" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="700" poster="../media/droplet_turbulence_poster.jpg" aria-label="Temperature, water vapor, vorticity and droplet number density on the midplane of a box of decaying turbulence with evaporating water droplets"><source src="../media/droplet_turbulence.mp4" type="video/mp4"></video>
<figcaption markdown>**Evaporating water droplets in turbulence, in 3D.** 216,000 droplets of 15 µm (water by name: CoolProp's saturated properties), two-way coupled, in decaying isotropic turbulence of air at 800 K on 80³ hexahedra: they gather between the vortices as they evaporate, and the gas cools and fills with vapor. 3.3 hours on one A100. [Example: `droplet_turbulence`](docs/examples.md#droplet-turbulence)</figcaption>
</figure>

<figure markdown>
![Mean droplet diameter squared, fraction of droplets left and mean gas temperature against an isolated droplet, the well-mixed box and the exact end state](media/droplet_turbulence_plot.png){ loading=lazy width=2000 height=838 .mallard-gallery__plot }
<figcaption markdown>Against references computed independently with Cantera and CoolProp: the mean gas temperature stays within 7.4 K of the well-mixed closed box and ends 1.7 K above the exact end state of adiabatic evaporation (451.1 K); the last droplets, in the vapor-rich clusters, evaporate more slowly than in the well-mixed box.</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="2100" height="1912" poster="../media/viscous_shock_tube_poster.jpg" aria-label="Density in the viscous shock tube, t = 0 to 1"><source src="../media/viscous_shock_tube.mp4" type="video/mp4"></video>
<figcaption markdown>**Viscous shock tube** (Daru & Tenaud 2009), Re = 200. [Example: `viscous_shock_tube`](docs/examples.md#viscous-shock-tube) · [validation](validation.md#viscous-shock-tube)</figcaption>
</figure>

<figure markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="2100" height="1306" poster="../media/mallard_poster.jpg" aria-label="Mach number of Mach 8 flow over a flying mallard, t = 0 to 0.75"><source src="../media/mallard.mp4" type="video/mp4"></video>
<figcaption markdown>**Mach 8 flow over a mallard.** Inviscid flow over the silhouette of a flying mallard (body length about 1.1), started impulsively: bow shocks form off the bill, head and wing, merge, and the wake rolls up behind the tail. [Example: `mallard`](docs/examples.md#mallard)</figcaption>
</figure>

<figure id="mallard-logo" markdown>
<video data-autoplay controls loop muted playsinline preload="none" width="1920" height="1080" poster="../media/mallard_logo_poster.jpg" aria-label="Density and numerical schlieren of a Mach 1.5 shock running through the Mallard logo painted in gas and around the logo's duck, t = 0 to 5"><source src="../media/mallard_logo.mp4" type="video/mp4"></video>
<figcaption markdown>**The Mallard logo as an initial condition.** The logo image, read as a table by `[[initialize.data]]`, paints the gas: the frame and the wordmark three times denser than the air, the flame trail a quarter as dense; the logo's duck is a curved wall. A Mach 1.5 shock wraps around the duck and runs through the letters, whose edges roll up (Richtmyer–Meshkov) as they drift downstream. Euler, TENO5 on 1.26 million cubic triangles, t = 0 to 5. [Example: `mallard_logo`](docs/examples.md#mallard-logo)</figcaption>
</figure>

</div>
