<!-- The text on this item's portfolio page. Based on the project's README; edit it freely. -->

A Windows program I built to study for the Microsoft **AZ-900** (Azure Fundamentals) certification. It asks random questions until I can reliably score at least 90 %, and it can take new study material for other exams.

(The screenshot shows a wrong answer: the program says why right away.)

## How it works

- **Sessions** of 10 to 50 random questions, spread over the exam areas by their weight.
- **A wrong answer is explained at once:** why the choice was wrong and what the right answer is.
- **Every session gets a score and a rank.** Under 90 %, the whole session comes back until it is passed.
- **Ready** after two or three new sessions at 90 % or more. Redone sessions do not count, since they can be memorised.
- **Fresh questions** can be written for each session by a local language model in **Ollama**. Each one is checked by a second pass, and nothing leaves the computer. Without Ollama there are built-in questions.
- **New research** is a Markdown file you import.
- Every question also has one answer that is completely made up, to keep the evenings fun.

## Download

For **Windows 10 or 11 (64-bit)**. Nothing to install: unzip and run. The program is not signed, so Windows may warn you the first time; run it only if you trust the download. It is free to try, with no warranty.

- [LunaStudy-1.1.0-win-x64.zip](/showcase/files/lunastudy/LunaStudy-1.1.0-win-x64.zip) (the program, 69 MB)
- [INSTALL.txt](/showcase/files/lunastudy/INSTALL.txt) (how to start it, and how to add Ollama)
- [The AZ-900 study material](https://github.com/Lundqwist/LunaStudy/blob/main/research/AZ-900.md) and [the format for your own](https://github.com/Lundqwist/LunaStudy/blob/main/docs/FORMAT.md)

The questions are for practice, not real exam questions, and the program is not affiliated with Microsoft.

## Built with

**C#** and **.NET 10**, **WPF** with **Blazor Hybrid** for the interface in this site's own style, **Ollama**, and **xUnit**.
