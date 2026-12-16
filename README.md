# Apex Kickboxing · Fight Night

[Play on GitHub Pages](https://stealh.github.io/Kickboxing/)

A desktop browser game. Enable WebGL2 and allow jsDelivr to load the pinned Three.js modules. The site has no install, build, tracking, or application server. Select a difficulty, AI style and quality, then press Play. Esc pauses and opens settings.

## Controls

| Key | Action |
| --- | --- |
| A / D | Retreat / advance |
| Q / E | Pivot left / right |
| Space / S | High / body guard |
| W / X / R / F | Slip / roll / parry / check leg kick |
| J / K | Jab / cross |
| U / I | Lead / rear hook |
| H / L | Lead / rear uppercut |
| B / N | Liver hook / solar plexus cross |
| T / Y | Teep / front kick |
| M / P / O | Low / body / head roundhouse |
| Comma | Switch kick |
| Left Shift + 1 / 2 | Hold to close and clinch, then knee / elbow |
| 3 / G | Sweep / feint |
| C / Esc | Cycle camera / pause |

Controls in the menu lets you reassign keyboard actions, swap keys, or restore defaults. Bindings persist locally. The standard Gamepad API layout is listed in the same menu.

## Match rules

Three 90-second rounds with manual corner breaks. The longer health bar is your corner color. Gold shows energy, mint shows balance. Damage numbers rise with injury. Stun fades between exchanges. Arm damage weakens punches and leg damage reduces footwork and kick power. Cuts and swelling darken peripheral vision. Stop moving and drop your guard to regain energy. Body hits and fatigue slow recovery.

A clean punch opens a short chain window during its last 118 ms of recovery. Vary the strike and maintain balance to use it. Missed kicks cost additional recovery and balance. Three knockdowns, depleted health or severe cumulative head damage ends the match. Round scores award 10 points to the higher damage score and 9 to the other fighter, 10 each on ties. Knockdowns add 15 to the damage score.

## Project map

1. index.html and style.css define the menu, HUD and pinned CDN import map.
2. main.js manages the fixed 120 Hz simulation, match lifecycle, audio and effects.
3. input.js manages keyboard bindings and standard gamepads.
4. combat.js defines strike timing, IK, contact tests, damage, balance and stamina.
5. ai.js scores actions for four AI profiles using sampled fight state.
6. render.js draws articulated bodies, PBR gear, contact shading, audience, ring and cameras.
7. assets/ contains indexed JSON converted from the four supplied OBJ files. Coordinates are stored in thousandths of the source unit. Polygon fans preserve the original face order and material groups. Normals are regenerated for the browser. The original MTL files were not included.
8. tests.mjs runs simulation checks with Node 24 using node tests.mjs. Players do not need Node.

| Original | Runtime mesh |
| --- | --- |
| bxglvsp(left).obj | assets/left.json · both left hands |
| bxglvsp(right).obj | assets/right.json · both right hands |
| bxgrglwpx1.obj | assets/ring.json · Medium and High |
| bxgrglwpx2.obj | assets/ring-low.json · Low |

Three.js supports a direct browser import map, standard physically based materials, instancing, environment lighting and WebGL2 without a build step. Low reduces resolution and uses contact shading. Medium and High use the detailed ring with 1024 and 2048 soft shadow maps respectively. Ambient occlusion is approximated from nearby body volumes and floor contact gradients. Quality is a performance choice, not a guaranteed frame rate.

Serve this folder over HTTP for local development. GitHub Pages publishes the root of gh-pages.
