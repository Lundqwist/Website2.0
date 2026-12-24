<!-- The text on this item's portfolio page. Based on the project's README (private repository); edit it freely. -->

A 3D game I made in **Godot**, where you try to stop an AI that is trying to get past you. The AI runs along a platform, you place cannons beside it, and it learns from every shot you fire at it.

(The screenshot shows level 10: the AI running between walls while the cannons fire, with a mortar shell about to land in the red ring.)

## How it plays

- **Build, then run.** Look straight down on the track, place and move your cannons, and press Start. Then the camera follows the AI while you watch your plan work, or fail.
- **Knock it off** the platform to score. If it gets across, you lose points, but you get one more cannon and move on to the next level.
- **Ten levels:** a straight line, bends, a zig-zag, a bridge, a hairpin, very narrow paths and walls to weave between.
- **Three weapons:** the cannon knocks the AI off, the machine gun slows it down, and the mortar lobs shells that explode where it is heading.
- **Difficulty from 1 to 10** with a score multiplier, and a highscore list on your own PC.

## How the AI learns

There is no neural network and no online service. The AI's learning is code I can read and test:

- It keeps a **danger map** of where on the track it gets hit, and sprints through those places.
- It follows every ball in the air, **simulates a moment ahead** and picks the speed and sidestep that keep it furthest from all of them.
- Every hit makes it react earlier and keep a wider margin. Every successful dodge relaxes it a little.
- When dodging is not enough, it **rolls** under the shot or **raises a wall** against a volley.

## The look

Brass, copper and steam. All 3D models are built in **Blender** by Python scripts, so the whole world can be rebuilt from code: runner, cannons, pipes, boilers, towers and airships. The sound effects are synthesised by a script too, with no third-party audio.

## Built with

**Godot 4.7** and **GDScript**, **Blender** with Python, and headless tests (over 1,100 checks) for the game logic, the AI and the screen layout. It is packaged for Windows as a signed MSIX, and I made it in small issues and pull requests like any other project.

The game is not available for download, and the source code is private.
