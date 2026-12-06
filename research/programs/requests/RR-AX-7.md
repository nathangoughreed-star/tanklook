# RR-AX-7: When is a fish's articulation worth drawing (detail by size)

Program: articulation (R328, AX1), objective R332. Charter and answer procedure: `../PROGRAMS.md`. Design: `../fish-detail-allocation.md`.

## Mechanism
How many screen pixels of motion an observer needs before an articulation reads as alive, and what is the smallest real fish that has each articulation at all. Today every number in `src/render/detailAlloc.ts` is a placeholder.

## What we already have (repo)
- Tier lengths and pixel ramps per capability (gill pump, pectoral flare, barbel sweep, jaw strike): `CAPS` in `src/render/detailAlloc.ts`, behind `?detail=1`.
- The mouth cut already needs 64 mm (`MOUTH_MIN_TL`, MG6).

## Questions
1. Visibility threshold: displacement in screen pixels below which a periodic movement (gill cover about 1 Hz, barbel sweep, pec beat) is not perceived at a normal viewing distance, and the displacement at which it reads as full. We assume about 1 px off, 3 px full.
2. Smallest adult length (mm) at which each of these exists and is visible in life: jaw protrusion, gill cover lift, pectoral braking flare, barbel movement. We assume 64 / 0 / 25 / 40 mm.
3. Fade time: how quickly may detail ramp as a fish approaches the lens or recedes without being noticed (assumed 0.25 s smoothing)?
4. Any capability that should stay at full detail whatever the size (a fish the user selects or inspects)?

## Answer format
Numbers with a source (paper, video measurement, or a perception study), one line each, in this file under `## Answer`.
