# Duskbound · The Last Minute

**Version 1.2.0 · Game · 2D browser adventure**

[Play the game](./) · [Map tour](map-tour.mp4) · [World map image](world-map.png) · [Release notes](https://github.com/kaungmyatshwe1397/vibe-lands/releases/tag/duskbound-v1.2.0)

For seven years the sun has hung one minute above dusk. Pip, a clockwork fox, brings the heroes a brass clock hand and leads them toward five unlit beacons. Find out why Orin, Keeper of Dusk, stopped time.

## Play

Open `index.html` in a current browser or visit the Pages link from the repository. The game runs locally in the browser, with no account or server required. Progress is saved in that browser. Use **Settings → Save File** to export a save to another browser.

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move | W A S D | Arrow keys |
| Skills | Q E R | J K L |
| Dash | Space | Shift |
| Pause | Esc or P | Esc or P |
| World map / battle planner | G or map button | G or map button |

During a fight, press **G** or the folded map button to pause. Click or tap the arena to mark a route around obstacles. In co-op, use **1** and **2** to select each hero before placing destinations. Esc returns to the fight without applying the planned routes.

Walk behind cover to block enemy shots. Each arena has a rune with a unique effect. The first use of each campaign rune grants a mastery shard.

## Build the offline file

The source is plain HTML, CSS, JavaScript, and Canvas 2D. From this folder, install Node.js 18 or newer and run:

```sh
node pack.cjs
```

This creates `Duskbound.html`, a self-contained offline build. The game itself has no runtime dependencies. Playwright is an optional development dependency used by browser tests.

## License and credits

The project code is MIT licensed. Original Duskbound game art and story are included under the MIT terms as described in [LICENSE](LICENSE). Bundled fonts are separately licensed; see `duskbound/assets/font-licenses.txt`.

The characters, story, and game code were created for this project. The pixel-art sprites and scenery were generated for Duskbound. Music and sound effects are synthesized by the game.
