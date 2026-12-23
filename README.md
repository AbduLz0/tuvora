<p align="center">
  <img src="docs/banner.jpg" alt="Tuvora: one YouTube home page cut into slices, each in a different theme">
</p>

<p align="center">
  <b>Pins, a real Watch Later board, a player that follows you, a clip studio and nine full themes.</b><br>
  A browser extension for Brave and other Chromium browsers.
</p>

<p align="center">
  <a href="https://github.com/AbduLz0/tuvora/actions/workflows/ci.yml"><img src="https://github.com/AbduLz0/tuvora/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-1.2.0-1f8f73" alt="Version 1.2.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-4b5563" alt="MIT license"></a>
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/tracking-none-2465b8" alt="No tracking"></a>
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> ·
  <a href="#what-you-get">What you get</a> ·
  <a href="#shortcuts">Shortcuts</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#development">Development</a>
</p>

## Nine themes, not nine color swaps

Each theme has its own layout, type, shapes and motion.

<p align="center"><img src="docs/themes.gif" width="100%" alt="The same home page changing between all nine themes"></p>

## What you get

<table>
  <tr>
    <td width="50%"><img src="docs/streaming.jpg" alt="Premiere theme with a full-width banner"></td>
    <td width="50%"><img src="docs/rows.jpg" alt="Rows of videos with a Top 10 and an expanded card"></td>
  </tr>
  <tr>
    <td valign="top"><b>YouTube as a streaming app</b><br>Premiere turns your feed into a wall-to-wall banner with rows below it.</td>
    <td valign="top"><b>Rows worth browsing</b><br>A Top 10 from your own feed, quick watches, long ones, and cards that open when you point at them.</td>
  </tr>
  <tr>
    <td><img src="docs/floating.jpg" alt="A small player floating over the home page"></td>
    <td><img src="docs/clip.jpg" alt="Clip Studio with a three second selection"></td>
  </tr>
  <tr>
    <td valign="top"><b>A player that follows you</b><br>Drag it, resize it, and keep watching while you browse. Or pop it out over your other apps.</td>
    <td valign="top"><b>Clip Studio</b><br>Pick the exact section you want and save it as video, MP3, WAV or GIF, at the quality you choose.</td>
  </tr>
  <tr>
    <td><img src="docs/comments.jpg" alt="YouTube comments floating over the home page beside the player"></td>
    <td><img src="docs/games.jpg" alt="A small brick game floating over a video page"></td>
  </tr>
  <tr>
    <td valign="top"><b>Comments that come along</b><br>YouTube's real comments in a window you can move, resize and make see-through. Reading, liking and replying all work.</td>
    <td valign="top"><b>Minigames</b><br>Snake, Merge, Bricks and Hop, to play over a video. Off until you want them, and nothing loads until you play.</td>
  </tr>
  <tr>
    <td><img src="docs/later.jpg" alt="The Later board with three columns"></td>
    <td><img src="docs/studio.jpg" alt="The Studio panel"></td>
  </tr>
  <tr>
    <td valign="top"><b>Watch Later you will actually finish</b><br>To watch, Watching and Done. Videos move by themselves, and <i>Pick for me</i> decides when you can't.</td>
    <td valign="top"><b>Studio</b><br>Change colors, fonts, cards, layout, dock and page size. Save your looks, or shuffle a new one.</td>
  </tr>
</table>

**Also inside**

- **Pins** that stay at the top of Home after every refresh
- **Spaces:** your own tabs built from channels you choose, in place of YouTube's topic tags
- **Continue on phone:** scan a code and carry on at the same second
- **Quick remove:** click videos you don't want and watch them go. YouTube hears about it too
- **Your rows:** hide, show and reorder every row in the streaming view
- **Time filter:** show only videos that fit the time you have
- **Moments:** bookmark an exact second with a note
- **Feed cleaner:** hide Shorts, watched videos, words or channels
- **Command bar, looping, screenshots and volume boost**

### Prefer it plain?

One button removes the gradients, blur, glow and animation.

<p align="center"><img src="docs/no-slop.jpg" width="100%" alt="Before and after pressing Disable SLOP!!!"></p>

## Install

1. Download `tuvora-1.2.0.zip` from the [latest release](https://github.com/AbduLz0/tuvora/releases/latest) and unzip it.
2. Open `brave://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `tuvora` folder.
4. Refresh YouTube.

> [!IMPORTANT]
> To update, replace the files in the same folder and press the reload arrow on the extensions page. Removing the extension deletes your pins and saved videos, so use **Studio > More > Save a backup** first.

## Shortcuts

| Keys                          | On a video page                    |
| ----------------------------- | ---------------------------------- |
| <kbd>Ctrl</kbd> <kbd>K</kbd>  | Command bar (works everywhere)     |
| <kbd>Shift</kbd> <kbd>F</kbd> | Float or dock the player           |
| <kbd>Shift</kbd> <kbd>O</kbd> | Pop out over other apps            |
| <kbd>Shift</kbd> <kbd>T</kbd> | Float the comments                 |
| <kbd>Shift</kbd> <kbd>C</kbd> | Clip Studio                        |
| <kbd>Shift</kbd> <kbd>M</kbd> | Save a moment                      |
| <kbd>Shift</kbd> <kbd>L</kbd> | Set loop start, then end, then off |
| <kbd>Shift</kbd> <kbd>S</kbd> | Screenshot                         |

## Privacy

Everything stays in your browser. Tuvora has no server, no account and no tracking, and only runs on `www.youtube.com`. Read the [privacy page](PRIVACY.md).

## Good to know

- Clips are recorded as the video plays. Save only your own videos or ones you have permission to use.
- YouTube changes often, so parts may need updates. Use **Classic page** in the dock if something looks wrong, and [report it](https://github.com/AbduLz0/tuvora/issues/new/choose).
- The videos in these pictures are made up.
- Tuvora is not affiliated with YouTube or Google.

## Development

There is no build step: the `extension` folder is what the browser loads.

| Path                                             | Purpose                                                 |
| ------------------------------------------------ | ------------------------------------------------------- |
| `extension/app.js`                               | Home, search, Later board, Studio, dock and command bar |
| `extension/player.js`                            | Floating player, pop-out, loop, moments and tools       |
| `extension/clip.js`                              | Clip Studio                                             |
| `extension/windows.js`                           | Comments window and the minigame window                 |
| `extension/games/`                               | One small file per minigame, listed in `index.js`       |
| `extension/themes.js`, `styles.js`, `native.css` | Themes, Tuvora's own styles, and YouTube restyling      |
| `extension/parse.js`, `bridge.js`                | Reading the data YouTube sends with its pages           |
| `tests/`                                         | Browser tests against a mock YouTube                    |

```sh
npm install
npx playwright install chromium
npm run lint      # formatting, syntax and version check
npm test          # browser tests, needs ffmpeg
npm run package   # builds dist/tuvora-<version>.zip
npm run screenshots   # redraws the pictures in docs/
```

To release a version, update the version numbers and `CHANGELOG.md`, then push a matching tag such as `v1.2.0`. GitHub builds the download and publishes the notes.

See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

Tuvora is released under the [MIT License](LICENSE).

It includes [gifenc](https://github.com/mattdesl/gifenc) (MIT), [uqr](https://github.com/unjs/uqr) (MIT), [lamejs](https://github.com/shijinyu/lamejs) (LGPL), and the fonts Bricolage Grotesque, Figtree, Fraunces, Newsreader, Pixelify Sans and JetBrains Mono (SIL Open Font License). Each keeps its own license, included beside its files.
