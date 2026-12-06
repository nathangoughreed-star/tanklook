# R329 minimum-supported hardware targets (Nathan, 2026-12-06, verbatim; provisional)

Recorded by C35. Owner of the follow-up engineering: PX1 (`performance.md` budgets and objectives). Provisional until real-device testing establishes feasibility.

> For R329, adopt the following provisional minimum-supported hardware targets:
>
> - Windows: Intel i5-1135G7 with Iris Xe 80 EU and 8 GB RAM.
> - Mac: Apple M1 with 8 GB RAM.
> - Android phone: Galaxy A54 / Exynos 1380 class.
> - iPhone: iPhone 11 / A13 class.
> - Android tablet: Galaxy Tab A9+ / Snapdragon 695 class.
> - iPad: 9th-generation iPad / A13 class.
>
> These are engineering reference tiers, not hardware whitelists. Include weaker hardware such as Intel UHD 620 as a stretch compatibility target, but do not constrain full-quality rendering around it.
>
> Minimum-supported performance goals:
>
> - Simple and typical aquariums: sustained 30 FPS.
> - Complex stress aquariums: sustained 20 FPS.
> - Typical aquarium p95 frame interval <=50 ms; stress <=75 ms.
> - Responsive editing and camera movement.
> - Stable operation over 20-minute animation and editing sessions.
>
> Comfortable hardware should target 45–60 FPS in typical tanks and 30 FPS in complex tanks.
>
> Prioritize equivalent-fidelity CPU/GPU optimizations first. Develop adaptive resolution, screen-space geometry detail, shadow quality, texture budgets and animation sampling strategies as necessary.
>
> Differentiate phones, tablets and computers by viewport, pixel budget, thermal constraints and observed performance rather than hardware identity alone. Preserve biological simulation, design functionality and stocking accuracy across platforms.
>
> Benchmark desktop, Android Chrome and iOS Safari separately. Browser emulation and CPU throttling are useful screening tools but do not establish actual mobile GPU performance.
>
> Define reproducible reference tanks and measure actual presented-frame pacing, animation update cadence, interaction latency, memory, thermal degradation and graphics-context stability.
>
> Keep these targets provisional until real-device testing establishes feasibility. Continue independent engineering work without waiting for me to provide additional hardware decisions.

## What still needs Nathan (unchanged by this decision)
- Any adaptive-quality mechanism that visibly changes the image (resolution scaling, shadow or texture tiers, geometry detail) ships behind a flag, off by default, with a matched strip; turning it on is his decision (no silent visual compromises).
- Buying or renting test devices or a paid device cloud is a paid expense and needs his explicit yes.
