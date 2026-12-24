<!-- The text on this item's portfolio page. Based on the project's README (private repository); edit it freely. -->

A Windows program that shows what a team of agents is doing while they work in Claude Code. When several of them work at once, a terminal does not tell you much. This does: who is working on what, what is waiting for me, and what it costs. The program never calls an AI itself; it only reads the files the agents leave behind.

(The screenshot shows the Graphics tab in a small demo project: the graphics agent's steps beside the pictures it has made.)

## What it does

- **Follows the agents live.** Each agent's status, current step, time, tokens and feed. Questions waiting for me are shown on top.
- **Shows the plan as a board,** so I see what is planned, in progress, blocked and done.
- **Explains the tests.** What each test checks and why, what went wrong, and since when.
- **Keeps the rules in one library.** Agents and common rules are shared by every project, with history, lessons learned, export and import.
- **Stops safely.** I press Stop before shutting down the PC, the agents note where they are, and Continue picks it up later.

## Images made on my own PC

The graphics agent has rules and a small tool for making concept art and textures with **ComfyUI** on my own graphics card: four different concepts first, then I choose one, and everything else is made from it. One image job runs at a time, pictures are never overwritten, and models and renders are still built in **Blender**.

## Built with

**C#** and **.NET 10**, **WPF**, Claude Code hooks, **ComfyUI** with models that allow commercial use, and **xUnit** (over 250 tests). I made it in small issues and pull requests like any other project. It is built for my own use, and the source code is private.
