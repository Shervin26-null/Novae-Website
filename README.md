# Novae Linux website

[Website](https://shervin26-null.github.io/Novae-Website/) · [Distribution source](https://github.com/Shervin26-null/Novae-Linux) · [Release files](https://github.com/Shervin26-null/Novae-Linux/releases)

![Orbit, a violet planet rising over a mountain lake](assets/orbit.webp)

The Novae Linux project site introduces the KDE live environment and six desktop installation choices, showcases Novae utilities, and helps visitors download and verify a bootable image.

## Publish on GitHub Pages

1. Put the **contents** of this repository on the **main** branch of [Shervin26-null/Novae-Website](https://github.com/Shervin26-null/Novae-Website). Keep `index.html` and `.nojekyll` at the repository root.
2. Open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose **main** and **/ (root)**, then click **Save**.
4. Check the Pages deployment in **Actions**. When it finishes, open [the project URL](https://shervin26-null.github.io/Novae-Website/).

The browser loads static HTML, CSS and JavaScript. GitHub Pages serves the files directly. The ISOs stay in the distribution repository’s releases. This site needs no build workflow, API token, external fonts or package installation.

If the account, site path or host changes, adjust the canonical and social links in `index.html`, the project links in the footer and the base paths in `404.html`.

## What visitors can do

- Explore the KDE Plasma live desktop preview and switch between NovaeDark and NovaeLight. Try the file manager, settings, terminal and GRUB views. The browser demo uses a small command list and never runs shell commands on the visitor’s computer.
- Compare KDE Plasma, GNOME, COSMIC, Xfce, Openbox and Sway. Open a screenshot and use the arrow keys to browse. The full resolution link opens the original PNG.
- Discover Novae Welcome, Novae Drivers, Novae DevTools and Flamewall Manager, plus Novae theming, wallpapers and SDDM integration.
- View both wallpapers with the arrow keys, gallery buttons or a horizontal swipe. The **Save wallpaper** button uses the full-size file.
- Download one ZIP or all pieces of a split archive. The guide covers extraction, USB imaging, virtual disks, live credentials and network requirements.
- Verify every downloaded part locally. SHA-256 runs in a dedicated worker with a bounded read buffer. Files stay on the device. Visitors can also use the published `SHA256SUMS` with the Linux command shown on the page.
- Find answers about rolling updates, installation and the project’s development status.

## Release handling

`js/release-data.js` queries the public releases list for `Shervin26-null/Novae-Linux`. The page chooses the most recently published eligible build from the first 30 results, including pre-releases. The project publishes pre-releases, so a link to the default latest release alone would miss builds.

| Expected asset | Purpose |
| --- | --- |
| `Novae-Linux-v0.1.26.zip` | The final ZIP, or the only file for a single-volume build |
| `Novae-Linux-v0.1.26.z01`, `.z02` and so on | Optional numbered volumes, starting at 01 with no gaps |
| `SHA256SUMS` | The release’s checksum manifest |

The version in each name must match the release tag. The page filters out drafts, empty files, unfinished uploads, missing manifests and noncontiguous volume sets. Links always use the distribution repository on GitHub. Browser verification uses the SHA-256 digest GitHub publishes for each asset. When digests are unavailable, the page provides the manual checksum method.

The checked-in fallback is [v0.1.26](https://github.com/Shervin26-null/Novae-Linux/releases/tag/v0.1.26). Visitors can still download it if the API is rate-limited or unavailable. To update the fallback, check the tag, channel, asset names, size and digest on GitHub. Update the fallback object in `js/release-data.js` and the static release information and links in `index.html` together. Keep the known-digest test in sync. If the distribution changes its archive naming convention, update the parser and tests first.

## Maintain the site

| File | Purpose |
| --- | --- |
| `index.html` | Page copy, inline SVG icons, static links, tour windows and dialogs |
| `styles.css` | Layout, typography, theme variables, motion preferences and responsive rules |
| `js/site.js` | Navigation, desktop simulation, wallpaper gallery and installation switches |
| `js/release-data.js` | GitHub response selection, file naming and volume matching |
| `js/releases.js` | Download links, failure states, copy controls and verification UI |
| `js/checksum-worker.js` | File reading, hashing and progress messages |
| `js/vendor/sha256.js` | Local SHA-256 implementation with large-file length handling |
| `assets/` | Original Novae brand assets, Orbit artwork, fonts and license notices |
| `tests/` | Automated tests for releases and checksums |

For an optional local preview, serve the repository over HTTP with `python3 -m http.server 8000` and visit `http://localhost:8000/`. A browser can restrict workers when a page opens as a local file. No local preview is required to deploy.

Run the optional tests with Node.js 20 or newer. The large-file checks use generated data in memory and need no ISO download.

```sh
node --test tests/*.cjs
LARGE_TESTS=1 node --test tests/*.cjs
```

Before publishing changes, check the menu on a phone, the light and dark previews, the desktop-choice and app sections, the gallery, both installation methods and the FAQ. Try a correct download and a modified file. Use the actual release notes when checking a new version.

## Artwork and dependencies

The Novae logo, original desktop wallpaper and GRUB preview come from the [Novae Linux distribution](https://github.com/Shervin26-null/Novae-Linux). The Orbit landscape was created for this site. The desktop tour is illustrative and its sample kernel version can differ from a downloaded build.

Local fonts include Manrope, DM Sans and DM Mono. Interface icons use Lucide, with the GitHub mark for links to GitHub. The checksum bundle uses the SHA-256 parts of hash.js 1.1.7, inherits and minimalistic-assert. It includes a 64-bit bit count for large files and an aligned typed-array input path. See [assets/licenses](assets/licenses/) for the accompanying notices.

## Desktop screenshots

The gallery contains original PNGs from sessions running on virtual displays with Novae settings. The separate browser demo is interactive. The gallery records desktop software running in isolated containers and does not establish a successful ISO installation.

| Desktop | Capture run | Artifact file |
| --- | --- | --- |
| GNOME | [5690c0e](https://github.com/Shervin26-null/Novae-Linux/actions/runs/53176580419) | `desktop-gnome/desktop.png` |
| COSMIC | [5690c0e](https://github.com/Shervin26-null/Novae-Linux/actions/runs/53176580419) | `desktop-cosmic/desktop.png` |
| Sway | [5690c0e](https://github.com/Shervin26-null/Novae-Linux/actions/runs/53176580419) | `desktop-sway/launcher.png` |
| Xfce | [c3b2564](https://github.com/Shervin26-null/Novae-Linux/actions/runs/53177406759) | `desktop-xfce/desktop.png` |
| Openbox | [c3b2564](https://github.com/Shervin26-null/Novae-Linux/actions/runs/53177406759) | `desktop-openbox/desktop.png` |
