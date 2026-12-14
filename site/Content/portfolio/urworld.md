<!-- The text on this item's portfolio page. Based on the project's README and design docs (private repository); edit it freely. -->

Urworld is a 3D role-playing game for many players that Andreas Johansson and I are building in **Godot 4**. The idea is that everything in it can be changed: every item, skill, power, creature and area is a data file, and mods written in Lua can add new ones or change the ones that are there. The game's own content is just the first mod.

It has its own site with an About page, a wiki and the current status: [urworld.lundqwist.se](https://urworld.lundqwist.se).

(The screenshot shows the test yard, where every new system is tried out first.)

## Built to be modded

- **Everything is data.** Content is JSON with namespaced IDs such as `basegame:iron_pickaxe`, each type checked against its own JSON Schema. No part of the game's code names a specific item or skill; behaviour comes from the data.
- **The base game is a mod.** It is loaded as a pack like any other, so a mod can do everything the base game does.
- **Lua mods.** Mods run Lua 5.4 in a sandbox, one state per mod, with limits on instructions and memory. Server scripts can read and change every stat and skill and follow game events; client scripts can open their own windows. A mod that breaks its limits is switched off and its changes are taken back.
- **The server decides.** Clients send what the player wants to do, and the server works out what happens. Single-player runs the same rules through the same path as multiplayer.

## The first playable test

One test yard, played single-player, with:

- walking, running, sneaking, crawling, jumping and climbing onto ledges, with all speeds and heights coming from a movement profile
- an inventory and 21 equipment slots whose items feed one stat pipeline
- mining, woodcutting and herbalism: tools, resource nodes with health and yields, and skills that rise as nodes are used up
- skill powers on a nine-slot action bar, unlocked by skill levels, with cooldowns and timed buffs
- a round minimap that slices the world at the player's height
- storage boxes, an Escape menu with an edit mode for moving the screen's parts, and a mod manager
- a first melee fight against club-swinging hostiles, a save file, and signing in to an account server

Movement, inventory, the minimap, powers, gathering, mods, storage and the UI each have automated tests that run headless in Godot.

## The site and its wiki

The Urworld site is plain HTML made by a small Node script that reads the game's own data, its git history and its design docs. The wiki's pages for items, skills, powers, stats, resources and maps, the system status table and the timeline of every merged change all come from the game itself, so running the script again brings the site up to date with the game.

## Technology

Godot 4, typed GDScript, Lua 5.4, JSON and JSON Schema. The site: Node.js, HTML and CSS, served by this site's ASP.NET Core app.
