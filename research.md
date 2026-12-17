---
# ═══════════════════════════════════════════════════════════════════════
#  RESEARCH PAGE
#  Write in Markdown. Every "## Heading" appears in the left margin,
#  like the section titles of a CV.
# ═══════════════════════════════════════════════════════════════════════
title: Research
heading: Radiation-tolerant amorphous oxide semiconductors
intro: >-
  My Ph.D. research at Missouri S&T, with Prof. Julia E. Medvedeva, since 2024.
---

## The question

Radiation tolerance in amorphous oxide semiconductors is often credited to their structural disorder alone. My work asks which feature of that disorder actually does the protecting.

Using molecular dynamics and network-based analysis of In–Ga–Zn–O (IGZO), Ga–In–Sn–O (GITO) and Zn–In–Sn–O (ZITO), I map the weak bonds in each amorphous structure and measure how they connect, through percolation metrics and largest-connected-component statistics.

![Two amorphous networks side by side. On the left, gold weak bonds form one connected path across the network; on the right, gold weak bonds sit in a few separate clusters.]({{ '/assets/img/weak-bond-networks.png' | relative_url }}){: .bare}
*The same kind of network with its weak bonds (gold) percolating, left, or gathered into small clusters, right.*

## What I found

Percolating networks spread the damage
: When weak bonds form a network that spans the structure, radiation damage is distributed across it, suppressing localized failure and improving tolerance.

Clusters concentrate it
: When weak bonds gather into isolated clusters, damage concentrates there and the structure becomes fragile.

A trade-off with conduction
: Highly connected networks open extended pathways for charge transport but can modify the conduction bandwidth; clustered networks limit transport through localization.

## Three oxides

- **IGZO** In–Ga–Zn–O, with a balanced weak-bond topology.
- **GITO** Ga–In–Sn–O, with excessive connectivity.
- **ZITO** Zn–In–Sn–O, with intermediate behavior that depends on composition.
{: .trio}

## Why it matters

Linking network topology, radiation response and electron transport reveals a fundamental trade-off between conductivity and durability. It also points to a design framework: tune density and composition to engineer radiation-tolerant electron transport layers for radiovoltaic and space-based energy systems.

I presented this work as a poster at the 2026 Miners Solving for Tomorrow Research Conference at Missouri S&T.

## Methods

- Ab initio molecular dynamics and density functional theory
- Weak-bond network and percolation analysis
- Electronic structure and charge transport
- VASP and WIEN2k, with VESTA for structure visualization

## Earlier work

In the Quantum Materials Simulations Lab at Jashore University of Science and Technology (2021–2023), supervised by Dr. Mohammad Abdur Rashid, I used density functional theory (FP-LAPW, WIEN2k) to study lead-free double perovskite halides, Cs₂MScCl₆ (M = Na, K) and vacancy-ordered Cs₂SeCl₆, and the rare-earth phosphides LaP and CeP. The perovskite work appeared in 2024 in [*Physica Scripta*](https://doi.org/10.1088/1402-4896/ad38e9) and [*Computational and Theoretical Chemistry*](https://doi.org/10.1016/j.comptc.2024.114572).

My B.Sc. project was an FP-LAPW study of the electronic, magnetic and optical properties of lanthanum phosphide with GGA and mBJ. It found a direct band gap of about 2.25 eV (mBJ) for the zinc-blende phase and pointed to UV-reflection and optoelectronic uses. [Read the project report](https://drive.google.com/file/d/1rZNG0pOvTVTppgR5IhegBr3Q3k33qlBl/view?usp=sharing).
