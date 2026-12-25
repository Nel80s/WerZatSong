<div align="center">

# WerZatSong

**Identify songs from audio files using different matching methods.**

[![Stars](https://img.shields.io/github/stars/Nel80s/WerZatSong?style=flat-square&logo=github&label=stars)](https://github.com/Nel80s/WerZatSong/stargazers)
[![Forks](https://img.shields.io/github/forks/Nel80s/WerZatSong?style=flat-square&logo=github&label=forks)](https://github.com/Nel80s/WerZatSong/network/members)
[![Last update](https://img.shields.io/github/last-commit/Nel80s/WerZatSong?style=flat-square&label=last%20update)](https://github.com/Nel80s/WerZatSong/commits/main)
[![Commits](https://img.shields.io/github/commit-activity/t/Nel80s/WerZatSong?style=flat-square&label=commits)](https://github.com/Nel80s/WerZatSong/commits/main)
![Code size](https://img.shields.io/github/languages/code-size/Nel80s/WerZatSong?style=flat-square)
[![Open issues](https://img.shields.io/github/issues/Nel80s/WerZatSong?style=flat-square&label=open%20issues)](https://github.com/Nel80s/WerZatSong/issues)

![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-0078D6?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-required-007808?style=flat-square&logo=ffmpeg&logoColor=white)
![Results on Discord](https://img.shields.io/badge/results-Discord-5865F2?style=flat-square&logo=discord&logoColor=white)
![Languages](https://img.shields.io/badge/languages-EN%20%7C%20FR%20%7C%20IT%20%7C%20PT-555555?style=flat-square)

**English** · [Français](localizations/README_FRA.md) · [Italiano](localizations/README_ITA.md) · [Português](localizations/README_POR.md)

![WerZatSong starting all four modes on three songs](images/preview-1.jpg)

![The end of the same command, with what each mode found](images/preview-2.jpg)

</div>

---

**WerZatSong** is for recordings whose title and artist aren't known. The recordings go into a folder, one command starts the search, and WerZatSong looks for each song with up to four search modes. What it finds is saved as text files on the computer and can also be posted to a Discord channel.

| Mode | How it searches | Needs |
|---|---|---|
| **Audfprint** | Compares the songs with a large collection of song fingerprints made by the community, on the computer itself | The fingerprint database |
| **Audiotag** | Online, at audiotag.info | A free Audiotag key |
| **MusicBrainz** | Online, in the AcoustID and MusicBrainz database | A free AcoustID key |
| **Shazam** | Online, with Shazam, through shazamio, an unofficial Shazam client | Nothing extra |

A search can use one of these four modes or several together. Audfprint runs entirely on the computer, while the other three send the recordings to the online services listed above.
WerZatSong works on Windows, macOS and Linux, in English, French, Italian and Portuguese.

---

## Contents

**Getting started**

- [Quick start](#quick-start)
  - [The first time](#the-first-time)
  - [Every search](#every-search)
- [Setup](#setup)
  - [1. Install the programs WerZatSong needs](#1-install-the-programs-werzatsong-needs)
  - [2. Download and install WerZatSong](#2-download-and-install-werzatsong)
  - [3. (Optional) Get a Discord webhook and the API keys](#3-optional-get-a-discord-webhook-and-the-api-keys)
  - [4. First start](#4-first-start)
  - [5. Add the fingerprint database](#5-add-the-fingerprint-database)

**Using WerZatSong**

- [Searching for songs](#searching-for-songs)
  - [Moving the searched files](#moving-the-searched-files)
  - [Languages](#languages)
  - [Running without a webhook or an API key](#running-without-a-webhook-or-an-api-key)
  - [Several API keys](#several-api-keys)
  - [API keys for one run](#api-keys-for-one-run)
  - [Webhook, name and picture](#webhook-name-and-picture)
  - [The Audiotag mode](#the-audiotag-mode)
  - [The Shazam mode](#the-shazam-mode)
- [Understanding the results](#understanding-the-results)
  - [Activity logs](#activity-logs)
  - [Audfprint labels](#audfprint-labels)
  - [How an Audfprint entry reads](#how-an-audfprint-entry-reads)
  - [After a match](#after-a-match)
  - [The files of the whole search](#the-files-of-the-whole-search)
  - [Audfprint on Discord](#audfprint-on-discord)
- [PKLZ credits](#pklz-credits)
  - [Where each credit comes from](#where-each-credit-comes-from)
  - [Credit files](#credit-files)
  - [Updating the credits](#updating-the-credits)
  - [When the sheet changes](#when-the-sheet-changes)

**Options and settings**

- [All options](#all-options)
  - [Writing the options](#writing-the-options)
  - [Continuing a stopped search: `--resume`](#continuing-a-stopped-search---resume)
  - [Writing the reports again: `--analyze-only`](#writing-the-reports-again---analyze-only)
  - [Merging database files: `--merge`](#merging-database-files---merge)
  - [Speeding up Audfprint](#speeding-up-audfprint)
- [The settings file (.env)](#the-settings-file-env)

**Updates and help**

- [Updating WerZatSong](#updating-werzatsong)
- [When something goes wrong](#when-something-goes-wrong)

**Credits and license**

- [Development credits](#development-credits)
- [License](#license)

---

## Quick start

### The first time

1. **Install** Node.js 22 or newer, Python 3.13 or newer and FFmpeg ([step 1](#1-install-the-programs-werzatsong-needs)).
2. **Download** WerZatSong, unzip it, open a terminal in its folder and type `npm install`, then `pip install -r requirements.txt` ([step 2](#2-download-and-install-werzatsong)).
3. **Get** a Discord webhook for the results, and the free keys of the Audiotag and MusicBrainz modes. This step is optional ([step 3](#3-optional-get-a-discord-webhook-and-the-api-keys)).
4. **Start** WerZatSong once with the modes wanted, for example `node werzatsong.js --audfprint --shazam`, and paste what it asks for, or press Enter to go on without Discord ([step 4](#4-first-start)).
5. **Download** the fingerprint database from wzs.cosine.club and unzip it into the `database` folder, for the Audfprint mode ([step 5](#5-add-the-fingerprint-database)).

### Every search

1. **Put** up to 30 songs into the `input` folder ([Searching for songs](#searching-for-songs)).
2. **Start** the search with the modes wanted, for example all four: `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam`.
3. **Wait** for "Execution complete!", then read the results on Discord or in the `logs` folder ([Understanding the results](#understanding-the-results)).
4. **Empty** the `input` folder before the next search.

> An existing install is brought up to date with `node werzatsong.js --update` (see [Updating WerZatSong](#updating-werzatsong)).

---

## Setup

### 1. Install the programs WerZatSong needs

WerZatSong needs these free programs:

| Program | What it's for |
|---|---|
| [**Node.js**](https://nodejs.org) 22 or newer (the **LTS** version) | Runs WerZatSong itself |
| [**Python**](https://www.python.org/downloads) 3.13 or newer | Runs the fingerprinting and the Shazam mode |
| [**FFmpeg**](https://ffmpeg.org/download.html) | Reads and trims the audio files |

The quickest way on **Windows** is to open **Command Prompt** (press the Windows key, type `cmd`, press Enter) and type these one at a time:

```
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.14
winget install Gyan.FFmpeg
```

Typing the same commands again later updates the programs, which is worth doing now and then: FFmpeg and Python get security fixes, and FFmpeg opens files that come from strangers.

Windows on ARM processors (like Snapdragon laptops) also needs Rust and the C++ build tools, explained in *Installing them by hand* below, because some Python packages have no ready-made version for it.

On **macOS**, [Homebrew](https://brew.sh) installs them:

```
brew install node python@3.14 ffmpeg
```

On **Linux**, the distribution's package manager installs them:

| Distribution | Command |
|---|---|
| Debian, Ubuntu, Mint | `sudo apt install nodejs npm python3 python3-pip python3-venv ffmpeg` |
| Fedora (FFmpeg comes from RPM Fusion) | `sudo dnf install nodejs npm python3 python3-pip ffmpeg` |
| Arch, Manjaro | `sudo pacman -S nodejs npm python python-pip ffmpeg` |

On Linux on ARM processors, like a Raspberry Pi, the MusicBrainz mode also needs `fpcalc` from Chromaprint, because WerZatSong comes with it only for 64-bit Intel and AMD processors. It installs with `sudo apt install libchromaprint-tools` (Debian, Ubuntu, Mint), `sudo dnf install chromaprint-tools` (Fedora) or `sudo pacman -S chromaprint` (Arch, Manjaro).

Older releases may still come with Node.js older than 22 or Python older than 3.13. The versions are checked further down, and *Installing them by hand* shows how to get newer ones.

<details>
<summary><b>Installing them by hand</b></summary>

<br>

**Rust and the C++ build tools.** Only needed on Windows on ARM processors, or when `pip install` in step 2 says that one of them is missing. Rust's installer is on [rust-lang.org.](https://www.rust-lang.org/tools/install) On Windows, the C++ build tools are the [Build Tools for Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) 2017 or later: tick **"Desktop development with C++"** in the installer and restart the computer. On macOS, `xcode-select --install` in Terminal installs them, and on Linux the package manager does (`build-essential` and `python3-dev` on Debian, Ubuntu and Mint, `gcc gcc-c++ python3-devel` on Fedora, `base-devel` on Arch and Manjaro).

**Windows.** Download each program from the links above. In the Python installer, tick **"Add python.exe to PATH"** on the first screen. FFmpeg comes as a ZIP file without an installer: unzip it somewhere permanent (for example `C:\ffmpeg`) and add its `bin` folder to PATH:

1. Press the Windows key, type **environment variables** and open **Edit the system environment variables.**
2. Click **Environment Variables...,** select **Path** in the upper list and click **Edit...**
3. Click **New,** type the path of the `bin` folder (for example `C:\ffmpeg\bin`) and click **OK** in every window.

**macOS.** The Node.js and Python websites have installers (`.pkg` files) that put both on PATH by themselves. For FFmpeg, download a macOS build from the [FFmpeg website,](https://ffmpeg.org/download.html) unpack it and move the `ffmpeg` file into `/usr/local/bin` (the command `sudo mv ffmpeg /usr/local/bin/` in Terminal does it). If macOS blocks it the first time because it comes from an unidentified developer, allow it in **System Settings** → **Privacy & Security.**

**Linux.** [nvm](https://github.com/nvm-sh/nvm) installs any version of Node.js without admin rights (`nvm install --lts`), and Python 3.14 comes from [python.org](https://www.python.org/downloads) or, on Ubuntu, from the [deadsnakes PPA.](https://launchpad.net/~deadsnakes/+archive/ubuntu/ppa) For FFmpeg, the static builds linked from the [FFmpeg website](https://ffmpeg.org/download.html) work on any distribution: unpack one and move the `ffmpeg` file into `/usr/local/bin`.

</details>

Then open a **new** terminal window and type these one at a time. Each should print a version number:

```
node -v
npm -v
python --version
pip --version
ffmpeg -version
```

On macOS and Linux, Python and pip are often called `python3` and `pip3`: use those in this guide's commands. WerZatSong finds `python3` by itself.

![The version checks for Rust, Node.js, Python and FFmpeg](images/programs.png)

If one of them says *"is not recognized as an internal or external command"* (Windows) or *"command not found"* (macOS and Linux), the system can't find that program, because it isn't on its PATH. Install it again and open a new terminal window.

### 2. Download and install WerZatSong

1. On this page, click the green **<> Code** button → **Download ZIP,** and unzip it to any folder (for example `C:\WerZatSong-main` on Windows or `~/WerZatSong-main` on macOS and Linux). *(With Git, `git clone https://github.com/Nel80s/WerZatSong.git` downloads it as a Git folder, which [updates](#updating-werzatsong) with Git.)*
2. Open a terminal in that folder. On Windows, open the folder in File Explorer, click the address bar at the top, type `cmd` and press Enter. On macOS and Linux, type `cd` followed by the folder's path in Terminal. All the commands from here on are typed there.
3. Type these one at a time:

   ```
   npm install
   pip install -r requirements.txt
   ```

<details>
<summary><b>One of the <code>pip install</code> commands failed?</b></summary>

<br>

It is usually one of these:

**An error that mentions Rust.** A Python package has no ready-made version for this computer and has to be built, which takes Rust. An old pip can also cause it, so type `python -m pip install --upgrade pip` and try again first. If the error stays, install Rust as shown in *Installing them by hand* in [step 1](#1-install-the-programs-werzatsong-needs), check it with `rustc --version` in a new terminal window, and type the `pip install` commands again.

![The error when Rust is missing](images/rust-error.png)

**An error that mentions a C or C++ compiler, Microsoft Visual C++ or build tools.** A Python package has to be built here too, which takes the C++ build tools. Install them as shown in *Installing them by hand* in [step 1](#1-install-the-programs-werzatsong-needs), restart the computer on Windows, and type the `pip install` commands again.

![The error when the C++ build tools are missing](images/shazam-error.png)

**An error that mentions isal.** isal only makes Audfprint load database files faster, and WerZatSong works without it: put a `#` before `isal` in `requirements.txt` and type `pip install -r requirements.txt` again.

**An error that mentions "externally-managed-environment"** (macOS with Homebrew's Python, recent Linux). Python doesn't install packages for the whole system there, so they go into a virtual environment inside the WerZatSong folder instead:

```
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

After the [first start,](#4-first-start) write the full path of `.venv/bin/python` as `PYTHON_COMMAND` in the [settings file](#the-settings-file-env) (for example `/Users/name/WerZatSong-main/.venv/bin/python`), so WerZatSong uses it.

</details>

### 3. (Optional) Get a Discord webhook and the API keys

This step can be skipped. Audfprint and Shazam need no API key, and without a webhook nothing is posted on Discord: the results are still saved in the `logs` folder (see [Running without a webhook or an API key](#running-without-a-webhook-or-an-api-key)).

**A Discord webhook** is a private address that lets WerZatSong post in one channel of a server:

1. In Discord, create a server if there isn't one already (the **+** at the bottom of the server list).
2. Next to a text channel, click the gear icon (**Edit Channel**) → **Integrations** → **Webhooks** → **New Webhook.**
3. Click the new webhook, then **Copy Webhook URL.**

**An Audiotag key** (only for the Audiotag mode): create a free account at [audiotag.info,](https://audiotag.info) open the [user section](https://user.audiotag.info) → **API keys** → **Create new API key,** and copy the key.

[The Audiotag mode](#the-audiotag-mode) explains how Audiotag counts the seconds it receives against the account, how much of each song is sent and how the requests are spaced out.

**An AcoustID key** (only for the MusicBrainz mode): create a free account at [acoustid.org,](https://acoustid.org) open [My Applications](https://acoustid.org/my-applications) → **Register a new application,** fill in the fields with anything, click **Register** and copy the **API key.**

### 4. First start

The first search sets WerZatSong up. Type **one** of these commands, depending on the keys set up in [step 3](#3-optional-get-a-discord-webhook-and-the-api-keys):

| Keys set up in step 3 | Command | WerZatSong asks for |
|---|---|---|
| Both | `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam` | the webhook URL, the Audiotag key and the AcoustID key |
| Only the Audiotag key | `node werzatsong.js --audfprint --audiotag --shazam` | the webhook URL and the Audiotag key |
| Only the AcoustID key | `node werzatsong.js --audfprint --musicbrainz --shazam` | the webhook URL and the AcoustID key |
| None | `node werzatsong.js --audfprint --shazam --no-discord` | nothing |

**To use WerZatSong without the Discord webhook, press Enter when it asks for one: the results of that search are saved only in the `logs` folder. With `--no-discord` in the command, or `NO_DISCORD=true` in the [settings file,](#the-settings-file-env) it isn't asked for at all.**

WerZatSong creates the folders it needs (`input`, `database`, `logs` and a few working folders) and its [settings file,](#the-settings-file-env) then asks for what the command needs. To paste, press **Ctrl+V** or right-click in Command Prompt, **Cmd+V** in the macOS Terminal and **Ctrl+Shift+V** in most Linux terminals.

Anything pasted that isn't right is pointed out and asked for again, and WerZatSong names the option that goes on without it.

Then WerZatSong stops, since there is nothing to search yet: the `database` and `input` folders are still empty.

![The first start, asking for the webhook and keys](images/setup.png)

`node werzatsong.js --check` checks the setup at any time without searching: Node.js, Python and its packages, FFmpeg, the database, the webhook and keys in `.env` and the credits file. It changes nothing, not even `.env`, and ends by saying whether everything a search needs is ready.

![--check pointing out two problems](images/check.jpg)

### 5. Add the fingerprint database

Only the Audfprint mode needs it: `node werzatsong.js --shazam --no-discord` already searches with Shazam alone, without a database.

1. Download files or folders of the database from [wzs.cosine.club.](https://wzs.cosine.club) A good first one is `watzatsong.zip` (1.4 GB), with recordings people posted on WatZatSong to find out what they are.
2. **Unzip the ZIP files:** on Windows, right-click one and choose **Extract All.** WerZatSong only reads the `.pklz` files inside, not the ZIP itself.
3. Put the unzipped folders into the `database` folder. The folders inside them can stay as they are.

The whole database takes hundreds of gigabytes, and every search with Audfprint reads all of it, so it is much faster on an SSD than on an external or older hard drive. It doesn't have to be downloaded all at once: for many searches, a few PKLZ files of the right sources (the same genre, the same years) work just as well. File names usually say what a PKLZ file holds, and `--folder` searches a single folder of the database.

To keep the database somewhere else, like another drive, write that folder as `DATABASE_FOLDER` in `.env` (for example `DATABASE_FOLDER=D:\pklz`, `DATABASE_FOLDER=/Volumes/Drive/pklz` or `DATABASE_FOLDER=~/pklz`).

![The database folders inside the database folder](images/database.png)

![--folders listing the folders of the database that --folder takes](images/folders.jpg)

---

## Searching for songs

1. **Put the songs into the `input` folder:** up to **30 audio files** per search, in MP3, FLAC, WAV, M4A, AAC, OGG, Opus, WMA or AIFF. Files under 5 seconds may not be searched properly, and simple file names, without rare symbols, work best.

   WerZatSong searches audio files, not links: a song that is on YouTube or another website has to be saved as an audio file first.

   Songs in folders inside `input` are searched too, however deep, except for files and folders whose names start with a dot and folders named `searched`, where `--move-searched` puts the searched files.

   Audfprint also takes audfprint's own fingerprint files: `.afpt` files as they are, and `.afpk` peak files, which are turned into `.afpt` first. Only Audfprint searches them. Together with songs, they count toward the same 30 files, while a search of `.afpt` and `.afpk` files alone takes any number of them.

   `--no-song-limit`, or `NO_SONG_LIMIT=true` in `.env` for every search, takes away the limit in a search with Audfprint alone, for songs, `.afpt` and `.afpk` files together (see [Speeding up Audfprint](#speeding-up-audfprint)).

   `--input <folder>` searches the songs of another folder instead, and `INPUT_FOLDER` in `.env` changes the folder of every search without it.

2. **Start the search** with the modes wanted, for example all four:

   ```
   node werzatsong.js --audfprint --audiotag --musicbrainz --shazam
   ```

   The modes can also be set once in the [settings file,](#the-settings-file-env) for example `AUDFPRINT=true` and `SHAZAM=true`, and then `node werzatsong.js` alone starts them. A mode typed in the command runs too, and `--shazam false` leaves Shazam out of that search.

3. **Wait for "Execution complete!"** The online modes post as soon as they find something, while Audfprint takes the longest and posts at the end.

4. **Empty the `input` folder** before the next batch: WerZatSong leaves the files there, and the next search would search them again. `--move-searched` does it at the end of the search (see [Moving the searched files](#moving-the-searched-files)).

> [!NOTE]
> On Windows, clicking inside the Command Prompt window while WerZatSong works pauses it while text is selected: if it seems stuck, press **Esc.** Selecting text in the macOS and Linux terminals doesn't pause it.

### Moving the searched files

`--move-searched` moves the files of a search into another folder when the whole search has ended, so the input folder is ready for the next batch. Files are moved only then, even when the modes they wait for finish earlier. A file is moved when it has an answer, a match or no match, from each mode it waits for:

| Words | The files wait for |
|---|---|
| none (the default) | Audfprint, or every mode of the command when Audfprint isn't one of them |
| `all` | every mode of the command, even with other words |
| `with-audfprint`, `with-audiotag`, `with-musicbrainz`, `with-shazam` | each mode named, one or more |

The words go before the folder, after it or on both sides, and capital letters don't matter in them:

```
node werzatsong.js --audfprint --shazam --move-searched with-shazam "D:/Lostwave/searched"
node werzatsong.js --audfprint --audiotag --shazam --move-searched "D:/Lostwave/searched" with-audiotag with-shazam
```

- Without a folder, the files go into a new folder inside `searched`, in the input folder, named like the search's results folder in `logs`.
- Files keep their folders, and folders the move leaves empty are removed.
- A relative folder starts from the folder the command is typed in. The folder's name is used as written, capital letters included.
- A file stays in the input folder when a mode it waits for ends in an error on it, or stops before reaching it. The end of the search lists the files that stay. For Audfprint, the answer comes when it finishes, so a database file that fails doesn't keep the files back.
- `all`, and no word, wait only for the modes that run: one left out at the start, like Audiotag with no key, isn't waited for. A mode named with a `with-` word is waited for even then. A `with-` word for a mode that isn't in the command gets a warning and is ignored.
- An Audfprint fingerprint or peak file (`.afpt` or `.afpk`), which only Audfprint searches, moves when the files wait for Audfprint, and stays otherwise.
- A folder named like a word is written `./with-shazam` (`.\with-shazam` on Windows), or with the word typed twice: `--move-searched with-shazam with-shazam` moves the files Shazam answered into a folder named `with-shazam`.
- A `with-` word in the middle of the folder name is part of the name. A word one character off, like `with-shazm`, `with_shazam` or `withshazam`, is taken as part of the folder too. Both get a warning.
- Before the search, the terminal says which modes the files wait for and where they go. A file already there is never replaced: the one moved gets a number, like `song (2).flac`. A folder that can't be created or written to stops WerZatSong before the search starts.
- A search that stops, because of a crash or Ctrl+C, moves nothing. [`--resume`](#continuing-a-stopped-search---resume) moves the files at its end.

`MOVE_SEARCHED` in the [settings file](#the-settings-file-env) moves the files of every search without `--move-searched`. `MOVE_SEARCHED=true` does what `--move-searched` alone does, and any other value holds its words and folder, like `MOVE_SEARCHED=with-shazam D:\Lostwave\searched`. A relative folder there starts from the WerZatSong folder. `--move-searched false` moves nothing in one search.

### Languages

Everything WerZatSong shows and writes can be in English, French, Italian or Portuguese (Brazilian). Add `--language` (or `-l`) with one of these:

| Language | `--language` |
|---|---|
| English (the default) | `English` or `en` |
| French | `Français`, `French` or `fr` |
| Italian | `Italiano`, `Italian` or `it` |
| Portuguese | `Português`, `Portuguese` or `pt` |

Capital letters and accents don't matter, so `--language portugues` works too:

```
node werzatsong.js --audfprint --language Italiano
```

A language WerZatSong doesn't have gets a note, and the search carries on in English.

To use a language every time, write it in the [settings file](#the-settings-file-env) as `LANGUAGE=Italiano` or `LANGUAGE=it`. `--language` still decides for the command it's in.

To translate WerZatSong into another language, or to improve a translation, see [**TRANSLATION_GUIDE.md.**](localizations/TRANSLATION_GUIDE.md) A new translation file works as soon as it's in the `localizations` folder.

### Running without a webhook or an API key

Every time it starts, WerZatSong asks for what it's missing:

- the Discord webhook, when `.env` has none and the command has no `--webhook-link` (Enter goes on without Discord until the next start);
- an API key, when its mode is in the command, `.env` has none and the command has no `--audiotag-key` or `--musicbrainz-key`.

Two options change this:

- **`--no-discord`** posts nothing on Discord, even when `.env` has a webhook, and doesn't ask for one. The results are still saved in `logs`. Two words post only some of the messages, and need the webhook: `--no-discord keep-match` posts only the "match found" messages, and `--no-discord keep-nomatch` only the "no match found" ones. With either, the note about database files that couldn't be searched is still sent. `--no-discord all` is the same as `--no-discord` alone. `NO_DISCORD` in `.env` does the same for every command, with `true`, `keep-match` or `keep-nomatch`, and `--no-discord false` posts every message in one command.

- **`--no-prompt`** never stops to ask anything, for searches nobody is watching, like scripts or scheduled tasks. WerZatSong uses what `.env` has, and the webhook or keys of `--webhook-link`, `--audiotag-key` and `--musicbrainz-key` when the command has them. Without a webhook, nothing is posted on Discord, and WerZatSong says so when it starts. Without the Audiotag or AcoustID key, that search doesn't run and gets a warning, while the others run as usual. If none of the chosen modes is left, WerZatSong stops. `NO_PROMPT=true` in `.env` does the same for every command, and `--no-prompt false` asks as usual in one command.

For example, with an empty `.env`, this runs Audfprint and Shazam, skips MusicBrainz and Audiotag, and posts nothing on Discord:

```
node werzatsong.js --audfprint --musicbrainz --audiotag --shazam --no-prompt
```

To add the webhook or a key later, start WerZatSong once without these options and paste it when asked, or write it in [`.env`](#the-settings-file-env) directly.

### Several API keys

`AUDIOTAG_KEY` and `ACOUSTID_KEY` in `.env` each take one key or several, separated by commas: `ACOUSTID_KEY=key1,key2,key3`. When WerZatSong asks for a key, several can be pasted the same way. Each mode uses one key at a time, starting with the first, and keeps it while it works.

<details>
<summary><b>How the keys are used</b></summary>

<br>

- When a key fails, because of a server error, a busy server or no answer in time, that song is searched again with the next key. When every key fails one after the other on the same song, the mode goes on with the next song, starting again from the first key.
- A key Audiotag or AcoustID doesn't accept, like the key of an Audiotag account with no credit left, is left out until the search ends. When no key is left, that mode stops and the others carry on.
- An error about the song itself isn't tried with another key: a file Audiotag can't read or finds too short, or an AcoustID request turned down for what it asked, such as a fingerprint it can't read.
- With a single key, an AcoustID request that gets no answer, or that AcoustID turns down because its server failed, is unavailable or got too many requests, is sent again up to twice, 3 seconds apart.
- A value that isn't a key gets a warning and is left out. The messages show only the last 4 characters of each key.

</details>

### API keys for one run

`--audiotag-key` and `--musicbrainz-key` add keys for a single command, as `--webhook-link` does for the webhook. These keys aren't saved, and they come first: the search starts with them and moves on to the keys in `.env` when they fail. With them, WerZatSong doesn't ask for a key, even when `.env` has none:

```
node werzatsong.js --audiotag --musicbrainz --audiotag-key 0123456789abcdef0123456789abcdef --musicbrainz-key "AbCdE12345, FgHiJ67890"
```

- Each option takes one key or several, separated by commas, with or without quotes, checked and used as described in [Several API keys](#several-api-keys).

### Webhook, name and picture

The Discord messages are posted to the webhook in `.env`, under the name WerZatSong and with its picture. Each of the three can be changed in the [settings file,](#the-settings-file-env) or for a single command with an option, which takes the place of the setting:

| What it changes | Setting in `.env` | Option for one command |
|---|---|---|
| The webhook the messages are posted to | `WEBHOOK_URL` | `--webhook-link` |
| The name they are posted under, from 1 to 80 characters | `WEBHOOK_NAME` | `--webhook-name` |
| The picture next to them, as a link to an image on Discord's servers | `WEBHOOK_AVATAR` | `--webhook-avatar` |

An empty `WEBHOOK_NAME` or `WEBHOOK_AVATAR` stands for WerZatSong's own name or picture. The link after `--webhook-link` isn't saved, and with it WerZatSong doesn't ask for a webhook, even when `.env` has none. A name with spaces can be written with or without quotes:

```
node werzatsong.js --audfprint --webhook-link "https://discord.com/api/webhooks/..." --webhook-name "Night Shift"
```

**Getting a picture link**

Discord only shows a picture in `.webp` format whose link begins with `https://cdn.discordapp.com/icons/`, `https://cdn.discordapp.com/app-icons/` or `https://cdn.discordapp.com/avatars/`: the links of server icons, application icons and profile pictures. WerZatSong first leaves out everything from a `?` or a `#` on, such as a size, and changes `.png`, `.jpg` or `.jpeg` at the end to `.webp`. Then it takes the link only if it ends in `.webp`. To get one for any image:

1. At [discord.com/developers/applications,](https://discord.com/developers/applications) create an application with **New Application** and upload the image as its **App Icon.**
2. Right-click the icon on that page and copy the image address (**Copy image address** or a similar item, depending on the browser).

A `--webhook-link` that isn't a Discord webhook link gets a warning, and nothing is posted: the webhook in `.env` isn't used in its place, so no message goes to another channel.

### The Audiotag mode

Audiotag counts the seconds of audio it receives against the account.

**What is sent for each song**

| What it does | Default | Setting in `.env` |
|---|---|---|
| How many seconds of each song, from the start, go to Audiotag | 180 | `AUDIOTAG_SECONDS` (15 to 180) |
| A song shorter than this many seconds is played over until it lasts that long, since Audiotag turns down very short audio | 15 | `AUDIOTAG_MIN_SECONDS` (5 to 60) |

Fewer seconds make the free seconds of the account last for more songs, but give Audiotag less of the song to recognize.

Audiotag takes files up to 2 MB, so an MP3 under that size is sent as it is. A larger MP3, or a song in another format, is sent as an 8 kHz mono copy in FLAC, which compresses without loss: 8 kHz mono is the format Audiotag's engine works with. The copy holds as many of those seconds as fit.

**Waits between songs**

So that Audiotag's server isn't asked too often from one computer, WerZatSong spaces the requests out:

| What it does | Default | Settings in `.env` |
|---|---|---|
| Before each song after the first, it waits a random number of seconds between these two | 10 and 30 | `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX` (0 to 300; both at 0 for no wait) |
| Every time this many songs have been searched with the same key, it pauses for this many seconds | 100 songs, 300 seconds | `AUDIOTAG_PAUSE_AFTER` (0 to 1000; 0 for no pause), `AUDIOTAG_PAUSE_SECONDS` (60 to 3600) |

The songs are counted across searches, in `logs/_audiotag_usage.json`, where each key is stored only as a hash.

**Changing the settings**

Each setting goes in the [settings file](#the-settings-file-env), for example `AUDIOTAG_SECONDS=60`. For a single command, each one also has an option with the same name in lower case and with dashes, which takes the place of the setting: `--audiotag-seconds 60` (see [All options](#all-options)). A value that can't be used, such as one out of range, is reported when it would be used, and the next one in line takes its place: the value in `.env`, then the default.

**Errors**

Keys that fail, or that Audiotag doesn't accept, are handled as described in [Several API keys](#several-api-keys). A song that ends in an error gets no "no match found" message on Discord.

### The Shazam mode

Shazam can answer a single part of a song with a confident match for the wrong song. So WerZatSong sends it parts of 12 seconds spread over the song, from the middle outwards, and a song counts as found when two parts give the same song at places in it that line up. A song shorter than 24 seconds has no room for two parts side by side, so there one part is enough. The search of a song stops as soon as it counts as found. A song of 24 seconds or more found by only one part goes in the result file, but isn't posted.

Next to the song, WerZatSong shows a YouTube video when Shazam has one, to compare the two by ear. The video is looked up by the names of the song and the artist, so it can be another version or, with a common title such as "Untitled", another song altogether. It says nothing about whether the match is right.

**How many parts are sent**

| What it does | Default | Setting in `.env` |
|---|---|---|
| How many parts of each song go to Shazam at most | As many as it takes to cover the song, at most 30 | `SHAZAM_MAX_WINDOWS` (1 to 100) |
| After how many parts with no match at all the song is taken as one Shazam doesn't know | Half of the parts that cover the song, rounded up, at least 5 and at most 15 | `SHAZAM_GIVE_UP_AFTER` (1 to 100) |

The parts that cover a song are one for every 12 seconds, and one more for a last stretch shorter than that: 30 parts cover 6 minutes. They are spread evenly over the song, so they can overlap: a song of 19 seconds is sent as its first 12 seconds and its last 12. A song of 12 seconds or less is sent whole, as one part, and a song longer than 6 minutes gets 30 parts with gaps between them. With the defaults:

| Length of the song | Parts at most | Parts tried when none of them matches anything |
|---|---|---|
| 12 seconds or less | 1 | 1 |
| 24 seconds | 2 | 2 |
| 1 minute | 5 | 5 |
| 2 minutes | 10 | 5 |
| 3 minutes | 15 | 8 |
| 4 minutes | 20 | 10 |
| 5 minutes | 25 | 13 |
| 6 minutes or more | 30 | 15 |

**Waits between parts**

Shazam limits the requests when it gets more than a few parts close together. So WerZatSong sends it at most 3 parts in any 60 seconds, at least 2 seconds apart, counting the parts sent just before, by earlier searches too. At that pace, 15 parts take at least 4 minutes, and 30 parts at least 9.

**Changing the settings**

Each setting goes in the [settings file](#the-settings-file-env), for example `SHAZAM_MAX_WINDOWS=10`. For a single command, each one also has an option with the same name in lower case and with dashes, which takes the place of the setting: `--shazam-max-windows 10` (see [All options](#all-options)). A value that can't be used, such as one out of range, is reported when it would be used, and the next one in line takes its place: the value in `.env`, then the default.

<details>
<summary><b>When Shazam limits the requests or doesn't answer</b></summary>

<br>

When Shazam limits the requests from the computer (HTTP 429), can't be reached or gives no answer within 30 seconds, WerZatSong waits and asks about the same part again, after pauses of 60, 120 and 300 seconds. Each limit also makes the 60 seconds of the pace above 30 seconds longer, up to 180, until the search ends. If it still fails after the last pause, the song gets no result and the Shazam mode stops, while the other modes carry on.

</details>

---

## Understanding the results

For every song, each mode posts one message to Discord: what it found, or "no match found". In a search of more than 30 files, Audfprint posts one message for the whole search instead (see [Audfprint on Discord](#audfprint-on-discord)). The results posted on Discord are the most reliable ones, the least likely to be false positives.

Every search also gets its own folder inside `logs`, named after the date and time it started (for example `logs/2026-11-25_14-03-51`). Every mode that finds something writes one text file per song there, false positives included, and each search writes three files for the whole search, named after the same date and time:

| File | What it holds |
|---|---|
| `<file name>.musicbrainz.txt` | One line per match, with its score and the AcoustID track link |
| `<file name>.audiotag.txt` | The match as Audiotag sends it |
| `<file name>.shazam.txt` | The song Shazam found, with its Shazam link and, when there is one, a YouTube video |
| `<file name>.audfprint.txt` | Every candidate, the ones with the most aligned hashes first (see [How an Audfprint entry reads](#how-an-audfprint-entry-reads)) |
| `!summary_<date and time>.txt` | The matches of every mode and a legend of the Audfprint columns (see [The files of the whole search](#the-files-of-the-whole-search)) |
| `!summary_high_matches_<date and time>.txt` | Every Audfprint match, as a table |
| `!summary_low_matches_<date and time>.txt` | Every borderline Audfprint candidate, as a table |

![Entries of an Audfprint result file](images/results.jpg)

### Activity logs

The MusicBrainz, Audiotag and Shazam modes also write two logs each in the same folder, match or not: an activity log with a line for each song, and a debug log with every answer from the service as it came. The API keys only show as their last 4 characters in them.

| Mode | Activity log (a line for each song) | Debug log (every answer as it came) |
|---|---|---|
| MusicBrainz | `_musicbrainz_activity.jsonl`, with the matches, the tracks that scored under 60% and how many AcoustID requests got no answer | `_musicbrainz_debug.jsonl` |
| Audiotag | `_audiotag_activity.jsonl`, with what Audiotag answered, the match or the error, how many seconds it got, and the format and size of the file sent | `_audiotag_debug.jsonl` |
| Shazam | `_shazam_activity.jsonl`, with the length of the song, the two limits it was searched with and what every part that was tried got | `_shazam_debug.jsonl` |

### Audfprint labels

| Label | Meaning | Posted to Discord |
|---|---|---|
| **VERY STRONG** | Almost certainly the same recording | Yes |
| **STRONG** | Very likely the same recording | Yes |
| **PROBABLE** | Likely, but worth listening to | Yes |
| **BORDERLINE** | Worth checking by hand | No, it goes into `!summary_low_matches` |
| **NO MATCH** | Below every threshold, listed for completeness | No, it is only in the song's file |

The first three labels come from three ladders, each a way of judging a match, and when more than one gives a label, the highest counts:

- **By share:** each step asks for a number of aligned hashes and a share of the raw ones (cons%), and the fewer the hashes, the higher the share has to be. Nothing under 2% counts.
- **By chance:** unrelated files line up some hashes too, about 3 + 0.35 × √raw of them. The more times a match goes over that number, the stronger it is, but a match with few aligned hashes can't get the highest labels this way.
- **By separation:** a true match usually lines up in one place, while a chance match lines up about as well in several. The more aligned hashes a match has than the pair's next-best place, the stronger it is.

What gets none of the three is BORDERLINE when it is still at least 1.5 times over chance, or when it has at least 6 aligned hashes that are at least half of the raw ones.

`--ladder` picks the ladders of one command: `all`, or one or more of `share`, `chance` and `separation` (Ladder A, B and C in `!summary`), such as `--ladder share, separation`. `LADDER` in `.env` does the same for every search. A match only a ladder left out would label is BORDERLINE or NO MATCH, by the rule above. `legacy` gives the labels of version 3.2.0: the ladder by share alone, and BORDERLINE for a match it doesn't label that has at least 10 aligned hashes at 2% or more, or at least 65 under 2%. Mixed with `chance` or `separation`, such as `--ladder legacy, chance`, those add their labels, and what none of them labels follows this BORDERLINE rule.

<details>
<summary><b>The exact thresholds</b></summary>

<br>

By share, the first step a match reaches gives its label:

| Aligned hashes | cons% | Label |
|---|---|---|
| 65 or more | 2 or more | VERY STRONG |
| 45 or more | 2 or more | STRONG |
| 40 or more | 3 or more | STRONG |
| 25 or more | 5 or more | PROBABLE |
| 20 or more | 6 or more | PROBABLE |
| 17 or more | 7 or more | PROBABLE |
| 15 or more | 8 or more | PROBABLE |
| 13 or more | 10 or more | PROBABLE |

By chance, the times over chance are aligned ÷ (3 + 0.35 × √raw), where the part in brackets is never more than raw and never less than 1:

| Times over chance | Label | Aligned hashes it needs |
|---|---|---|
| 8 or more | VERY STRONG | 65 |
| 4 or more | STRONG | 40 |
| 2.5 or more | PROBABLE | 13 |

A match with fewer aligned hashes than its label needs gets the highest label they reach, and BORDERLINE under 13.

By separation, the gap is the aligned hashes minus those of the pair's next-best place, at least 5 time steps (about 0.12 s) from the match:

| Gap | Label |
|---|---|
| 14 or more | VERY STRONG |
| 12 or more | STRONG |
| 11 or more | PROBABLE |

</details>

### How an Audfprint entry reads

Each entry in an Audfprint file takes three lines:

```
[VERY STRONG] 59 aligned / 61 raw (96.72%) | x1 | #0 | example-pack-vol-12.pklz | offset 31.27s
Some Song.mp3 (files/@channel/Some Song.mp3)
Credits: fingerprinted by Person #1 (sheet) | suggested by Person #2 (sheet)
```

The first line describes the match:

| Field | Meaning |
|---|---|
| **LABEL** | How likely the match is (see the table above). |
| **aligned** | The matching hashes that line up in time. This is the main evidence, but unrelated songs line up some by chance too, and more of them the higher **raw** is, so go by the label. |
| **raw** | All the hashes the searched file and the match have in common, lined up or not. |
| **cons%** | Aligned divided by raw. Unrelated files only reach a high share when raw is small, and the labels allow for that. |
| **hits** | How many times the two files were found to line up. |
| **rank** | Where the match came in Audfprint's first ranking. It's useful context, not a measure of confidence. |
| **pklz file** | The PKLZ file the match came from. |
| **offset** | Where the searched file lines up with the match, in seconds. Negative means the searched file starts earlier. |

The second line is the matched song, with the path it had when it was fingerprinted, and the third line gives the [credits.](#pklz-credits)

`--log compact`, or `LOG_STYLE=compact` in `.env`, puts each entry on one line instead, with the same fields in a shorter form:

```
[VERY STRONG] [59/61 | 96.72% | x1 | #0 | 31.27s | example-pack-vol-12.pklz]: Some Song.mp3 | files/@channel/Some Song.mp3 | Credits: fingerprinted by Person #1 (sheet); suggested by Person #2 (sheet)
```

The layout counts for the song files, `!summary` and the Discord messages. In the compact layout the song files have no legend, and the one in `!summary` explains the line.

### After a match

Audfprint shows the name the matched file had when it was fingerprinted. Often it holds the artist and the title, but some sources name their files by number:

| Name | What it is | Where to look |
|---|---|---|
| `WZS708014-solved.mp3` | A post on [WatZatSong](https://www.watzatsong.com), where people ask what a song is. `708014` is the number of the post, and `-solved` means that it got an answer | `https://www.watzatsong.com/en/name-that-tune/708014.html`, with the number of the match in place of `708014` |

A match says that the recording is the same, not that its name is right. Lostwave songs are often uploaded under a nickname, and Shazam then answers with that nickname, so it's worth looking the name up before calling a song solved.

### The files of the whole search

`!summary` holds, in this order:

1. The settings the search ran with, and the thresholds of the labels.
2. A legend that explains every column of the Audfprint entries.
3. What the other modes found, song by song.
4. The Audfprint matches, VERY STRONG, STRONG or PROBABLE, each with its credits.
5. The coverage: the database files that couldn't be searched, the songs with no candidate at all, and the songs that have candidates, but none VERY STRONG, STRONG or PROBABLE.

`--summary-order`, or `SUMMARY_ORDER` in `.env`, sets the order of the Audfprint matches:

| Order | How the matches are listed |
|---|---|
| `song` (the default) | Song by song, by name, with the matches of each song under its name |
| `strongest` | All in one list, the most aligned hashes first, each with the name of its song |

The two tables are tab-separated text for Excel and other spreadsheet programs: `!summary_high_matches` lists every match, and `!summary_low_matches` every BORDERLINE candidate, one row each, with the credits in the last column. Their numbers have a decimal comma. Next to the label, `ladder_a`, `ladder_b` and `ladder_c` show the label each ladder gives on its own, also for a ladder that `--ladder` leaves out.

Every match and every borderline candidate of the search is in these files, so the song files of a large search can be deleted once these are kept.

At the end of the search, the terminal lists the songs whose best candidate is VERY STRONG or STRONG, then counts the songs whose best candidate is weaker and those with no candidate at all.

### Audfprint on Discord

`--webhook-style`, or `WEBHOOK_STYLE` in `.env`, sets how the Audfprint results reach Discord:

| Style | What is posted |
|---|---|
| `songs` | A message for each song: what it found, or "no match found" |
| `summary` | One message when the search ends, with the best match of each song and `!summary` attached |

Without either, a search of up to 30 files uses `songs`, and a larger one `summary`. The other modes post a message for each song in both styles.

The `summary` message says how many songs have a match, then gives the best match of each one in two lines, the most aligned hashes first, as many as fit in the message. A `!summary` bigger than 8 MiB is sent in parts, one message each. With `--no-discord keep-match` the message is only sent when there is a match, and with `--no-discord keep-nomatch` only when there is none.

---

## PKLZ credits

PKLZ files are made by people from the community, and it takes a lot of work. Finding good sources to suggest isn't straightforward either. Every Audfprint entry ends with the credits:

- **fingerprinted by** → who made the PKLZ file: whoever claimed the source on the [Lostwave Fingerprints sheet.](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) When a row names several people who each made their own files, each file only gets the one who made it. When the sheet doesn't say, the name of the file or of its folder can tell.

- **possibly fingerprinted by** → only a guess, used when nothing sure is known.

- **suggested by** → who suggested the source, when the sheet says it for sure.

- **scraped by** → for a ReverbNation PKLZ file, who downloaded its songs from ReverbNation, in place of *suggested by*. Each ReverbNation row of the sheet names who claimed a range of ReverbNation IDs, and a song's ID is its file name, like `7002397.mp3`: the row whose range holds the ID gives the names, otherwise the row of the PKLZ file. Who fingerprinted these files comes from the song path, which holds the folder of whoever made them, instead of the sheet.

- **no credits known for this pklz** → nothing says who made the file or who suggested its source.

Whatever nobody is known for is left out, so `Credits: fingerprinted by Person #1 (sheet)` means it isn't known for sure who suggested that source. The result files also link to the sheet, so any credit can be double-checked there.

### Where each credit comes from

Each part of the line ends with where it comes from. The Lostwave Fingerprints sheet is the main source, used alongside experimental guesses from the others. `credits-overrides.tsv` comes before the sheet, and a package's credit file comes before all of them.

| Ending | Where it comes from |
|---|---|
| `(credit file)` | The credit file that came with the package |
| `(credits-overrides.tsv)` | The `credits-overrides.tsv` file on this computer |
| `(sheet)` | The Lostwave Fingerprints sheet |
| `(wzs.cosine.club)` | A person's own folder on wzs.cosine.club |
| `(built-in list)` | The lists of PKLZ files that come with WerZatSong |
| `(file name)` | The name of the PKLZ file |
| `(database folder)` | The folder the PKLZ file is in, inside `database` |
| `(song path)` | The path the matched song had when it was fingerprinted |

### Credit files

A package of PKLZ files can come with a credit file, a small `.wzsc` file next to the PKLZ files that says who fingerprinted them and who suggested their source, for the whole package or for single files. WerZatSong reads every credit file in the `database` folder:

- The names for the whole package cover every PKLZ file in the credit file's folder and in the folders inside it.
- Each file it lists is also found by its checksum anywhere in the `database` folder, so renaming a file or moving the credit file elsewhere changes nothing.
- Whatever a credit file doesn't say, such as who suggested a source, still comes from the sheet when the sheet says it for sure.
- When credit files at several levels of the `database` folder cover the same PKLZ file, the one nearest to it comes first.

To make the credit file for a package, type `npm run credits:file -- <folder> --fingerprinted-by <name>`, and add `--suggested-by <name>` for who suggested the source. Either one is enough, and both can be repeated for several people.

The command lists every PKLZ file in the folder and in the folders inside it, with its size and checksum, and saves the credit file as `<folder name>.wzsc` in that folder. `--output` saves it somewhere else: into a folder, or as a file, which gets `.wzsc` added when its name doesn't end in it. A credit file saved outside the package's folder writes the names on each PKLZ file it lists, so it covers those files and not the others around them.

[**WZSC File Creator**](https://github.com/LostwaveItalia/WZSCFileCreator) makes credit files too, without WerZatSong: step by step, with names for single files picked by number or pattern or typed into a spreadsheet, and with a check of what each PKLZ file gets.

### Updating the credits

The credits come with WerZatSong, in `resources/credits/pklz-credits.tsv`. That file is brought up to date with the sheet every hour, so updating WerZatSong brings the newest credits too. A search never downloads anything, and when some credits are missing, WerZatSong says so at the end.

To get what the sheet says right now, double-click **`update-credits.cmd`** on Windows, or type **`sh update-credits.sh`** on macOS and Linux (`npm run credits:update` works everywhere). It reads the sheet, looks up the PKLZ files in the `database` folder by their names, and fills in the missing credits in the earlier result files in `logs`, in whatever language they were written. Names already there are never changed.

`-- --save <file>` keeps a copy of the sheet, and `-- --logs <folder>` or `-- --database <folder>` use other folders (with the credit files of that database).

To fix or add a credit on one computer only, create **`credits-overrides.tsv`** in the WerZatSong folder, with one line per PKLZ file: its name, then who fingerprinted it, who claimed it and who suggested it, separated by tabs (several names separated by `, `).

To add credits for everyone, fill in the sheet: the claimed by, suggested by and PKLZ filename columns are all WerZatSong needs.

### When the sheet changes

| Change | What happens |
|---|---|
| A new row | It's added. |
| An edited row | What it says now replaces what it said before. A cell that was emptied keeps the name it had. |
| A deleted row | It's still known. Every row the sheet has ever had is kept in the credits file, so a row taken off the sheet takes no credits with it. |
| Rows, tabs or columns moved around | Nothing changes. A row is known by what it is about (its YouTube channel ID, otherwise its URL, title, ID range or tag, and the kind of tab it is in), not by where it is, and columns are found by their headers. |
| The sheet emptied or deleted | Nothing is lost, for the same reason. |
| The sheet suddenly naming someone else for a lot of sources at once (more than 5% of its rows, or more than 200 when that's more), the way a damaged or vandalized sheet would | Nothing is changed, and the update says why. If the changes are right, type it again with `--force` (`npm run credits:update -- --force`). |

<details>
<summary><b>Keeping the credits up to date (for whoever maintains WerZatSong)</b></summary>

<br>

These work with `--language` too.

- **`.github/workflows/update-credits.yml`** → every hour, GitHub reads the sheet, runs `npm run credits:build` and commits `resources/credits/pklz-credits.tsv` when something changed. If the sheet names someone else for a lot of sources at once, the workflow fails. When those changes are right, start the workflow by hand from the **Actions** tab with *force* ticked.

- **`npm run credits:build`** → the same by hand. It looks every PKLZ file in the credits file up again and never takes anything out. `-- --sheet <file or link>` reads a downloaded copy of the sheet (`.xlsx`, its HTML export or `.csv` files) or another link. `-- --fresh --list <file> --list <file>` rebuilds the file from lists of PKLZ files (filetrees of database folders or one path per line, newest first), which have to include the contents of the archives some files come in, like the ReverbNation batches. `--report <file>` also writes where every credit came from. It ends with exit code 3 when the sheet can't be downloaded.

- **`npm run credits:report -- --database <folder>`** → lists the credits every PKLZ file in a folder would get, credit files in it included, and how each was found. `--tree <file>` reads the names from a list instead, and `--logs <folder>` goes through earlier result files.

The sheet's link is `CREDITS_SHEET` at the top of `utils/credits.js`. It's only ever read, so it has to stay shared with "Anyone with the link" as a viewer. The rules for names are in `utils/creditsRules.js`:

- `PEOPLE`: the name the credits show for each nickname.
- `FAMILIES`: the packs whose makers are known (add a pack there when someone says it's theirs).
- `SHEET_MAKERS`: the names on the sheet whose PKLZ files are all made by the same people, whoever claimed their rows.
- `NAMING_STYLES`: the file name styles only one person uses.
- `NAMED_MAKERS`: the ways of naming PKLZ files that tell who made them.
- `PATH_MAKERS`: the stored song paths that tell who made a PKLZ file.
- `OWN_FOLDERS`: the folders whose PKLZ files are all made by one person.
- `FOLDER_FAMILIES`: the folders that hold one person's PKLZ files, which only ever give *possibly.*

</details>

---

## All options

Options go after `node werzatsong.js`.

- `--help` (or `-h`) lists them all. With option names after it, with or without their dashes, it lists only those: `--help webhook-name audfprint`.
- `--version` (or `-v`) shows the version.
- `--help`, `--version`, `--update`, `--check` and `--folders` each do their job and stop, whatever else the command has, so no search starts. When a command has more than one of them, only the first one counts.

| Option | What it does | Default |
|---|---|---|
| `--audfprint` | Searches with the Audfprint mode. A search needs at least one of the four modes. | `AUDFPRINT` in `.env`, otherwise not used |
| `--audiotag` | Searches with the Audiotag mode. | `AUDIOTAG` in `.env`, otherwise not used |
| `--musicbrainz` | Searches with the MusicBrainz mode. | `MUSICBRAINZ` in `.env`, otherwise not used |
| `--shazam` | Searches with the Shazam mode. | `SHAZAM` in `.env`, otherwise not used |
| `--trim <seconds>` | Uses only the first part of each song, for example `--trim 60`, cut from the file without encoding it again. Long recordings are faster to search. `--trim 0` uses the whole song. | `TRIM` in `.env`, otherwise the whole song |
| `--input <folder>` | Searches the songs of another folder, for example `--input "D:/recordings"` or `--input ~/Music/unknown`. A relative path starts from the folder the command is typed in. | `INPUT_FOLDER` in `.env`, otherwise `input` |
| `--move-searched [words] [folder]` | When the search ends, moves the files that got an answer from the modes chosen with `all`, `with-audfprint`, `with-audiotag`, `with-musicbrainz` or `with-shazam`, into that folder or into a new folder inside `searched` in the input folder (see [Moving the searched files](#moving-the-searched-files)). | `MOVE_SEARCHED` in `.env`, otherwise no file is moved |
| `--language <language>`, `-l` | The language of everything WerZatSong shows and writes (see [Languages](#languages)). | `LANGUAGE` in `.env`, otherwise English |
| `--no-prompt` | Never stops to ask anything, in a search or an update (see [Running without a webhook or an API key](#running-without-a-webhook-or-an-api-key)). | `NO_PROMPT` in `.env`, otherwise it asks for what is missing |
| `--check` | Checks the setup (see [First start](#4-first-start)). | |
| `--update [word]`, `-u` | Updates WerZatSong. `from-fork`, `force` and `from-fork-force` change where from and what counts, and the two fork words can take another fork after them (see [Updating WerZatSong](#updating-werzatsong)). | the newest version |
| **Discord** | | |
| `--no-discord [all \| keep-match \| keep-nomatch]` | Posts nothing on Discord, or, if specified, only some of the messages (see [Running without a webhook or an API key](#running-without-a-webhook-or-an-api-key)). | `NO_DISCORD` in `.env`, otherwise every message is posted |
| `--webhook-link <link>` | Posts the Discord messages of this command to this webhook, which isn't saved (see [Webhook, name and picture](#webhook-name-and-picture)). | `WEBHOOK_URL` in `.env` |
| `--webhook-name <name>` | The name the Discord messages of this command are posted under, from 1 to 80 characters. | `WEBHOOK_NAME` in `.env`, otherwise WerZatSong |
| `--webhook-avatar <link>` | The picture next to the Discord messages of this command, as a link to an image on Discord's servers. | `WEBHOOK_AVATAR` in `.env`, otherwise WerZatSong's own |
| `--webhook-style <style>` | How the Audfprint results reach Discord: `songs` or `summary` (see [Audfprint on Discord](#audfprint-on-discord)). | `WEBHOOK_STYLE` in `.env`, otherwise `songs` up to 30 files and `summary` above |
| **Audfprint** | | |
| `--folders` | Lists the folders of the database that `--folder` takes, each with the number of PKLZ files a search of it goes through. | |
| `--folder <folder>` | Searches only one folder inside `database`, for example `--folder "indie-rock"`. Its path is written from the `database` folder (`--folder "genres/indie-rock"`, with `/` or `\`), or just its name when only one folder has it. Upper and lower case don't matter. | `FOLDER` in `.env`, otherwise the whole database |
| `--threads <number>` | How many database files are searched at the same time, from 1 to the computer's processor threads. Fewer are used when memory is short (see `MEMORY_KEPT_FREE_GB`). | `THREADS` in `.env`, otherwise the processor threads minus those other programs keep busy when the search starts, leaving them at least 2 |
| `--shifts <1-8>` | How carefully the songs are fingerprinted. Higher finds more but is slower, and `--shifts 2` searches more quickly. | `SHIFTS` in `.env`, otherwise 4 |
| `--shard-timeout <minutes>` | How long one database file may take before it is stopped and reported as failed. | `SHARD_TIMEOUT` in `.env`, otherwise 15, or no limit in a search of more than 30 files or of `.afpt` and `.afpk` files alone |
| `--no-song-limit` | Lets a search with Audfprint alone take any number of songs, `.afpt` and `.afpk` files (see [Searching for songs](#searching-for-songs)). | `NO_SONG_LIMIT` in `.env`, otherwise at most 30 files |
| `--log <layout>` | The layout of each Audfprint match: `verbose` or `compact` (see [How an Audfprint entry reads](#how-an-audfprint-entry-reads)). | `LOG_STYLE` in `.env`, otherwise `verbose` |
| `--summary-order <order>` | The order of the Audfprint matches in `!summary`: `song` or `strongest` (see [The files of the whole search](#the-files-of-the-whole-search)). | `SUMMARY_ORDER` in `.env`, otherwise `song` |
| `--ladder <ladders>` | The ladders that give the Audfprint labels: `all`, or one or more of `share`, `chance`, `separation` and `legacy` (see [Audfprint labels](#audfprint-labels)). | `LADDER` in `.env`, otherwise `all` |
| `--resume` | Continues a stopped search (see below). | |
| `--analyze-only` | Writes the reports of the last Audfprint search again, without searching (see below). | |
| `--merge <folder>` | Database maintenance (see below). | |
| **MusicBrainz** | | |
| `--musicbrainz-key <keys>` | Adds these AcoustID keys, one or several separated by commas, before the ones in `ACOUSTID_KEY`, for this command (see [API keys for one run](#api-keys-for-one-run)). | |
| `--duration <min:max>` | The song lengths, in seconds, MusicBrainz looks for (30 to 600). For a short song try `"30:200"`, for a long one `"300:600"`. | `DURATION` in `.env`, otherwise `"140:360"` |
| `--extension <seconds>` | Helps when the start of the song needs to line up better, for example when the recording starts late: try `--extension 15` if the beginning seems about 15 seconds off (at most 25). | `EXTENSION` in `.env`, otherwise 10 |
| **Audiotag** | | |
| `--audiotag-key <keys>` | Adds these Audiotag keys, one or several separated by commas, before the ones in `AUDIOTAG_KEY`, for this command (see [API keys for one run](#api-keys-for-one-run)). | |
| `--audiotag-seconds <15-180>` | How many seconds of each song, from the start, go to Audiotag (see [The Audiotag mode](#the-audiotag-mode)). | `AUDIOTAG_SECONDS` in `.env`, otherwise 180 |
| `--audiotag-min-seconds <5-60>` | A song shorter than this many seconds is played over until it lasts that long. | `AUDIOTAG_MIN_SECONDS` in `.env`, otherwise 15 |
| `--audiotag-cooldown-min <0-300>` | The shortest wait, in seconds, before each song after the first. | `AUDIOTAG_COOLDOWN_MIN` in `.env`, otherwise 10 |
| `--audiotag-cooldown-max <0-300>` | The longest wait, in seconds, before each song after the first. Each wait is a random number of seconds between the two. | `AUDIOTAG_COOLDOWN_MAX` in `.env`, otherwise 30 |
| `--audiotag-pause-after <0-1000>` | A pause every time this many songs have been searched with the same key, 0 for none. | `AUDIOTAG_PAUSE_AFTER` in `.env`, otherwise 100 |
| `--audiotag-pause-seconds <60-3600>` | How many seconds that pause lasts. | `AUDIOTAG_PAUSE_SECONDS` in `.env`, otherwise 300 |
| **Shazam** | | |
| `--shazam-max-windows <1-100>` | How many parts of 12 seconds of each song go to Shazam at most (see [The Shazam mode](#the-shazam-mode)). | `SHAZAM_MAX_WINDOWS` in `.env`, otherwise as many as it takes to cover the song, at most 30 |
| `--shazam-give-up-after <1-100>` | After how many parts with no match at all the song is taken as one Shazam doesn't know. | `SHAZAM_GIVE_UP_AFTER` in `.env`, otherwise half of the parts that cover the song, rounded up, at least 5 and at most 15 |

### Writing the options

- Options start with `--`, apart from `-h`, `-v`, `-u` and `-l`. Their names ignore capital letters and the dashes or underscores between their words: `--AUDFPRINT`, `--Move-Searched`, `--moveSearched`, `--move_searched` and `-L` all work. The same goes for the options of the credits commands, `update-werzatsong.cmd` and `update-werzatsong.sh`.
- The words of `--no-discord`, `--language`, `--move-searched`, `--log`, `--summary-order`, `--webhook-style`, `--ladder` and `--update` ignore capital letters too, like `KEEP-MATCH`, `With-Shazam` or `From-Fork`, and so do `true` and `false`. Folders, names, links and keys are used as written.
- `false` after an option switches off its setting in `.env` for one command: `--shazam false` leaves Shazam out when `.env` has `SHAZAM=true`, and the same goes for the other modes, `--no-prompt`, `--no-song-limit`, `--no-discord` and `--move-searched`. Among the options with a value, `--trim 0` searches the whole song, and `--folder` with nothing after it the whole database.
- A value with spaces, such as a name, a folder or a list of API keys or ladders, can be written with or without quotes: after `--webhook-name`, `--input`, `--folder`, `--move-searched`, `--merge`, `--language`, `--audiotag-key`, `--musicbrainz-key` and `--ladder`, the words up to the next option make up the value, with one space between them.
- Quotes are still needed for characters the terminal reads by itself, such as `&` or `|`. On Windows, a path in quotes is written without a backslash at the end: `"D:\my songs"`, not `"D:\my songs\"`.

### Continuing a stopped search: `--resume`

If a search with Audfprint stops part-way (the window was closed, the computer restarted, it crashed), type:

```
node werzatsong.js --audfprint --resume
```

Only the database files it hadn't finished are searched, then everything is reported as usual. It only works if no other search was started in between, because a new search replaces what `--resume` needs. It also lists the songs the other modes hadn't reached yet, for a new search.

When the stopped search moved files, with `--move-searched` or `MOVE_SEARCHED`, its files move at the end as it said, into its folder: the answers the other modes gave before the stop count, and the files still missing one stay. A `--move-searched` typed with `--resume` takes its place, with its own words and folder, while `MOVE_SEARCHED` doesn't count for `--resume`.

### Writing the reports again: `--analyze-only`

`--analyze-only` writes the reports of the last Audfprint search again from what it found, without searching anything:

```
node werzatsong.js --analyze-only --log compact
```

The reports go into a new folder in `logs`, in the layout of `--log`, the order of `--summary-order` and the ladders of `--ladder` (or their settings), and to Discord as usual, in the style of `--webhook-style`. This helps when WerZatSong was closed while it was writing the reports, to get them in another layout or order or with other ladders, or after the song files were deleted. A search that stopped part-way is reported as far as it got, and `--resume` can still finish it afterwards. Like `--resume`, it only works if no other search was started in between, and it runs no other mode.

### Merging database files: `--merge`

`--merge <folder>` combines the PKLZ files of a folder inside `database` into a few large shards, then stops. The folder is named as with `--folder`, or `""` for the whole `database` folder, and the shards go into a new folder `<folder>__merged` next to it.

`--shard-files <number>` (default 64) sets how many PKLZ files go into each shard, and `--max-dropped <percent>` (default 3) throws away a shard that would lose more than that share of its hashes. Each shard gets a small `.sources.json` file next to it that remembers which PKLZ file each song came from, so matches from the shard keep their [credits.](#pklz-credits)

### Speeding up Audfprint

- **isal:** installed with the other Python packages (`pip install -r requirements.txt`), it makes loading database files about three times faster.
- **`--no-song-limit`:** Audfprint reads every database file once per search, so with Audfprint alone, one search of all the songs takes less time than several searches of 30.
- **Together with the online modes:** when `--audfprint` runs together with `--musicbrainz`, `--audiotag` or `--shazam`, those search while Audfprint reads the database, so the whole search takes about as long as the slower of the two. For each song, the online modes run one after the other: MusicBrainz, then Audiotag, then Shazam.
- **`--webhook-style summary`:** one Discord message takes the place of a message per song, and WerZatSong waits 2 seconds before each message. It is the default in a search of more than 30 files.
- **`--folder`** and **`--shifts 2`** make Audfprint faster (see [All options](#all-options)), and the [settings file](#the-settings-file-env) has the other settings that change its speed.

---

## The settings file (.env)

WerZatSong keeps its settings in the file `.env` in its folder. It opens with any text editor (Notepad on Windows, TextEdit on macOS, gedit, Kate or nano on Linux). The first search makes `.env` as a copy of `.env.example`, which lists every setting below with a note on what it takes. On macOS and Linux `.env` is hidden, like every file whose name starts with a dot: **Cmd+Shift+.** shows it in Finder, and **Ctrl+H** in most Linux file managers.

Each line is `NAME=value`, and a line that starts with `#` is a note, which WerZatSong skips. An empty value means the default, and so does a setting with no line in `.env`, whose line can be copied in from `.env.example`. A value can be written with or without quotes, paths with spaces, backslashes or `#` included, and a `#` after a space starts a note at the end of a line.

Most settings are an option set for every search, like `SHIFTS=2` for `--shifts 2`, and the option typed in a command takes their place for that command. The options that do one job and stop, like `--resume` or `--check`, have no setting. A folder that can't be used, or a `NO_DISCORD` word WerZatSong doesn't have, stops WerZatSong before the search.

| Setting | What it is |
|---|---|
| `WEBHOOK_URL` | The Discord webhook the results are posted to. |
| `WEBHOOK_NAME`, `WEBHOOK_AVATAR` | *Optional:* the name the messages are posted under and the link to their picture, WerZatSong's own when empty (see [Webhook, name and picture](#webhook-name-and-picture)). |
| `NO_DISCORD` | *Optional:* `true` posts nothing on Discord, as `--no-discord` does, and `keep-match` or `keep-nomatch` post only some of the messages (see [Running without a webhook or an API key](#running-without-a-webhook-or-an-api-key)). Every message is posted when empty. |
| `AUDIOTAG_KEY` | The Audiotag key, or several separated by commas, used one at a time (see [Several API keys](#several-api-keys)). `--audiotag-key` adds keys for one command. |
| `ACOUSTID_KEY` | The AcoustID key, or several separated by commas, used one at a time (see [Several API keys](#several-api-keys)). `--musicbrainz-key` adds keys for one command. |
| `LANGUAGE` | *Optional:* the language of every command without `--language`, for example `LANGUAGE=Italiano` or `LANGUAGE=it` (see [Languages](#languages)). |
| `AUDFPRINT`, `AUDIOTAG`, `MUSICBRAINZ`, `SHAZAM` | *Optional:* `true` uses the mode in every search, as its option does (see [Searching for songs](#searching-for-songs)). |
| `NO_PROMPT` | *Optional:* `true` never stops to ask anything, in a search or an update, as `--no-prompt` does. |
| `TRIM` | *Optional:* how many seconds of each song are searched, from the start, as with `--trim`. The whole song when empty or `0`. |
| `MOVE_SEARCHED` | *Optional:* moves the files of every search, as `--move-searched` does: `true`, or its words and folder (see [Moving the searched files](#moving-the-searched-files)). Nothing is moved when empty. |
| `INPUT_FOLDER` | *Optional:* the folder of the songs to search instead of `input`, for every search without `--input`. A relative path starts from WerZatSong's folder, and `~` is the home folder. A folder set here is never created: when it is missing, isn't a folder or is in one of the folders WerZatSong empties (`temp`, `processed` and `precomputed`), the search stops and says so. |
| `DATABASE_FOLDER` | *Optional:* the folder of the PKLZ files instead of `database`, for example on another drive (see [Add the fingerprint database](#5-add-the-fingerprint-database)), written like `INPUT_FOLDER`. When it is missing, the Audfprint mode stops and says so. |
| `NODE_COMMAND`, `PYTHON_COMMAND`, `FFMPEG_COMMAND` | How Node.js, Python and FFmpeg are started (normally `node`, `python` and `ffmpeg`). For a program that isn't on PATH, write its full path, for example `C:\ffmpeg\bin\ffmpeg.exe` or `/opt/homebrew/bin/ffmpeg`. |
| `AUDIOTAG_SECONDS`, `AUDIOTAG_MIN_SECONDS`, `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX`, `AUDIOTAG_PAUSE_AFTER`, `AUDIOTAG_PAUSE_SECONDS` | *Optional:* how much of each song goes to Audiotag, and how long WerZatSong waits between songs (see [The Audiotag mode](#the-audiotag-mode)). |
| `DURATION`, `EXTENSION` | *Optional:* `--duration` and `--extension` for every search, written the same way (see [All options](#all-options)). |
| `SHAZAM_MAX_WINDOWS`, `SHAZAM_GIVE_UP_AFTER` | *Optional:* how many parts of each song go to Shazam at most, and after how many parts with no match at all the song is taken as one Shazam doesn't know (see [The Shazam mode](#the-shazam-mode)). |
| `FOLDER`, `SHIFTS`, `SHARD_TIMEOUT` | *Optional:* `--folder`, `--shifts` and `--shard-timeout` for every search, written the same way (see [All options](#all-options)). |
| `THREADS` | *Optional:* how many database files are searched at the same time, for every search without `--threads`: from 1 to the computer's processor threads. When empty, the processor threads minus those other programs keep busy when the search starts, leaving them at least 2, and a line at the start of the search gives the numbers. Fewer are used when memory is short (see `MEMORY_KEPT_FREE_GB`). |
| `MEMORY_KEPT_FREE_GB` | *Optional:* how much memory, in GB, stays free for the other programs on top of what they already use (0 to 64, 4 when empty). WerZatSong counts each database file searched at the same time as 0.5 GB, plus the size of the largest database file of the search, plus as much again for the next file read ahead (at most 96 MB), plus 64 MB for the songs' fingerprints. So when memory is short fewer are searched at once, never less than one, and a warning says so. |
| `NO_SONG_LIMIT` | *Optional:* `true` lets every search with Audfprint alone take any number of songs, `.afpt` and `.afpk` files, as `--no-song-limit` does for one command. Empty or `false` keeps the limit of 30 files. |
| `LOG_STYLE` | *Optional:* the layout of each Audfprint match, `verbose` or `compact`, and `verbose` when empty (see [How an Audfprint entry reads](#how-an-audfprint-entry-reads)). |
| `SUMMARY_ORDER` | *Optional:* the order of the Audfprint matches in `!summary`, `song` or `strongest`, and `song` when empty (see [The files of the whole search](#the-files-of-the-whole-search)). |
| `LADDER` | *Optional:* the ladders that give the Audfprint labels, written as with `--ladder`, and `all` when empty (see [Audfprint labels](#audfprint-labels)). |
| `WEBHOOK_STYLE` | *Optional:* how the Audfprint results reach Discord, `songs` or `summary`. When empty, `songs` up to 30 files and `summary` above (see [Audfprint on Discord](#audfprint-on-discord)). |
| `SEQUENTIAL_MODES=on` | *Optional:* runs the online modes first and Audfprint after them, instead of at the same time. |
| `FAST_INFLATE=off` | *Optional:* doesn't use isal even when it is installed. |
| `VERIFY_CHECKSUMS=always` | *Optional:* checks every database file for damage on every search. Without it (and without isal), each file is checked the first time it's read and about once a month after that, as long as it doesn't change. With isal, every file is checked every time anyway. |
| `DISK_PRIORITY=normal` | *Optional, Windows only:* reads the database at normal priority even when WerZatSong inherits a low disk priority from the program that started it, which slows a search down a lot. |

> [!CAUTION]
> The `.env` file holds the keys and the webhook. It should never be shared: anyone with the webhook address can post in that channel.

---

## Updating WerZatSong

`node werzatsong.js --update` (or `-u`) looks for a newer version, says which one it found and asks before changing anything. Double-clicking `update-werzatsong.cmd` (Windows) or typing `sh update-werzatsong.sh` (macOS and Linux) does the same. WerZatSong never looks for updates by itself, and with `--no-prompt`, or `NO_PROMPT=true` in `.env`, the update goes ahead without asking.

How the new files arrive depends on how the folder was downloaded:

- **A folder downloaded as a ZIP** gets the files of the newest version from GitHub. Only the files that are new or different are written, and the rest of the folder stays as it is. The update never writes to `.env`, `database`, `logs`, `cache`, `input` or `credits-overrides.tsv`, and a `DATABASE_FOLDER` set in `utils/consts.js` is kept. If the update stops part-way, starting it again finishes it.
- **A folder cloned with Git** is updated with Git (`git fetch`, then `git merge --ff-only`), from the branch it follows. If the update changes a file that was edited in the folder, Git stops before changing anything and names the file.

Only a version newer than the one in the folder counts. When the update changes `package.json`, `package-lock.json` or `requirements.txt`, `npm install` or `pip install -r requirements.txt` runs by itself. Every update also brings the newest [credits.](#updating-the-credits)

![--update finding no newer version](images/update.jpg)

**Choosing what to update to**

A word after `--update`, `update-werzatsong.cmd` or `update-werzatsong.sh` changes where the new files come from, or which ones count:

| Word | Updates to |
|---|---|
| none | The newest version of WerZatSong, from its GitHub page, or from the branch a Git folder follows |
| `from-fork` | The newest version of a fork of WerZatSong: [LostwaveItalia/WerZatSong](https://github.com/LostwaveItalia/WerZatSong), or another one written after the word |
| `force` | The latest files of WerZatSong, whatever their version number |
| `from-fork-force` | The latest files of that fork, whatever their version number |

```
node werzatsong.js --update from-fork
update-werzatsong.cmd force
```

- Another fork can follow `from-fork` or `from-fork-force`, written as `account/name` or as its GitHub link, like `--update from-fork account/WerZatSong`. Without one, the fork is the one set as `UPDATE_FORK_REPOSITORY` in `utils/consts.js`. A fork's files come from its `main` branch.
- Changes can reach GitHub before a new version number does. Without `force` or `from-fork-force`, they wait for the next version. When what is online has the same version number as the folder but differs from it, the update says so and names the word that brings it in.
- In a folder downloaded as a ZIP, the two `force` words write every file that differs. When the source has an older version than the folder, they go back to it, but never to a version older than v3.1.1.
- In a folder cloned with Git, the two `force` words bring in every new commit. Git only moves forward, so a folder with commits the source doesn't have stays as it is, and the update says so.

To update by hand instead:

1. Download the new version as a ZIP.
2. In the WerZatSong folder, **keep** `.env`, `database`, `logs`, `cache` and `credits-overrides.tsv` (if there is one), and **replace everything else** with the new files. Replacing only some files mixes old and new code, which leads to errors that look like bugs.
3. Type `npm install` and `pip install -r requirements.txt` again.

With Git, steps 1 and 2 are just `git pull` in the WerZatSong folder.

---

## When something goes wrong

<details>
<summary><b>"... is not recognized as an internal or external command" or "command not found"</b></summary>

<br>

The system can't find that program. See [step 1 of the setup,](#1-install-the-programs-werzatsong-needs) then open a new terminal window.

</details>

<details>
<summary><b>"Too many audio files!" or "Too many files!", with a limit of 30 files per search</b></summary>

<br>

Search the rest in a second batch: `--move-searched` moves the searched ones out of the way. A search of `.afpt` and `.afpk` files alone has no limit, and a search with Audfprint alone takes any number of files with `--no-song-limit` (see [Searching for songs](#searching-for-songs)).

</details>

<details>
<summary><b>"Could not read the audio of ..."</b></summary>

<br>

FFmpeg couldn't read that file: it may be damaged, have no audio in it, or be in a format this FFmpeg wasn't built for. The other files are still searched. Converting it by hand with another program, then putting the converted file into the input folder, works too.

</details>

<details>
<summary><b>"... is already using this WerZatSong install"</b></summary>

<br>

Another search is still running from the same folder, maybe in another window. Wait for it to finish.

</details>

<details>
<summary><b>The webhook URL or an API key is "invalid"</b></summary>

<br>

Copy it again from Discord or the website, without spaces. A webhook URL always begins with `https://discord.com/api/webhooks/` followed by its own code. Keys already saved can be fixed in the [settings file.](#the-settings-file-env)

</details>

<details>
<summary><b>Nothing arrives on Discord</b></summary>

<br>

Check `WEBHOOK_URL` in the [settings file](#the-settings-file-env), or the link after `--webhook-link`, and that neither the command has `--no-discord` nor `.env` a `NO_DISCORD`. If the webhook was deleted in Discord, make a new one. With `--webhook-style summary`, and in a search of more than 30 files, Audfprint only posts at the end of the search.

</details>

<details>
<summary><b>A file "is too short or silent to be precomputed" and is skipped</b></summary>

<br>

The recording is too short or almost silent for a fingerprint. The other files are still searched.

</details>

<details>
<summary><b>"Nothing to resume"</b></summary>

<br>

There is no stopped search to continue (see [`--resume`](#continuing-a-stopped-search---resume)). Start a normal search.

</details>

<details>
<summary><b>"Nothing to analyze"</b></summary>

<br>

`temp` holds no Audfprint search whose reports can be written again (see [`--analyze-only`](#writing-the-reports-again---analyze-only)), or the last one was started by an earlier version of WerZatSong. Start a normal search.

</details>

<details>
<summary><b>"A path in quotes ends in a backslash"</b></summary>

<br>

On Windows, `"D:\my songs\"` makes the Command Prompt and Windows PowerShell 5.1 join the path to the options after it. WerZatSong puts it right when it can, and otherwise stops before searching anything. Write the path without the backslash at the end, `"D:\my songs"`, or with `/` instead (`"D:/my songs/"`).

</details>

<details>
<summary><b>In PowerShell, an <code>npm run</code> command doesn't get its options</b></summary>

<br>

PowerShell drops the `--` that passes the options on to the command, and the credits commands say so. Write it twice there (`npm run credits:file -- -- <folder> --fingerprinted-by <name>`), or type the command in Command Prompt.

</details>

<details>
<summary><b>A credit looks wrong or is missing</b></summary>

<br>

Check the PKLZ file's row on the [Lostwave Fingerprints sheet](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) and fix it there, or add a line to `credits-overrides.tsv` for this computer only (see [Updating the credits](#updating-the-credits)).

</details>

<details>
<summary><b>On macOS, the Shazam mode always fails with "CERTIFICATE_VERIFY_FAILED"</b></summary>

<br>

Python from python.org can't check secure connections until **Install Certificates.command** has run once: double-click it in the Python folder in **Applications** (for example **Python 3.14**), then search again. Homebrew's Python doesn't need it.

</details>

<details>
<summary><b>On macOS, the MusicBrainz mode always fails, or "fpcalc_macos" cannot be opened</b></summary>

<br>

The MusicBrainz mode makes its fingerprints with `libs/fpcalc/fpcalc_macos`, and macOS blocks a program from an unidentified developer that came in a downloaded ZIP file the first time it runs. Allow it in **System Settings** → **Privacy & Security,** then search again. A copy made with `git clone` isn't blocked.

</details>

**Anything else:** [report it](https://github.com/Nel80s/WerZatSong/issues/new/choose) with the bug report form, with everything the terminal showed and what `node werzatsong.js --check` says. The terminal may cut off the start of a long output: adding `> output.txt 2>&1` to the end of the command keeps all of it in `output.txt`, ready to attach.

---

## Development credits

Developed by **Nel** with contributions from **Numerophobe,** **AzureBlast** and **Mystic65.**

Reworked by **some random account,** **EierkuchenHD** and **Mystic65.**

---

## License

WerZatSong is released under the [MIT License.](LICENSE) The bundled programs in `libs` keep their own licenses: [audfprint](https://github.com/dpwe/audfprint) (`libs/audfprint`) by Dan Ellis, under the MIT License, and fpcalc (`libs/fpcalc`) from the [Chromaprint](https://github.com/acoustid/chromaprint) project, under the LGPL 2.1.
