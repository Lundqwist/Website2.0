<!-- The text on this item's portfolio page. Based on the project's README and design notes (private repository); edit it freely. -->

A Windows program that finds jobs matching my experience and writes the first drafts for me to review. The reading, filtering and scoring is done by an AI model that runs on my own PC (**Ollama** with **Gemma 3**), so my CV and my searches never leave the computer. It is built for me, but I made it solid enough that someone else could use it.

(The screenshot shows the Jobs page: ads from several sources, best fit first, with warnings in the last column.)

## What it does

- **Finds ads** from Platsbanken, Remotive, the employers' own job feeds (Greenhouse, Lever, Recruitee, Workable, SmartRecruiters, Ashby, Teamtailor, Varbi and ordinary RSS), pasted ads, job-alert mails and, slowly and politely, a web search for single ads. It finds new job sites by itself and keeps the ones that work.
- **Filters and scores.** Rules reject what I told it to reject (title words, countries, age, cities, must-haves) and always say which rule, so nothing disappears silently. The local model then reads each ad against my experience and gives it a score.
- **Quotes or it doesn't count.** Everything the model claims about an ad ("asks for a degree", "five years of experience") has to come with a quote from the ad, and the program checks that the quote is really in the text. Claims without a quote are dropped. That keeps a model that likes to sound sure from inventing requirements.
- **Learns from my choices.** Jobs I keep in my Potential list and jobs I mark Not for me, with my reasons, become a short description of what I like and avoid. I can edit it, and new ads are scored with it.
- **Drafts cover letters** with the local model, or optionally with a free online model after an explicit yes. A checker compares every letter with what is true about me: degrees I do not have, years I do not have, projects that are not mine or not in my portfolio. A flagged letter cannot be saved as a job file until I change it.
- **Fills in application forms** in a visible browser: only the facts I have entered, never a personal number or consent, never a guess, and it has no way to press Send. I review and submit myself.
- **Runs by itself** once a day from the tray, and waits if a game is in front or the graphics card is busy.

## Built on a few rules

- **Nothing is sent without a yes.** Reading ads always stays local. The online model for letters is off until I switch it on, save a key (encrypted for my Windows user) and tick a consent box for that service.
- **Obey the sites.** It follows each site's robots.txt, waits between requests and does not read a page again for two weeks. A site that forbids programs is not read, and the program says so.
- **Pages are data, never instructions.** Text in an ad cannot give the model orders.
- **No black box.** Every page of the program has an Instructions button that explains what the page shows and which information it uses.

## Built with

**C#** and **.NET 10**, **WPF**, **Entity Framework Core** with **SQLite**, **Ollama** with Gemma 3 (12B, quantised), Playwright for the form filler, MimeKit for alert mails, PdfPig for CV files, and **xUnit** (over 300 tests, including a test that fills a real form in a real browser and counts zero submits). It is packaged as a signed MSIX, and I made it in small issues and pull requests like any other project.

## Download and install

The program is for **Windows 10 or 11 (x64)**. For the AI part you need **Ollama** and a graphics card with about **12 GB** of video memory (I use an RTX 3080 Ti). Without Ollama it still fetches and filters ads, and scores them when Ollama is there.

**Please read this first.** I sign the package with my own certificate, not one from a certificate authority, so Windows does not trust it by itself. To install it you must add my certificate to your PC's *Trusted People* store as administrator. That tells Windows to trust anything I sign, so only do it if you are comfortable with that. I have not applied for a store or a paid certificate, because the program is a personal tool.

1. Download all three files:
   - [AIJobsearch_1.0.2.0_x64.msix](/showcase/files/aijobsearch/AIJobsearch_1.0.2.0_x64.msix) (the program, 124 MB, self-contained)
   - [AIJobsearch.cer](/showcase/files/aijobsearch/AIJobsearch.cer) (my public certificate, no private key)
   - [INSTALL.txt](/showcase/files/aijobsearch/INSTALL.txt) (the same steps as below)
2. In an administrator PowerShell, in the folder with the files: `Import-Certificate -FilePath .\AIJobsearch.cer -CertStoreLocation Cert:\LocalMachine\TrustedPeople`
3. In a normal PowerShell, in the same folder: `Add-AppxPackage -Path .\AIJobsearch_1.0.2.0_x64.msix` (or double-click the `.msix` and choose Install).
4. Install [Ollama](https://ollama.com) and run `ollama pull gemma3:12b-it-qat`. The program starts Ollama itself when it is not running.
5. Open **AI Jobsearch** from the Start menu. Under **Settings > Searches** write what you are looking for, and under **About me**, **Cover letter** and **CV and resume** tell it about yourself. Then press **Run now**.

Your data (settings, job database, documents) is kept in `D:\AIJobsearch`; set the environment variable `JOBSEARCH_DATA` to another folder before the first start if you have no D: drive. Updating or uninstalling the program keeps it. The program is free to try, with no warranty, and the source code is private.
