<!-- The text on this item's portfolio page. Based on the project's README and design notes (private repository); edit it freely. -->

A reader for my comics and books, in three versions that share one core: an app for my Android tablet, an app for my Windows laptop, and LunaReader VR, a quiet reading room for the Valve Index. All three read the same files, from folders on the device and from the book share on my Synology NAS. None of them uses the internet or changes the files.

(The comic in the screenshot is a generated demo comic, shown as a two-page spread in LunaReader VR.)

## One core, three apps

All the logic that doesn't depend on a device lives in one **.NET 10** library. That covers:

- indexing the folders
- reading titles, series and numbers from file names and from the files' own metadata
- sorting by author, title, date or series, in Swedish alphabetical order
- saving reading progress
- opening comic archives and EPUB packages

It also builds the **Continue** list: the book in progress or the next unread issue of each started series. The core is covered by more than 750 **xUnit** tests.

- **Android** (a Galaxy Tab S4): a **.NET MAUI** app. Comics turn with five touch zones, PDFs are drawn by Android's PdfRenderer, and EPUBs are laid out as pages in a WebView. It has the same vertical light slider as my picture frame app LunaDisplay.
- **Windows** (a Surface Pro 9): the same MAUI app, with PDFs through Windows.Data.Pdf and EPUBs in WebView2. It is packaged as a signed MSIX by a build script.
- **LunaReader VR**: its own app on the same core, described below.

Formats: cbz, cbr, pdf and epub. EPUB isn't in VR yet.

## LunaReader VR

I wanted to put on the headset and read from the armchair, with the page floating in front of me in a dim, calm room, not a desktop mirrored into VR. LunaReader VR is written in C# with **StereoKit** on SteamVR (OpenXR), and starts from the SteamVR library.

- **The shelf:** a curved wall of covers with Continue, All, Comics and Books. You point at a cover with a controller and pull the trigger to open it.
- **The page:**
  - It is gently curved, so its edges are as far from the eyes as its middle.
  - You grab it with a firm squeeze to move, tilt or resize it. Zoomed in, the same grab drags the image around inside the page.
  - Zoom centres on whatever you are looking at.
  - Comics and PDFs can be shown as two-page spreads.
- **Manga:** marked once per series. A marked book shows "Manga" above the page, lays out spreads right to left and turns forward to the left.
- **The room:** dark, a reading lamp, or a night sky with stars. A settings panel beside the page sets brightness, a warm tint and how dark the room is.

| Index controller | While reading |
| --- | --- |
| Right / left trigger | Next / previous page |
| Thumbstick | Turn pages, zoom |
| Grip (firm squeeze) | Grab the page (zoomed in: drag the image) |
| A | Single or double page |
| B / hold B | Settings / back to the shelf |

### Smooth and sharp

A stutter or a blurry page in a headset is more than annoying, so the frame loop never waits for anything. Pages are decoded on a background thread, with the next pages loaded ahead of time. At most one page becomes a texture per frame, and saving to SQLite happens on a separate writer thread.

Page textures are up to 2,400 pixels with mipmaps. I tested the filtering in the headset: anisotropic filtering made the fine dot patterns in manga shimmer, so the pages use trilinear filtering.

### Built on real use

Every step was checked by me in the headset, and several features came out of those sessions:

- the curved page
- the firm-squeeze grab
- zoom where you look
- double page for comics that are PDFs
- manga mode

The library update runs in the background: the 2,200 comics on my NAS are on the shelf within seconds, and their covers fill in while I browse. If StereoKit crashes when the headset wakes from standby, a small watchdog starts the app again in the same book at the same page.

## Built with

**C#** and **.NET 10**, **.NET MAUI** (Android and Windows), **StereoKit** with **OpenXR** on SteamVR, **SQLite** through sqlite-net, SharpCompress for comic archives, SkiaSharp and PdfPig, the platforms' own PDF renderers, WebView and WebView2 for EPUB, CommunityToolkit.Mvvm, and **xUnit**.
