# Apex Kickboxing · Fight Night

[Play in your browser](https://stealh.github.io/Kickboxing/) · [Complete project ZIP](https://github.com/Stealh/Kickboxing/archive/refs/heads/main.zip)

The website is already published. Use a desktop browser with WebGL2 and an internet connection to jsDelivr. No code editor, install, server administration or build is required to play.

## Modes

1. **Quick Fight** — Select a rival and difficulty. Each bout has up to three 90-second rounds.
2. **Sparring** — Select a partner and aggression. There is no winner or time limit. Pause to change aggression, resume or stop. Switching to another partner begins a new session. The two counters show clean hits.
3. **Tournament** — Eight competitors enter. Win three matches to take the cup. The draw and completed matches save automatically in the current browser. Open Tournament after a refresh. An unfinished fight restarts. A tied match replays. Other pairings use a random draw to decide who advances.
4. **Training** — The training kit uses red singlets and white helmets. Follow the move and key shown. The defense drill prompts a high guard, slip and leg check. A correct step earns 25 points. A wrong strike or failed defense costs 5, with a minimum score of zero. Retry restarts the drill.
5. **Records** — Wins, losses, KOs scored, cups and best combo count competitive fights only. Reset requires two clicks. Local storage does not sync across devices and can be lost when clearing site data.

Press **Escape** or controller **B** to return to the menu. Use **Pause** or controller Start to keep a fight open. The game also pauses when the browser loses focus.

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
| C / Esc | Cycle camera / main menu |

Controls in the menu lets you reassign keyboard actions, swap keys, or restore defaults. Bindings persist locally. The standard Gamepad API layout is listed in the same menu.


## Match rules


Three 90-second rounds with manual corner breaks. The longer health bar is your corner color. Gold shows energy, mint shows balance. Damage numbers rise with injury. Stun fades between exchanges. Arm damage weakens punches and leg damage reduces footwork and kick power. Cuts and swelling darken peripheral vision. Stop moving and drop your guard to regain energy. Body hits and fatigue slow recovery.

A clean punch opens a short chain window during its last 118 ms of recovery. Vary the strike and maintain balance to use it. Missed kicks cost additional recovery and balance. Three knockdowns, depleted health or severe cumulative head damage ends the match. Round scores award 10 points to the higher damage score and 9 to the other fighter, 10 each on ties. Knockdowns add 15 to the damage score.


## Graphics and limits

Three.js runs directly via an import map. The renderer uses WebGL2, shared geometry, instancing, generated environment lighting, soft shadows, ACES tone mapping and a composite pass. Low uses a simpler ring, reduced skin detail and no post effects by default. Medium enables grading. High adds bloom and background depth blur. In Graphics, override any effect and show frame rate, internal rendering size and triangles per athlete. These counts exclude the ring, audience and repeat shadow passes.

Each fighter uses a procedural 21-bone rig with helper joints and interpolated weights, separate head and limb surfaces, an articulated guard and two-bone arm and leg poses. Reduced detail switches on Low or at longer distances. The 2048² skin and 1024² gear textures use generated albedo, tangent normals and packed roughness and occlusion. Highlights and warm grazing light approximate sweat and scattering. These are authored approximations, not scans, motion capture or physical cloth and tissue. The shin protection, gloves, shorts and helmet can overlap at extreme bends. Singlets use a fabric shader on the torso so they move with the skin. Their edges and folds are shader details. Wrist wraps and shin protection follow the arm and shin axes. The skeleton controls the main joints and does not animate individual fingers, toes or facial muscles. AI rivals share a base body with appearance variations.

The two submitted images guided the high guard, black and red trunks, protective headgear, wraps, shin pads, rope colors and canvas. The crowd and lighting are original. Both reference images stay outside the public repository.

## Copy or publish without coding

1. Use the complete ZIP link above. Extract it and open the inner Kickboxing-main folder.
2. Open your GitHub repository and select the branch that publishes the site. Here it is **gh-pages**. For a new repository, use **main**.
3. Choose **Add file → Upload files**. Drag the contents of the extracted folder, including assets, into the upload area. Keep index.html at the top level. Do not upload the ZIP or its enclosing folder. Commit the changes.
4. Under **Settings → Pages**, choose **Deploy from a branch**, select that branch and **/ (root)**, then save. Wait for the Pages deployment to finish under Actions and open the published link. If you see the older menu, press Ctrl+F5.
5. To copy an individual file instead, open its path on GitHub and use **Copy raw file**. Preserve the case and folder names below. Keep the four JSON files as a group.

## File locations

| Path from the top of the repository | Purpose |
| --- | --- |
| /index.html | Start page and Three.js import map |
| /style.css | Menu, bracket and HUD |
| /main.js | Game loop, screens, sound, graphics settings |
| /modes.js | Match modes, training steps, bracket and local records |
| /input.js | Rebinding and controller input |
| /combat.js | Damage, stamina, pose targets and collision |
| /ai.js | Opponent decisions |
| /render.js | Arena, cameras, lights and equipment |
| /fighter.js | Weighted skin, skeleton, LODs and generated textures |
| /post.js | Optional post effects |
| /assets/left.json | Left glove |
| /assets/right.json | Right glove |
| /assets/ring.json | Medium and High ring |
| /assets/ring-low.json | Low ring |
| /convert.html | Optional OBJ conversion page |
| /tests.mjs | Optional developer tests. Run node tests.mjs with Node 24 |
| /.nojekyll | Static hosting marker |
| /README.md | This guide |

## Recreate the meshes without Blender

No conversion is needed for the provided project. Open [the built-in converter](https://stealh.github.io/Kickboxing/convert.html) and select the original files together to regenerate the four JSON files. Save each link to the assets folder, then upload those files inside the repository's assets folder on the publishing branch. The tool works locally in your browser and does not send the files to a service.

| Input | Save as |
| --- | --- |
| bxglvsp(left).obj | /assets/left.json |
| bxglvsp(right).obj | /assets/right.json |
| bxgrglwpx1.obj | /assets/ring.json |
| bxgrglwpx2.obj | /assets/ring-low.json |

Coordinates are rounded to thousandths of the source unit. The converter keeps material names and triangulates face polygons. The game regenerates normals and glove UVs. Materials are reconstructed because the MTL companions were absent. All other fighter geometry and textures are generated by the game when it loads.
