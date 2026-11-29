# NEON RONIN — Duel di Atap Kota

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Unknown77777777777/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Unknown77777777777/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Game fighting 2 pemain di satu keyboard, satu layar. Dua ronin siluet neon — **Kaze** (cyan, katana, cepat) dan **Oni-Mecha** (magenta, armor berat, pukulannya sakit) — bertarung di atap gedung pencakar langit saat hujan neon, dengan bulan besar dan horizon kota cyberpunk di belakang. Semua gambar prosedural di canvas 2D, tanpa aset eksternal dan tanpa suara.

Fitur: jab / tendang / spesial dengan frame data eksplisit (startup, active, recovery), block dengan chip damage, dash dengan i-frame, lompat, combo counter, meter spesial, hitstop, hit spark, screen shake, KO slow-mo, timer 60 detik, dan best-of-3 dengan round counter.

Owner: **Unknown77777777777** — repo `best-two-player-fighting-game-20261129-1200`.

## Cara main

| Aksi | P1 — Kaze | P2 — Oni-Mecha |
|---|---|---|
| Gerak kiri / kanan | A / D | ArrowLeft / ArrowRight |
| Lompat | W | ArrowUp |
| Block (tahan) | S | ArrowDown |
| Pukul (jab) | F | J |
| Tendang | G | K |
| Spesial (meter penuh) | H | L |
| Dash | A/D double-tap, atau Shift kiri | Arrow double-tap, atau Shift kanan |

Tekan tombol apa pun untuk mulai dari layar judul. Enter = lanjut ke ronde berikutnya. R = rematch setelah match selesai.

## Cara jalanin lokal

```sh
cd game
python3 -m http.server 8080
# buka http://localhost:8080
```

Atau server statis apa pun yang melayani folder `game/`. Tidak ada build step, tidak ada request network.
