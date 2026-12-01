---
layout: layouts/page.njk
title: Custom NWP Models
description: High-resolution 1–3 km WRF downscaling, 3DVAR/4DVAR data assimilation, and coupled ocean-atmosphere Numerical Weather Prediction clusters.
heroImage: /assets/images/pages/weather-supercomputer.jpg
image: /assets/images/pages/weather-supercomputer.jpg
---

Global weather models often miss localized phenomena in complex archipelagic terrains. SIBAKOM engineers custom Numerical Weather Prediction (NWP) clusters that downscale global datasets into hyper-localized, highly accurate forecasts.

### WRF Downscaling

We deploy optimized configurations of the Weather Research and Forecasting (WRF) model on localized High-Performance Computing (HPC) nodes, resolving atmospheric dynamics at **1 km to 3 km grid spacing**:

- Captures coastal sea-breeze convergence zones across tropical islands.
- Accurately models orographic lift and convection over steep volcanic terrain.
- Generates hyper-specific aviation terminal and maritime route forecasts.

### Advanced Data Assimilation

A forecast model is only as accurate as its initial state. We utilize **3DVAR and 4DVAR** assimilation techniques to inject live observational data from weather radars, maritime buoys, and AWS networks directly into active runs:

- Radar radial velocity assimilation for high-resolution 3D wind fields.
- Satellite radiance ingest for accurate cloud and convective initiation.
- Substantial reduction in model spin-up errors, paired with coupled WRF and WaveWatch III marine outputs.
