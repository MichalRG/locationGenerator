# locationGenerator implementation plan

Build a local browser editor for encounter-scale battle maps. A user can start with a blank grid or a generated location, edit individual features, save an editable project, and export a full-resolution map for play. The workflow draws on terrain painting and stamps in [Inkarnate](https://inkarnate.com/) and editable generated layouts in [Dungeondraft](https://dungeondraft.net/).

## 1. Free port 4800 and initialize the repository

- First inspect the current listener with `lsof -nP -iTCP:4800 -sTCP:LISTEN`. During planning, a Node server from `~/mapGenerator` occupied this port. Verify the current PID's working directory with `lsof -a -p <PID> -d cwd`. If it is the mapGenerator server, send `kill -TERM <PID>` and verify the port is free. If the port is already free, proceed. If another application owns it, ask before stopping it.
- In `~/locationGenerator`, initialize local Git on `master`. Set `git config --local user.name MichalRG` and `git config --local user.email '39994721+MichalRG@users.noreply.github.com'`. Verify the first commit's author and committer with `git log -1 --format=fuller`.
- Match the sibling project's Angular, TypeScript, Konva, npm, and Vitest setup. Commit the lockfile, ignore dependencies and build outputs, and configure `npm start` for `http://localhost:4800`. Target the local browser for this release. Defer GitHub publication and Electron packaging.

## 2. Build the editable canvas

- Define a versioned location document containing map dimensions, grid scale, terrain, rooms, walls, doors, props, layer order, and generation seed. Use it as the source for rendering, editing, saving, and export.
- Put the Konva canvas in the center, tools on the left, and selected tool or object properties on the right. Support a blank square grid, pan, zoom, snapping, terrain painting, room and wall drawing, and door placement.
- Support prop selection, movement, rotation, and deletion. Group a complete brush stroke or drag into one undo step and support redo. Bundle a small original terrain and prop library for offline use.

## 3. Generate editable locations

- Accept a preset, map dimensions, and seed. The Dungeon preset creates connected rooms and corridors. The Forest clearing preset paints a clearing and scatters trees and rocks around a traversable path.
- Have both generators produce ordinary location documents so users can edit the results with the blank-map tools. Identical inputs should reproduce the same starting layout.

## 4. Save, reopen, and export

- Autosave the edited document locally and restore it on reload. Use a locationGenerator-specific storage namespace because mapGenerator uses the same localhost origin.
- Download and reopen editable projects as `.location.json`. Export a PNG of the entire map with the grid on or off. Export dimensions must be independent of viewport and zoom.

## 5. Verify and deliver

- Run `npm ci`, `npm test -- --watch=false`, and `npm run build`. Test reproducible seeds, connected dungeon rooms, a traversable forest path, undo/redo, and project-file round trips.
- Start the app on port 4800. Generate a dungeon, move a door, place a prop, and reload. Confirm both edits survive. Download and reopen the project, zoom into one room, and export with and without the grid. Check that both PNGs contain the entire dungeon.
- Record verified commands in README.md and update AGENTS.md to reflect the implemented structure. Commit working milestones as MichalRG using conventional subjects such as `feat: add editable dungeon generation`.
