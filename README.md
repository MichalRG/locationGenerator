# ![Location Forge](docs/images/location-forge-banner.webp)

**A battle map generator and editor for tabletop RPGs.**

Start with a walled harbor, a torchlit dungeon, or a woodland crossing. Every generated map opens in the editor, ready for your encounter. Move the bridge, turn a cottage into a hideout, or light the streets for a nighttime chase. Start with a blank grid when you already have a layout in mind.

Location Forge runs locally in your browser. Keep the editable project for your next session or export the whole map as a PNG, with or without a grid, for your virtual tabletop.

[Run it locally](#run-locally) · [Browse example maps](#example-maps)

## Run locally

Use Node.js 20.19 or later in the Node 20 series, or a supported newer LTS release, with npm.

```sh
git clone https://github.com/MichalRG/locationGenerator.git
cd locationGenerator
if [ -L node_modules ]; then unlink node_modules; fi
npm ci --include=dev
npm start
```

Open [localhost:4800](http://localhost:4800). The editor runs in your browser and opens with an editable Forest Clearing on first use. To use a different port, run `npm start -- --port 4801`.

If you see `ng: command not found` in an existing checkout, repeat the dependency setup from the repository root. Remove the legacy `node_modules` symlink if present, then run `npm ci --include=dev` to install the local Angular CLI.

## Try it yourself · Lantern Ford

A woodland encounter with a furnished cottage, a narrow crossing, and lanterns along the trail.

![Lantern Ford, a top-down map of an autumn forest with a furnished cottage and a wooden bridge over a river](docs/images/lantern-ford.png)

1. Click **Generate location** and select **Forest clearing**. Set the size to **28 × 18** and the seed to `lantern-ford`. Use **Day**, **Autumn**, **River with bridge**, **One** cottage, and **Balanced** tree density. Turn on **Trail lanterns** and clear **Woodland wildlife** and **People on the trail**. Click **Generate map**.
2. Make the crossing your own. Select **Terrain brush → Water**, choose a diameter, and drag to widen a bend. Pick a land material and switch to **Freehand** to trim a bank or paint a path across tile boundaries. Use **Place prop** to add a boulder for cover, a campfire, or a creature.
3. Switch to **Night** to see how the lanterns change the scene. To preview river flow, open **Animations**, check **Enable animations** and **Flowing water**, and select **River**. Choose **Draw downstream path**, click along the middle of the river in downstream order, and select **Finish path**.
4. Use **Save project** to keep an editable `.location.json` file. Choose **Export PNG** and decide whether to include a grid. The export covers the whole map at the configured pixels per tile, even if you are zoomed in.

## Example maps

Each preview is an export from Location Forge. Click a map to see it at full preview size. To recreate it, open **Generate location**, start with the listed preset's defaults, then enter its size, seed, and changes below.

| Map preview                                                                                                                                                                                          | How to generate it                                                                                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <a href="docs/images/barley-brook.webp"><img src="docs/images/barley-brook.webp" width="420" alt="Farm battle map with two furnished cottages, a barn, crop fields, and a fenced paddock"></a>       | **Barley Brook** · Farm · 36 × 24 · Day<br>Seed `barley-brook`. Set **Houses** to **Two** and **Crop fields** to **Three**. The furnished cottages, barn, and paddock give a farm raid several places to approach.                     |
| <a href="docs/images/bellcrypt.webp"><img src="docs/images/bellcrypt.webp" width="420" alt="Dark dungeon with maze corridors and torchlit stone chambers"></a>                                       | **Bellcrypt** · Dungeon · 42 × 28 · Night<br>Seed `bellcrypt`. Choose **Chambers and maze**, **Mixed** room sizes, **South** entrance, and **Dense** room density. Turn on **Undead occupants** and turn off **Natural cavern**.       |
| <a href="docs/images/deepwell-caverns.webp"><img src="docs/images/deepwell-caverns.webp" width="420" alt="Rocky network of natural caverns with torches and a blue underground pool"></a>            | **Deepwell Caverns** · Cave · 40 × 28 · Day<br>Seed `deepwell-caverns`. Choose **Dense** chambers, a **West** entrance, and **When there’s room** for the underground lake. The passages open into rocky chambers around a small pool. |
| <a href="docs/images/tidegate-harbor.webp"><img src="docs/images/tidegate-harbor.webp" width="420" alt="Walled port city with shops, a market square, docks, and moored boats"></a>                  | **Tidegate Harbor** · City · 44 × 30 · Day<br>Seed `tidegate-harbor`. Turn on **Port city** and set **Fountain** to **Always**. Start a chase in the market and end it at the docks.                                                   |
| <a href="docs/images/watchgate-keep.webp"><img src="docs/images/watchgate-keep.webp" width="420" alt="Moated castle with a drawbridge, guarded halls, furnished rooms, and a central courtyard"></a> | **Watchgate Keep** · Castle · 46 × 34 · Day<br>Seed `watchgate-keep`. Turn on **Moat and drawbridge**. The default south entrance leads into a keep with guards, furnished rooms, and a courtyard.                                     |

### Hand-built map · Iron Pine Camp

![A medieval army camp at dusk with a wooden palisade, rows of tents, a training yard, and horse-drawn supply carts](docs/images/iron-pine-camp.webp)

Iron Pine Camp is a **34 × 24** map built from a blank grid in Location Forge. A timber palisade encloses eleven tents, campfires, two clear archery lanes, and a separate sparring area with practice dummies. Eighteen soldiers keep watch and train while two horse-drawn supply carts wait inside the north wall.

Download the editable map and use **Open** in Location Forge to explore the layout, move the soldiers, or switch to daylight. [Editable project file](docs/examples/iron-pine-camp.location.json)

## What you can build

| Tool                        | What it lets you do                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Seeded generators**       | Start with a forest, farm, dungeon, cave, city, or castle. The same seed, dimensions, and preset options reproduce the starting map. **New map** gives you a blank grid.      |
| **Terrain and elevation**   | Paint whole tiles or freehand paths, sculpt hills, and add hand-painted shadows. The round Water brush ranges from half a tile to eight tiles.                                |
| **Buildings and interiors** | Draw rooms and joined walls, add doors and windows, and fill enclosed floors. Use city walls for walkable ramparts.                                                           |
| **Props and creatures**     | Place trees, bridges, boats, furniture, weapons, animals, or people. Search for variants and adjust size, rotation, and layer.                                                |
| **Day and night lighting**  | Set ambient darkness by time of day. Give props point or directional lights with color, falloff, shadows, and optional flicker.                                               |
| **Water animation**         | Guide River currents along bends, preview gentle Lake ripples, or build up Sea swells and shoreline foam. Adjust speed, wave intensity, foam, turbulence, and wind direction. |

### Build a fortified crossing

Use **Buildings → Draw wall → City wall** and turn on **Crenellated parapets** for raised stonework along the ramparts. Set **Width (tiles)** as low as **0.5** for a thin curtain wall or up to **6** for a wide rampart. Leave a gap for a **Stone gatehouse** from **Place prop → Scenery**, then choose the barred or open variant. Place **Round stone towers** at the corners and **Hanging lantern posts** beside the approach. The posts start lit and use the same light and flicker controls as other lanterns.

For a timber perimeter, choose **Buildings → Draw wall → Palisade**. Set its width between **0.25 and 0.9 tiles** and drag to lay out the stakes. Leave a gap and place an **Open timber gap** from the prop library to make an entrance like the one in Iron Pine Camp.

### Animation and river paths

The **Animations** panel has a master switch and independent controls for water and light flicker. Water settings appear when **Flowing water** is checked. One water profile applies to the map. **Lake** is the default, with slow, subtle movement. **Sea** responds to wind direction, and **River** uses the downstream paths you draw.

River paths must stay in connected water. Amber arrows indicate a disconnected path. Amber water marks areas without valid guidance, where the surface still moves locally. Add a branch by starting a path on an existing vertex. Use **Edit path** to move its handles.

Animation settings and paths are saved with the map. Your browser's reduced-motion preference pauses the preview when enabled. PNG downloads always show a static frame.

### Editing shortcuts

| Key                         | Action                                                         |
| --------------------------- | -------------------------------------------------------------- |
| `Esc`                       | Cancel the current action and return to Select                 |
| `B` / `E` / `J`             | Terrain brush / elevation / shadow brush                       |
| `M` / `W` / `D` / `N` / `F` | Draw room / draw wall / place door / place window / fill floor |
| `R`                         | Rotate a prop or cycle a door or window's orientation          |
| `Space` + drag              | Pan the map                                                    |
| `G` / `0`                   | Toggle the grid / fit the map to the viewport                  |
| `Ctrl` or `⌘` + `Z`         | Undo. Add `Shift` to redo.                                     |

### Save, reopen, and share

The editor autosaves to the current browser and URL. Download a project file with **Save project** to back it up or move it to another browser. Use **Open** to pick up where you left off. Share the PNG when the recipient only needs the finished map.

## Support the project

If you find this project useful, you can support its development by buying me a coffee.

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20me-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/michalrg)

## Development

Location Forge uses Angular, TypeScript, and Konva. Run these checks from the repository root.

```sh
npm test -- --watch=false
npm run format:check
npm run build
```

The production build is written to `dist/location-generator/browser`.
