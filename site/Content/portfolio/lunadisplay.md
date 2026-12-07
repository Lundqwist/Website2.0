<!-- The text on this item's portfolio page. Based on the project's README (private repository); edit it freely. -->

An Android app that turns a tablet into a picture frame. It shows images from folders on the tablet and from a share on my Synology NAS, one at a time, for as long as I set, in a random order that still gives every image its turn.

(The pictures in the screenshot are generated demo images.)

## Touch

| Where | What it does |
| --- | --- |
| Lower-left corner | Show this image less |
| Upper-right corner | Show this image more (favorite) |
| Middle | Settings |
| Swipe left / right | Next / previous image |

The settings hold the time per image, how far favorites and "show less" images stay from the rest, fill the screen, a vertical light slider (shared with my comic reader LunaReader), the folders and updating the image list.

## A fair random order

A small **SQLite** database on the tablet keeps one row per image: where it is, its size and date, how many times it has been shown, and its rating. It never stores the images themselves.

Each image has a *level*: its show count, plus an offset for "show less" images or minus one for favorites (seven shows by default). The next image is drawn at random, but each level above the lowest is only about a third as likely, and the last few images shown sit out. So:

- normal images stay within a show or two of each other
- favorites settle about seven shows ahead of them, and "show less" images about seven behind
- a new favorite is spread out over time instead of shown many times in a row
- newly found images join at the current level, so a new folder mixes in instead of taking over the slideshow

The picker is plain C# with no device code, so its behaviour is tested with **xUnit** simulations that run thousands of shows and check the spreads above.

## Network folders

Network folders are read over **SMB** with SMBLibrary, a pure .NET client, so the app talks to the NAS directly. The folder is checked when it is added (server, sign-in, share and folder each give their own message), and the password is kept in Android's secure storage. The next image is copied and loaded while the current one is on screen, so changes are instant even over Wi-Fi, and a small cache of eight files keeps the tablet from filling up. If the NAS can't be reached, the last image stays on screen and the app tries again later.

## Built with

**C#**, **.NET 10** and **.NET MAUI** (Android only), **SQLite** through sqlite-net, **SMBLibrary**, **CommunityToolkit.Mvvm**, and **xUnit**. It runs on a Galaxy Tab S4 with Android 10, full screen and kept awake.
