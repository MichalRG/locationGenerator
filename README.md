# Location Forge

Location Forge is a local browser editor for encounter-scale battle maps. It opens with an editable Forest Clearing. Use **New map** for a blank grid or **Generate location** to customize a Forest, Farm, Dungeon, or City. The dimensions, seed, and preset options reproduce the same starting map.

## Run locally

Use Node.js 20.19 or later in the Node 20 series, or a supported newer LTS release, and npm. Run these commands from the repository root.

```sh
npm ci
npm start
```

Open [localhost:4800](http://localhost:4800). The default port is 4800. To run alongside another app on that port, use `npm start -- --port 4801` and open [localhost:4801](http://localhost:4801).

## Edit a map

- Paint with the terrain brush. Use **Square** for whole tiles or **Freehand** to draw paths and other shapes across tile boundaries. The palette includes dry and wet dirt, light and dark stone, irregular flagstone, and wood flooring.
- Open **Stone track** in the terrain palette. Use **Well kept** for closely laid cobbles or **Worn** for a rough path with exposed dirt.
- Select **Water** in the terrain palette and adjust the brush diameter from half a tile to eight tiles. Drag to paint a river or click to dab in a pond. Switch to a land material and choose **Freehand** to trim a bank without clearing the whole tile.
- Press **E** for **Elevation**. Drag with **Raise** to build hills, **Lower** to reduce their height, or **Flatten** to blend back into level ground. Repeat strokes to build more height. Shaded slopes and contour lines appear on the map and in PNG exports.
- Press **J** for the **Shadow brush**. Choose a diameter and strength, then paint soft shade over floors or terrain. Use **Erase** to remove painted shade. Painted shadows are saved and exported with the map.
- Open **Buildings** to draw rooms and walls, place doors and windows, or fill floors. It remembers your last building tool. **M**, **W**, **D**, **N**, and **F** switch directly to each mode. Hold **Shift** while dragging a wall to snap to 0°, 30°, 45°, 60°, 90°, and the equivalent angles in other directions.
- Set wood, stone, or brick and adjust wall thickness in the inspector before drawing or after selecting a wall. Wall ends snap to nearby corners and wall segments even when **Snap to grid** is off.
- Choose **City wall** under **Draw wall** for a solid rampart with parapets and a walkable top. Set its width from 1.5 to 6 tiles. Toggle **Moss** when drawing or after selecting one or more city walls to cover their decks. City wall enclosures stay outdoors when Shadows is on.
- Press **F** for **Fill floor**, choose a material, and click inside a closed outline of walls. Choose **Flagstone** for irregular rock tiles. The fill follows diagonal walls and aligns its pattern to a wall. Click the same area with another material to repaint it, or select the floor and delete it.
- Toggle **Moss** when painting or filling with wood, light stone, dark stone, or flagstone. You can also add or remove moss on a selected floor fill.
- Choose **Single door** or **Double door**, then **Wooden** or **Iron**, and click a wall to place it. You can also change the material of a selected door. Press **R** to cycle a door's hinge and swing orientation.
- Press **N** for **Place window** and choose **Glass** or **Wooden**. Wooden shutters can be closed or opened inward or outward from the inspector. Press **R** to cycle their position. You can drag windows along walls in **Select** mode.
- Under **Place prop → Scenery**, open **Fire** for campfires and fire pits or **Torch** for floor and wall torches. Find fireplaces and table shapes under **Items → Furnishings**. Click near a wall to mount a wall torch. Use **Flame lit** and **Light intensity (%)** to adjust firelight, including on candles, braziers, and stone ovens.
- Find **Chimney** and **Fireplace** under **Items → Furnishings**. Click near the outside face of a wall for the chimney and the inside face for the fireplace. Place either first and the other will line up across the wall.
- In **Scenery**, open **Cart** for handcart, farm cart, covered wagon, and merchant wagon thumbnails. Open **Boulder** for classic, granite, mossy, and slate thumbnails.
- Open **Tree** for oak, pine, apple, pear, plum, wild oak, and silver birch. Open **Bush** for leafy, berry, and bare-twig varieties. Open **Bridge** for wooden and stone crossings in solid and weathered styles. Use the prop's size and rotation controls to fit it across the water.
- In **Scenery**, choose **Boat** for rowboats and sailboats, **Basket** for basket variants, or **Stairs** for wooden and stone map symbols. Place adjoining stairs with their arrows pointing the same way to join them into one flight. Scenery also includes fences, farm props, banners, plants, and graves.
- Open **Field** in **Scenery** to choose wheat, corn, cabbages, carrots, or pumpkins.
- Under **Place prop → Weapons**, choose axes, swords, halberds, shields, daggers, maces, bows, spears, quivers, and armour stands. Use **Laid flat** or **Wall mounted** on smaller pieces. Mounted artwork follows the wall direction in plan view.
- **Items** groups furnishings, kitchenware, and supplies. Use the preview cards to switch between single and double beds, table shapes, and chairs or stools. Choose **Curtains** and click near a window to hang them. Curtains follow their window when it moves. Set **Curtain color** or **Carpet color** before placing or after selecting the prop.
- In **Creatures**, open a card such as **Dog**, **Villager**, **Guard**, or **Warrior** to see its sprite variants. Use **Search props** to find a specific coat, outfit, or weapon.
- Use **Day/Night** to switch between two independently configurable **Ambient darkness (%)** values. Turn on **Shadows** in **Map settings** to also darken enclosed rooms. Glass windows, open shutters, and open doors admit light.
- Turn on **Light enabled** when placing or selecting any prop. Adjust its radius, intensity, and **Cast shadows** setting in the inspector. **Advanced lighting** has point and directional beams, color, falloff, offset, and flicker controls. A directional beam follows the prop’s rotation. Light distances use map pixels at 48 pixels per tile, so changing export resolution preserves their reach on the map.
- Each light casts its own shadows. A second light can fill a shadow left by the first. Props cast from simplified shapes that rotate and scale with them. Fireplaces use multiple fixed samples to soften their shadow edges.
- Candles, torches, fireplaces, campfires, and the **Magical crystal** have lighting presets. Project files retain the settings. PNG export captures a steady frame of the lighting.
- Find **Ceiling lamp** in **Items → Furnishings**. It starts lit on the **Overhead props** layer. The map and PNG exports show its light, and a placement or selection outline marks its position in the editor.
- Set a prop's **Size (%)** before placing it or after selecting it. **S** adds 10 percentage points, **Left Shift+S** adds 1, and **Right Shift+S** subtracts 1. Set **Cushion color** on chairs and **Blanket color** on beds. A selected table can switch between round and rectangular.
- Before placing a prop or while one is selected, enter an exact angle or use **−5°** and **+5°** in the inspector. Press **R** for 45° clockwise, **Left Shift+R** for 5° clockwise, or **Right Shift+R** for 5° counterclockwise. The prop tool can randomize each stamp and does so by default for boulders.
- Enable **Sticky props** in **Map settings** to snap props against nearby props and walls. Sticky props prevent overlaps when placing, moving, rotating, or resizing a prop or changing a table shape.
- With **Select**, drag a box around features to select them. **Ctrl-click** on Windows or **⌘-click** on Mac toggles individual features, and dragging with either key held adds a box of features to the selection. Drag a selected group of free-standing props to move them together. Use **Delete selected** to remove a group in one undo step. Deleting a wall also removes its doors, windows, and mounted props.
- Carpets and fields start on **Ground props**, above floors and below furniture. Use **Prop layer** when placing or editing props to change their layer. Use **Select on** to pick features on a specific layer and **Layer order** in **Map settings** to reorder the layers.
- Scroll or drag with **Space** held to pan. Pinch, hold **Ctrl** while scrolling, or use the zoom buttons to zoom. **G** toggles the grid and **0** fits the map to the viewport.
- Use **Undo** and **Redo** or **Ctrl/⌘ Z** and **Ctrl/⌘ Shift Z**. A complete brush stroke or drag is one undo step.
- The editor autosaves to the current browser and origin. **Save project** downloads an editable `.location.json` file that you can reopen with **Open**.
- **Export PNG** downloads the entire map at the configured pixels per tile, with an optional grid. The viewport and zoom level do not affect the export.

## Animation preview

Open **Animations** above the map for a separate, non-modal panel. **Enable animations** pauses or resumes both channels while preserving the independent **Flowing water** and **Light animation** choices. Closing the panel keeps enabled animations running. Water flows within its existing banks; disabled effects retain static water, steady lights, and visible flames.

Settings belong to each map and participate in undo/redo, project save/open, and browser autosave. New maps and older version 1 projects default to animations enabled, flowing water off, and light animation on. The optional JSON `animation` object accepts boolean `enabled`, `water`, and `lights` fields; omitted fields use those defaults. Invalid recognized values are rejected when opening a project. Earlier editors may not honor these settings.

The system's reduced-motion preference pauses both channels without changing saved choices, including when that preference changes while editing. PNG exports always use static water and steady lighting, regardless of the live preview phase.

## Verify the app

```sh
npm test -- --watch=false
npm test -- --watch=false tests/location.test.ts -t 'treats a full terrain stroke as one undo step'
npm run format:check
npm run build
```

The production build is written to `dist/location-generator/browser`. Tests use the `tests/*.test.ts` naming pattern. No coverage threshold is configured.

### Water profiles and downstream guidance

Turn on **Flowing water** in the Animations panel to reveal the water controls. Choose one **River**, **Lake**, or **Sea** profile for the whole map. New maps and version 1 projects without water settings use calm Lake defaults. Defaults (Flow speed / Wave intensity / Foam intensity / Turbulence) are River **65 / 25 / 35 / 30%**, Lake **15 / 15 / 5 / 5%**, and Sea **45 / 65 / 60 / 25%**. Wind defaults to **90°**. Changing profile preserves numeric values you have explicitly edited; omitted values use that profile's defaults.

- **Flow speed** (0–100%) controls all temporal movement; zero freezes the surface.
- **Wave intensity** (0–100%) controls wave amplitude; zero suppresses waves.
- **Foam intensity** (0–100%) controls shoreline and obstacle foam; zero removes foam.
- **Turbulence** (0–100%) controls irregular deviations and swirls; zero removes them.
- **Wind direction** (0–360°) is the travel heading for Lake ripples and Sea swells: 0° north, 90° east, increasing clockwise; 360° equals 0°. River direction comes from authored paths, independently of wind.

For River, choose **Draw downstream path**, click vertices in downstream order through bends, and choose **Finish path**. Start a branch on an existing vertex to snap it to the shared route. Use **Edit path** to reveal draggable handles; insert or remove vertices with the panel buttons, or remove the whole path. A completed path or drag is one undo step. Escape or a cancelled pointer restores an unfinished gesture; changing tools, opening another map, or undo/redo discards unfinished paths. Numeric sliders preview immediately and commit on release.

Every segment must stay in connected painted water. A path crossing dry ground is inactive in its entirety, shown with amber arrows. Amber water marks regions without valid guidance. These regions retain depth shading and local surface movement but have no downstream streaks; independently valid paths keep flowing. Repair the painted channel or move the path vertices to reactivate it. Structurally valid disconnected paths remain saved and loadable.

River currents use local guidance and shoreline depth rather than translating a texture over the map. Lake movement is slow and sheltered beside vegetation, rocks and enclosed bays. Sea swells have secondary ripples, shallow crests and staggered coastal foam. Raise the Sea speed, waves, turbulence and foam controls together for storm-like conditions. Rocks and boats use local transformed elliptical approximations; bridges use discrete supports rather than blocking water under the entire deck. These are stylized procedural effects, not a fluid simulation or sprite-pixel collision.

Water coverage is independent of settings and paths. Full tiles and partial water masks share the same clipping silhouette. Zooming out fades small ripples and foam; zooming back in restores them. Geometry, shoreline depth, base shading and image buffers are cached between animation frames. The six internal composition components are base coverage, depth shading, surface, shoreline waves, foam and environmental interactions; component tuning is internal, with only the five main controls exposed.

Water configuration and paths use normal undo/redo, project save/open and browser autosave, including zero values. Optional version 1 JSON fields are `waterSettings` (partial profile and numeric settings) and `riverFlowPaths` (unique IDs and ordered map-coordinate points). Guidance is bounded to 20,000 total points. Reduced motion, master disable or water disable pauses movement while keeping saved configuration; lights remain independent, and closing the panel keeps enabled animation running. PNG exports always use a deterministic static phase and fixed map resolution, regardless of preview time or zoom. Older editors may ignore or discard these optional fields and may not display or preserve the new water behavior.
