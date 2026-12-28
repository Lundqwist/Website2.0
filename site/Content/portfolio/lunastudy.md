<!-- The text on this item's portfolio page. Based on the project's README; edit it freely. -->

A Windows program I built to study for the Microsoft **AZ-900** (Azure Fundamentals) certification. It asks random questions until I can reliably score at least 90 %, and it can make its own study material for other subjects from web pages and files.

(The screenshot shows a question about a chart, answered wrong: the right answer is marked at once, and the program says why just below.)

## How it works

- **Sessions** of 10 to 50 random questions, spread over the exam areas by their weight. The same set of questions never comes twice.
- **A wrong answer is explained at once:** why the choice was wrong and what the right answer is.
- **Every session gets a score and a rank.** You are ready after a few sessions at 90 % or more, counted in total or in a row.
- **Research** takes text and images from web pages and your own files (HTML, Markdown, Word and PDF). The text is kept, not summarised, and can be read and searched in the program.
- **Many questions in advance:** a local language model in **Ollama** goes through the notes and writes up to about 300 new questions in batteries. Each one is checked, and the model runs on your own computer. Without Ollama there are built-in questions.
- **Graphs and images** can be part of a question. Those the model writes about an image are used only after you have approved them, since such a model often misreads images.
- **Prepared question files** can be loaded as they are, as Markdown or as a zip with images.
- Every question also has one answer that is completely made up, to keep the evenings fun.

Questions written by a language model can be wrong: in my own test about one in ten of those from text was.

## Download

For **Windows 10 or 11 (64-bit)**. Nothing to install: unzip and run. The program is not signed, so Windows may warn you the first time; run it only if you trust the download. It is free to try, with no warranty.

- [LunaStudy-2.0.0-win-x64.zip](/showcase/files/lunastudy/LunaStudy-2.0.0-win-x64.zip) (the program, 76 MB)
- [INSTALL.txt](/showcase/files/lunastudy/INSTALL.txt) (how to start it, and how to add Ollama)
- [The AZ-900 study material](https://github.com/Lundqwist/LunaStudy/blob/main/research/AZ-900.md) and [the format for your own](https://github.com/Lundqwist/LunaStudy/blob/main/docs/FORMAT.md)

The questions are for practice, not real exam questions, and the program is not affiliated with Microsoft.

## Built with

**C#** and **.NET 10**, **WPF** with **Blazor Hybrid** for the interface in this site's own style, **Ollama**, and **xUnit**.
