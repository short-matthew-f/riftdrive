# Riftdrive

[Play Riftdrive](https://short-matthew-f.github.io/riftdrive/)

A standalone, offline-capable vector arcade game. The ship faces up and the world scrolls down. Your sector, cargo, upgrades and exact flight position are stored on this device.

## Piloting

Drag to steer, even across the lower edge of the playfield. The beam and cannons fire automatically. Use the other thumb to fire Pulse. A keyboard also works with WASD or the arrow keys, Space for Pulse and Escape to pause.

| Phase | Objective | Pulse |
| --- | --- | --- |
| Mining | Cut ore above the ship. Hit red cores to detonate nearby rocks. Green pods repair one hull point. Steer around incoming rocks. | Fracture a wide strip ahead. |
| Combat | Dodge aimed fire and clear the raiders. Command ships appear every third sector. | Clear hostile rounds and hit every visible enemy. |
| Escape | Slip through the gates ahead of the shockwave. Collect amethyst at the center of a gate to push the wave back. | Phase through gates for 2.3 seconds and gain distance. |

The ten named sectors repeat at increasing difficulty. Watch for cobalt chain reactions, volatile cores, drifting ore and rich relic seams. Escape to earn a relic and an extra 25% cargo value. Fly on without docking to extend the bonus up to 100%.

## Helix Dock

Dock at any point for repairs. Refine cargo to fund upgrades in mining, combat or industry. Copper is worth 1 credit, cobalt 3, amethyst 6 and relics 12 before bonuses. The first 14-credit beam upgrade doubles mining damage. Launching processes any remaining cargo and closes the streak.

Running out of hull or getting caught by the shockwave ends your streak. Recovery starts at half of each material rounded up. Upgrades, banked credits and forward progress survive the wreck.

## Install and develop

On iPhone open the game in Safari, use Share and select Add to Home Screen. Launch once online to build the offline cache. New versions install on launch or return to the foreground. An update saves active gameplay and reloads into pause.

The site is static and served from the root of the main branch on GitHub Pages. With Node 22+ and Python 3, run `npm start` for a loopback server, `npm test` for the game tests, and `node tests/pilot.js` for a deterministic 20-sector simulation. Run `npm run release` before committing changes to regenerate the service worker revision.

DM Sans and Barlow Condensed are bundled under the SIL Open Font License. Their licenses are in the fonts directory.
