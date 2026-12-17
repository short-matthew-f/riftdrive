# Riftdrive · Expeditions

[Play on GitHub Pages](https://short-matthew-f.github.io/riftdrive/)

Riftdrive is an offline-capable, portrait mining and space combat game. The detour update preserves existing Expeditions saves. The older arcade campaign format predates Expeditions and cannot be imported. There is one local Helix campaign. Change rigs, hulls and equipment between expeditions without starting over.

## First flight

1. Open **Ship** to change rigs or choose a loadout. Echo mirrors your movement, Lancer charges its railgun through lateral travel, and Bastion plants a turret when you hold a lane.
2. Choose **Galaxy → Launch**. Tap a lane or drag anywhere on the field. Your beam and cannons fire automatically. Hold a gold survey lane to collect a column. Use your other thumb for Pulse. A keyboard also works with arrows or WASD, Space for Pulse, Shift for Boost and Esc to pause.
3. After the first vein, extract and refine your copper. Open the Foundry and spend 20 credits to raise both weapons from 1 to 2 damage.
4. On your next flight, choose a field upgrade and follow the lit paths. You can trade cargo once per stop for a repair or a different offer. Field upgrades and drones last until your return.
5. Extract from the chart to keep the haul. Entering the gate commits you to a flagship and a chase. Shoot both wings, drill the exposed core, then escape for at least 150% cargo and access to the next region. A wreck costs all artifacts and 75% of ore, or 50% of ore with the Salvager module.

## Crew and detours

- Read the lit nodes for rewards. Mining contracts pay for gold lanes, cobalt or intact gears. Finish combat objectives to claim bounties. Each job favors a different resource.
- A gold transmission offers one optional stop before the next route. The opportunity expires when you move on. Up to two detours can be flown per expedition. Losing a fight objective can open a different lead.
- Meet a detour objective to fit a temporary prototype. Extract safely to recruit a specialist. Repeated rescues earn eight artifacts. Your first recruit joins the flight automatically. Change the active specialist under **Crew** at Helix. Pax recovers 60% of ore and half of artifacts on a wreck.
- Tap the hull readout to see your rig’s evolution. Echo combines Dead Center and Superconductor for Mirror Fracture. Lancer combines Seismic Charge and Cold Start for Railstorm. Bastion combines Scrap Nursery and Prospectors for Mobile Fortress.
- A detour guarantees a rift after the flagship. Deep Orbit also guarantees one. Other runs have a one-in-three chance. Escape immediately for 150% or enter the rift. Dodge the violet lanes and complete the job with no starting armor or repairs. A missed objective seals the portal while retaining your current rate. A wreck loses the bonus.
- Regions 1–2 offer one rift for 250%. Regions 3–5 offer a second for 325%. Regions 6–10 offer a third for 400%. You still need to survive the escape.

## Industrial and exploration goals

- Refine copper for credits. Shipyard and Foundry levels increase hull and damage. Research opens more reactors, modules and field upgrades. Dispatch gathers up to eight hours of ore between collections. The Observatory reveals the route ahead.
- Break cobalt chains, refract the beam through quartz, trigger red cores and open vents to hit the next two spaces along the arrow. Cut green crystal roots before their shells regrow. Breaking a black well damages neighboring rocks. All surviving ore stays in its lane. Explosions ruin gears and gold artifacts.
- Recover signals on separate trips to decode a lost transmission in Research. Look for a passage revealed by the Observatory.
- Tune your rig after clearing regions 1, 3 and 6. Each cleared region also unlocks Deep Orbit. Win with crosswinds, faster ore and no starting armor for a medal. New engine colors become available through the ninth medal.

## Offline play and saves

Open once online to install the offline files. On iPhone use Safari’s Share menu and Add to Home Screen. Updates are checked on load and return to foreground. The game stores flight commands and a seed so an interrupted encounter resumes paused. Replay the last leg from the flight computer.

Use **Menu → Manage save** to export, import or reset. Import replaces the entire campaign after validation and confirmation. Exports are local JSON files. Browser storage belongs to the current browser profile or installed app. Clearing it erases the campaign.

## Development

Use Node 22 or newer and Python 3. Run `npm ci`, `npm test`, then `npm start`. The server listens on loopback port 8054. Run `npm run release` after changes to compile TypeScript and refresh the service worker cache hash. Commit the generated `exp/` modules and `sw.js` with the source. GitHub Pages serves the repository root.

- `src/world.ts` handles the station economy, route generation, trades and progression. `src/content.ts` defines the options. `src/expedition.ts` defines crew, follow-up missions, rewards and rift rules.
- `src/flight.ts` and `src/ore.ts` advance a fixed 60 Hz simulation. They share the original vector flight libraries for rigs, combat and escape. A replay consists of the launch loadout, seed and timestamped inputs. Rendering and sound are separate from simulation randomness.
- `src/app.ts`, `ui.ts`, `pilot.ts`, `art.ts` and `audio.ts` handle the interface and presentation. `src/storage.ts` validates saves.
- `npm run simulate` plays every encounter across all three rigs and four loadouts. Narrow it down with `npm run simulate -- boss 4 echo 1` for a zero-based region and loadout. Use `node tools/career.js 421 echo` for a seeded multi-run balance check. The pilot chooses paths, buys upgrades and tries all ten regions on both settings. Simulation time excludes menu decisions.
