# Repository Guidelines

## Project Structure

- `src/main.ts` bootstraps the Angular editor. Run it from the repository root with `npm start`.
- `src/app/` contains the editor, versioned location document, seeded generators, and Konva map surface. The shared canvas painter is in `src/app/art.ts`, with specialized artwork and terrain rendering in the adjacent `*-art.ts` modules.
- Creature sprites live in `src/assets/animals/` and `src/assets/people/`. `src/app/creature-sprites.ts` maps the bundled PNGs and sprite sheet frames to props.
- Other prop sprites live in `src/assets/props/`. `src/app/prop-sprites.ts` loads the images and draws the PNG variants. `src/app/prop-sheet-data.ts` defines source-pixel crops and silhouette paths for the original sheets.
- `tests/` contains Vitest tests named `*.test.ts`. Tests generate their fixtures from seeds and small location documents.

## Development and Testing

Use Node.js 20.19 or later in the Node 20 series, or a supported newer LTS release, and npm. Run the following from the repository root.

```sh
npm ci
npm start
npm test -- --watch=false
npm test -- --watch=false tests/location.test.ts -t 'treats a full terrain stroke as one undo step'
npm run build
```

The editor defaults to port 4800. No coverage threshold is configured.

## Coding Style

Prettier settings are in `.prettierrc.json`. Check formatting with `npm run format:check`. Follow `src/app/location.ts` for naming, including PascalCase for types, camelCase for functions and values, and two-space indentation.

## Commits and Pull Requests

Use a short imperative commit subject, such as `feat: add editable dungeon generation`. In a pull request, explain the change, link a related issue when available, and list the verification commands you ran and their results.
