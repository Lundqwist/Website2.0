<!-- The text on this item's portfolio page. Based on the project's README (private repository); edit it freely. -->

A private web app where several free AI models sit as a council of aliens, talk with each other and with me, and solve missions together. It runs on a Raspberry Pi in my home.

(The picture shows some of the candidate faces for a seat on the council, all made in **Blender**.)

## What it does

- **A shared meeting.** Every member answers in the same chat, each with its own name, role and colour.
- **Missions.** The council works on a question until a member asks for a vote, and ends with a report.
- **Web search** through my own search service, with short summaries in the chat instead of lists of links.
- **An archive** where old meetings can be browsed, searched and downloaded.
- **An alien per device.** A Windows PC or an Android phone can be paired with a one-time invitation and join with a member of its own, answering with a model that runs on that device.

## Built with

**C#** and **.NET 10** (ASP.NET Core, SignalR, SQLite), **React** and TypeScript, Docker Compose with Caddy and SearXNG, and **Ollama** for local models. The source code is private.
