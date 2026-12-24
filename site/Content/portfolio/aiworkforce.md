<!-- The text on this item's portfolio page. Based on the project's README (private repository); edit it freely. -->

A Windows program that shows what a team of agents is doing while they work in Claude Code. When several of them work at once, a terminal does not tell you much. This does: who is working on what, what is waiting for me, and what it costs. The program never calls an AI itself; it only reads the files the agents leave behind.

(The screenshot shows the Agents tab in a small demo project: two agents at work, with the model each one is using.)

## What it does

- **Follows the agents live.** Each agent's status, model, current step, time, tokens and feed. Questions waiting for me are shown on top, and a green, yellow or red light says at a glance whether work is going on.
- **Lets coders and testers work at once,** each in its own copy of the code (a git worktree), while graphics jobs take turns so the PC is not overloaded.
- **Shows the plan as a board,** so I see what is planned, in progress, blocked and done.
- **Explains the tests.** What each test checks and why, what went wrong, and since when.
- **Keeps the rules in one library.** Agents and common rules are shared by every project, with history, lessons learned, export and import.
- **Stops safely.** I press Stop before shutting down the PC, the agents note where they are, and Continue picks it up later.

## Images made on my own PC

The graphics agent has rules and a small tool for making concept art and textures with **ComfyUI** on my own graphics card: four different concepts first, then I choose one, and everything else is made from it. One image job runs at a time, pictures are never overwritten, and models and renders are still built in **Blender**.

## Download

For **Windows 11 (64-bit)**. You need the [.NET 10 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/10.0) and Claude Code. Unzip and run. The program is not signed, so Windows may warn you the first time; run it only if you trust the download. It is free to try, with no warranty.

- [AIWorkforce-1.0.0-win-x64.zip](/showcase/files/aiworkforce/AIWorkforce-1.0.0-win-x64.zip) (the program, 1.3 MB)
- [INSTALL.txt](/showcase/files/aiworkforce/INSTALL.txt) (how to start it)

## Built with

**C#** and **.NET 10**, **WPF** in this site's own style, Claude Code hooks, **ComfyUI** with models that allow commercial use, and **xUnit** (over 250 tests). I made it in small issues and pull requests like any other project. The source code is private.
