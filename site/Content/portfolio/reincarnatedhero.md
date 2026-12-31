<!-- The text on this item's portfolio page. Based on the project's design documents (private repository); edit it freely. -->

A fantasy online role-playing game with a touch of steampunk and anime-style graphics, with beastmen, elves, ogres and other peoples, made for servers that players host themselves, starting with a Raspberry Pi 5. There are no classes: anyone can learn anything, and skills grow by use.

(The picture is a test scene of the city, built for the game. It is in early development.)

## In place so far

- accounts, a server list and character creation
- walking together, chat and travel between areas
- an inventory and equipment
- combat, loot, growth and death
- gathering, mining and forging, where the player's own skill counts alongside the character's
- an interface that can be rearranged, and a minimap

## How it is built

The server decides what happens; the client predicts its own movement and corrects itself. The game rules live in plain C# libraries, so they can be tested without the game engine.

## Technology

**Godot 4** with C# for the client, **C#** and **.NET 10** with SQLite for the server on Linux ARM64, and **Blender** for models and animation. The source code is private.
