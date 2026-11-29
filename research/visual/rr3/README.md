# RR3 real surfaces (fx roomtex, off by default)
Sheet: rr3-sheet.png (off | on, room view and front, beside photo/app compare).
Numbers (photo-60t, vf-shots A/B, machine under heavy load, GPU ms 100 vs 14.5 clean baseline so NOT reliable):
draw calls 262 -> 262 (+0), triangles identical, CPU p95 240 -> 240.6, GPU paired delta +11 ms (noise-level here; floor aniso lowered 8 -> 4 afterwards). Re-measure on a quiet machine. No shader text changed (maps only), so no new program.
Cold link not measured.
