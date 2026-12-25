<div align="center">

# WerZatSong

**Identifier des chansons à partir de fichiers audio avec différentes méthodes de reconnaissance.**

[![Étoiles](https://img.shields.io/github/stars/Nel80s/WerZatSong?style=flat-square&logo=github&label=%C3%A9toiles)](https://github.com/Nel80s/WerZatSong/stargazers)
[![Forks](https://img.shields.io/github/forks/Nel80s/WerZatSong?style=flat-square&logo=github&label=forks)](https://github.com/Nel80s/WerZatSong/network/members)
[![Dernière mise à jour](https://img.shields.io/github/last-commit/Nel80s/WerZatSong?style=flat-square&label=derni%C3%A8re%20mise%20%C3%A0%20jour)](https://github.com/Nel80s/WerZatSong/commits/main)
[![Commits](https://img.shields.io/github/commit-activity/t/Nel80s/WerZatSong?style=flat-square&label=commits)](https://github.com/Nel80s/WerZatSong/commits/main)
![Taille du code](https://img.shields.io/github/languages/code-size/Nel80s/WerZatSong?style=flat-square&label=code)
[![Signalements ouverts](https://img.shields.io/github/issues/Nel80s/WerZatSong?style=flat-square&label=signalements%20ouverts)](https://github.com/Nel80s/WerZatSong/issues)

![Plateformes](https://img.shields.io/badge/plateforme-Windows%20%7C%20macOS%20%7C%20Linux-0078D6?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-n%C3%A9cessaire-007808?style=flat-square&logo=ffmpeg&logoColor=white)
![Résultats sur Discord](https://img.shields.io/badge/r%C3%A9sultats-Discord-5865F2?style=flat-square&logo=discord&logoColor=white)
![Langues](https://img.shields.io/badge/langues-EN%20%7C%20FR%20%7C%20IT%20%7C%20PT-555555?style=flat-square)

[English](../README.md) · **Français** · [Italiano](README_ITA.md) · [Português](README_POR.md)

![WerZatSong lançant les quatre modes sur trois chansons](../images/preview-1.jpg)

![La fin de la même commande, avec ce que chaque mode a trouvé](../images/preview-2.jpg)

</div>

---

**WerZatSong** sert aux fichiers audio dont le titre et l'artiste ne sont pas connus. Les enregistrements vont dans un dossier, une commande lance la recherche, et WerZatSong cherche chaque chanson avec quatre modes de recherche au maximum. Ce qu'il trouve est enregistré dans des fichiers texte sur l'ordinateur et peut aussi être publié dans un salon Discord.

| Mode | Comment il cherche | Il faut |
|---|---|---|
| **Audfprint** | Compare les chansons à une grande collection d'empreintes faites par la communauté, sur l'ordinateur lui-même | La base de données d'empreintes |
| **Audiotag** | En ligne, sur audiotag.info | Une clé Audiotag gratuite |
| **MusicBrainz** | En ligne, dans la base de données d'AcoustID et de MusicBrainz | Une clé AcoustID gratuite |
| **Shazam** | En ligne, avec Shazam, via shazamio, un client non officiel de Shazam | Rien de plus |

Une recherche peut utiliser l'un de ces quatre modes ou plusieurs à la fois. Audfprint fonctionne entièrement sur l'ordinateur, tandis que les trois autres envoient les enregistrements aux services en ligne listés ci-dessus.
WerZatSong fonctionne sous Windows, macOS et Linux, en anglais, français, italien et portugais.

---

## Sommaire

**Pour commencer**

- [Démarrage rapide](#démarrage-rapide)
  - [La première fois](#la-première-fois)
  - [Chaque recherche](#chaque-recherche)
- [Installation](#installation)
  - [1. Installer les programmes dont WerZatSong a besoin](#1-installer-les-programmes-dont-werzatsong-a-besoin)
  - [2. Télécharger et installer WerZatSong](#2-télécharger-et-installer-werzatsong)
  - [3. (Facultatif) Obtenir un webhook Discord et les clés API](#3-facultatif-obtenir-un-webhook-discord-et-les-clés-api)
  - [4. Premier lancement](#4-premier-lancement)
  - [5. Ajouter la base de données d'empreintes](#5-ajouter-la-base-de-données-dempreintes)

**Utiliser WerZatSong**

- [Rechercher des chansons](#rechercher-des-chansons)
  - [Déplacer les fichiers recherchés](#déplacer-les-fichiers-recherchés)
  - [Langues](#langues)
  - [Lancer sans webhook ou sans clé API](#lancer-sans-webhook-ou-sans-clé-api)
  - [Plusieurs clés API](#plusieurs-clés-api)
  - [Clés API pour un seul lancement](#clés-api-pour-un-seul-lancement)
  - [Webhook, nom et image](#webhook-nom-et-image)
  - [Le mode Audiotag](#le-mode-audiotag)
  - [Le mode Shazam](#le-mode-shazam)
- [Comprendre les résultats](#comprendre-les-résultats)
  - [Journaux d'activité](#journaux-dactivité)
  - [Les étiquettes d'Audfprint](#les-étiquettes-daudfprint)
  - [Comment lire une entrée d'Audfprint](#comment-lire-une-entrée-daudfprint)
  - [Après une correspondance](#après-une-correspondance)
  - [Les fichiers de toute la recherche](#les-fichiers-de-toute-la-recherche)
  - [Audfprint sur Discord](#audfprint-sur-discord)
- [Crédits des PKLZ](#crédits-des-pklz)
  - [D'où vient chaque crédit](#doù-vient-chaque-crédit)
  - [Fichiers de crédits](#fichiers-de-crédits)
  - [Mettre à jour les crédits](#mettre-à-jour-les-crédits)
  - [Quand la feuille change](#quand-la-feuille-change)

**Options et réglages**

- [Toutes les options](#toutes-les-options)
  - [Écrire les options](#écrire-les-options)
  - [Reprendre une recherche interrompue: `--resume`](#reprendre-une-recherche-interrompue---resume)
  - [Écrire à nouveau les rapports: `--analyze-only`](#écrire-à-nouveau-les-rapports---analyze-only)
  - [Fusionner les fichiers de la base de données: `--merge`](#fusionner-les-fichiers-de-la-base-de-données---merge)
  - [Accélérer Audfprint](#accélérer-audfprint)
- [Le fichier des réglages (.env)](#le-fichier-des-réglages-env)

**Mises à jour et aide**

- [Mettre à jour WerZatSong](#mettre-à-jour-werzatsong)
- [Quand quelque chose ne marche pas](#quand-quelque-chose-ne-marche-pas)

**Crédits et licence**

- [Crédits de développement](#crédits-de-développement)
- [Licence](#licence)

---

## Démarrage rapide

### La première fois

1. **Installer** Node.js 22 ou plus récent, Python 3.13 ou plus récent et FFmpeg ([étape 1](#1-installer-les-programmes-dont-werzatsong-a-besoin)).
2. **Télécharger** WerZatSong, le décompresser, ouvrir un terminal dans son dossier et taper `npm install`, puis `pip install -r requirements.txt` ([étape 2](#2-télécharger-et-installer-werzatsong)).
3. **Obtenir** un webhook Discord pour les résultats, et les clés gratuites des modes Audiotag et MusicBrainz. Cette étape est facultative ([étape 3](#3-facultatif-obtenir-un-webhook-discord-et-les-clés-api)).
4. **Lancer** WerZatSong une fois avec les modes voulus, par exemple `node werzatsong.js --audfprint --shazam`, et coller ce qu'il demande, ou appuyer sur Entrée pour continuer sans Discord ([étape 4](#4-premier-lancement)).
5. **Télécharger** la base de données d'empreintes depuis wzs.cosine.club et la décompresser dans le dossier `database`, pour le mode Audfprint ([étape 5](#5-ajouter-la-base-de-données-dempreintes)).

### Chaque recherche

1. **Mettre** jusqu'à 30 chansons dans le dossier `input` ([Rechercher des chansons](#rechercher-des-chansons)).
2. **Lancer** la recherche avec les modes voulus, par exemple les quatre: `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam`.
3. **Attendre** "Recherche terminée!", puis lire les résultats sur Discord ou dans le dossier `logs` ([Comprendre les résultats](#comprendre-les-résultats)).
4. **Vider** le dossier `input` avant la recherche suivante.

> Une installation existante se met à jour avec `node werzatsong.js --update` (voir [Mettre à jour WerZatSong](#mettre-à-jour-werzatsong)).

---

## Installation

### 1. Installer les programmes dont WerZatSong a besoin

WerZatSong a besoin de ces programmes gratuits:

| Programme | À quoi il sert |
|---|---|
| [**Node.js**](https://nodejs.org) 22 ou plus récent (la version **LTS**) | Fait tourner WerZatSong |
| [**Python**](https://www.python.org/downloads) 3.13 ou plus récent | Réalise les empreintes et fait tourner le mode Shazam |
| [**FFmpeg**](https://ffmpeg.org/download.html) | Lit et raccourcit les fichiers audio |

Le plus rapide sous **Windows** est d'ouvrir l'**Invite de commandes** (appuyer sur la touche Windows, taper `cmd`, appuyer sur Entrée) et de taper ces commandes une par une:

```
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.14
winget install Gyan.FFmpeg
```

Taper de nouveau les mêmes commandes plus tard met les programmes à jour, ce qui vaut la peine de temps en temps: FFmpeg et Python reçoivent des correctifs de sécurité, et FFmpeg ouvre des fichiers qui viennent d'inconnus.

Windows sur les processeurs ARM (comme les portables Snapdragon) a aussi besoin de Rust et des Build Tools C++, expliqués plus bas dans *Les installer à la main*, car certains paquets Python n'y ont pas de version prête à l'emploi.

Sous **macOS**, [Homebrew](https://brew.sh) les installe:

```
brew install node python@3.14 ffmpeg
```

Sous **Linux**, le gestionnaire de paquets de la distribution les installe:

| Distribution | Commande |
|---|---|
| Debian, Ubuntu, Mint | `sudo apt install nodejs npm python3 python3-pip python3-venv ffmpeg` |
| Fedora (FFmpeg vient de RPM Fusion) | `sudo dnf install nodejs npm python3 python3-pip ffmpeg` |
| Arch, Manjaro | `sudo pacman -S nodejs npm python python-pip ffmpeg` |

Sur Linux avec des processeurs ARM, comme un Raspberry Pi, le mode MusicBrainz a aussi besoin de `fpcalc` de Chromaprint, car WerZatSong ne l'inclut que pour les processeurs Intel et AMD 64 bits. Il s'installe avec `sudo apt install libchromaprint-tools` (Debian, Ubuntu, Mint), `sudo dnf install chromaprint-tools` (Fedora) ou `sudo pacman -S chromaprint` (Arch, Manjaro).

Les versions plus anciennes des distributions peuvent encore fournir un Node.js antérieur à la 22 ou un Python antérieur à la 3.13. Les versions sont vérifiées plus bas, et *Les installer à la main* explique comment en avoir de plus récentes.

<details>
<summary><b>Les installer à la main</b></summary>

<br>

**Rust et les Build Tools C++.** Nécessaires seulement sous Windows sur les processeurs ARM, ou quand `pip install` à l'étape 2 dit que l'un d'eux manque. L'installateur de Rust se trouve sur [rust-lang.org.](https://www.rust-lang.org/tools/install) Sous Windows, les Build Tools C++ sont les [Build Tools pour Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) 2017 ou plus récents: cocher **"Développement Desktop en C++"** dans l'installateur et redémarrer l'ordinateur. Sous macOS, `xcode-select --install` dans le Terminal les installe, et sous Linux le gestionnaire de paquets (`build-essential` et `python3-dev` sur Debian, Ubuntu et Mint, `gcc gcc-c++ python3-devel` sur Fedora, `base-devel` sur Arch et Manjaro).

**Windows.** Télécharger chaque programme depuis les liens ci-dessus. Dans l'installateur de Python, cocher **"Add python.exe to PATH"** sur le premier écran. FFmpeg arrive sous forme de fichier ZIP sans installateur: le décompresser dans un endroit définitif (par exemple `C:\ffmpeg`) et ajouter son dossier `bin` au PATH:

1. Appuyer sur la touche Windows, taper **variables d'environnement** et ouvrir **Modifier les variables d'environnement système.**
2. Cliquer sur **Variables d'environnement...,** sélectionner **Path** dans la liste du haut et cliquer sur **Modifier...**
3. Cliquer sur **Nouveau,** taper le chemin du dossier `bin` (par exemple `C:\ffmpeg\bin`) et cliquer sur **OK** dans chaque fenêtre.

**macOS.** Les sites de Node.js et de Python ont des installateurs (fichiers `.pkg`) qui les ajoutent tout seuls au PATH. Pour FFmpeg, télécharger une version pour macOS depuis le [site de FFmpeg,](https://ffmpeg.org/download.html) la décompresser et déplacer le fichier `ffmpeg` dans `/usr/local/bin` (la commande `sudo mv ffmpeg /usr/local/bin/` dans le Terminal le fait). Si macOS le bloque la première fois parce qu'il vient d'un développeur non identifié, l'autoriser dans **Réglages Système** → **Confidentialité et sécurité.**

**Linux.** [nvm](https://github.com/nvm-sh/nvm) installe n'importe quelle version de Node.js sans droits d'administrateur (`nvm install --lts`), et Python 3.14 se trouve sur [python.org](https://www.python.org/downloads) ou, sous Ubuntu, dans le [PPA deadsnakes.](https://launchpad.net/~deadsnakes/+archive/ubuntu/ppa) Pour FFmpeg, les versions statiques indiquées sur le [site de FFmpeg](https://ffmpeg.org/download.html) fonctionnent sur toutes les distributions: en décompresser une et déplacer le fichier `ffmpeg` dans `/usr/local/bin`.

</details>

Ensuite, ouvrir une **nouvelle** fenêtre de terminal et taper ces commandes une par une. Chacune devrait afficher un numéro de version:

```
node -v
npm -v
python --version
pip --version
ffmpeg -version
```

Sous macOS et Linux, Python et pip s'appellent souvent `python3` et `pip3`: les utiliser dans les commandes de ce guide. WerZatSong trouve `python3` tout seul.

![Les vérifications des versions de Rust, Node.js, Python et FFmpeg](../images/programs.png)

Si l'une d'elles répond *"n'est pas reconnu en tant que commande interne ou externe"* (Windows) ou *"command not found"* (macOS et Linux), le système ne trouve pas ce programme, parce qu'il n'est pas dans son PATH. L'installer de nouveau et ouvrir une nouvelle fenêtre de terminal.

### 2. Télécharger et installer WerZatSong

1. Sur cette page, cliquer sur le bouton vert **<> Code** → **Download ZIP,** et le décompresser dans n'importe quel dossier (par exemple `C:\WerZatSong-main` sous Windows ou `~/WerZatSong-main` sous macOS et Linux). *(Avec Git, `git clone https://github.com/Nel80s/WerZatSong.git` le télécharge comme dossier Git, qui se [met à jour](#mettre-à-jour-werzatsong) avec Git.)*
2. Ouvrir un terminal dans ce dossier. Sous Windows, ouvrir le dossier dans l'Explorateur de fichiers, cliquer sur la barre d'adresse en haut, taper `cmd` et appuyer sur Entrée. Sous macOS et Linux, taper dans le Terminal `cd` suivi du chemin du dossier. Toutes les commandes suivantes se tapent là.
3. Taper ces commandes une par une:

   ```
   npm install
   pip install -r requirements.txt
   ```

<details>
<summary><b>Si l'installation avec <code>pip install</code> ne marche pas</b></summary>

<br>

C'est en général l'un de ces cas:

**Une erreur qui mentionne Rust.** Un paquet Python n'a pas de version prête à l'emploi pour cet ordinateur et doit être compilé, ce qui demande Rust. Un pip trop ancien peut aussi en être la cause: taper d'abord `python -m pip install --upgrade pip` et réessayer. Si l'erreur persiste, installer Rust comme indiqué dans *Les installer à la main* à l'[étape 1](#1-installer-les-programmes-dont-werzatsong-a-besoin), le vérifier avec `rustc --version` dans une nouvelle fenêtre de terminal, et taper de nouveau les commandes `pip install`.

![L'erreur quand Rust manque](../images/rust-error.png)

**Une erreur qui mentionne un compilateur C ou C++, de Microsoft Visual C++ ou des Build Tools.** Ici aussi, un paquet Python doit être compilé, ce qui demande les Build Tools C++. Les installer comme indiqué dans *Les installer à la main* à l'[étape 1](#1-installer-les-programmes-dont-werzatsong-a-besoin), redémarrer l'ordinateur sous Windows, et taper de nouveau les commandes `pip install`.

![L'erreur quand les Build Tools C++ manquent](../images/shazam-error.png)

**Une erreur qui mentionne isal.** isal sert seulement à charger plus vite les fichiers de la base de données dans Audfprint, et WerZatSong fonctionne sans: mettre un `#` devant `isal` dans `requirements.txt` et taper de nouveau `pip install -r requirements.txt`.

**Une erreur qui mentionne "externally-managed-environment"** (macOS avec le Python de Homebrew, Linux récents). Python n'y installe pas de paquets pour tout le système, donc ils vont dans un environnement virtuel dans le dossier de WerZatSong:

```
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Après le [premier lancement,](#4-premier-lancement) écrire le chemin complet de `.venv/bin/python` comme `PYTHON_COMMAND` dans le [fichier des réglages](#le-fichier-des-réglages-env) (par exemple `/Users/nom/WerZatSong-main/.venv/bin/python`), pour que WerZatSong l'utilise.

</details>

### 3. (Facultatif) Obtenir un webhook Discord et les clés API

Cette étape peut être sautée. Audfprint et Shazam n'ont besoin d'aucune clé API, et sans webhook rien n'est publié sur Discord: les résultats sont toujours enregistrés dans le dossier `logs` (voir [Lancer sans webhook ou sans clé API](#lancer-sans-webhook-ou-sans-clé-api)).

**Un webhook Discord** est une adresse privée qui permet à WerZatSong d'écrire dans un salon d'un serveur:

1. Dans Discord, créer un serveur s'il n'y en a pas déjà un (le **+** en bas de la liste des serveurs).
2. À côté d'un salon textuel, cliquer sur l'icône d'engrenage (**Modifier le salon**) → **Intégrations** → **Webhooks** → **Nouveau webhook.**
3. Cliquer sur le nouveau webhook, puis sur **Copier l'URL du webhook.**

**Une clé Audiotag** (seulement pour le mode Audiotag): créer un compte gratuit sur [audiotag.info,](https://audiotag.info) ouvrir la [section utilisateur](https://user.audiotag.info) → **API keys** → **Create new API key,** et copier la clé.

[Le mode Audiotag](#le-mode-audiotag) explique comment Audiotag décompte du compte les secondes qu'il reçoit, quelle part de chaque chanson est envoyée et comment les requêtes sont espacées.

**Une clé AcoustID** (seulement pour le mode MusicBrainz): créer un compte gratuit sur [acoustid.org,](https://acoustid.org) ouvrir [My Applications](https://acoustid.org/my-applications) → **Register a new application,** remplir les champs avec n'importe quoi, cliquer sur **Register** et copier la **API key.**

### 4. Premier lancement

La première recherche prépare WerZatSong. Taper **une** de ces commandes, selon les clés obtenues à l'[étape 3](#3-facultatif-obtenir-un-webhook-discord-et-les-clés-api):

| Clés obtenues à l'étape 3 | Commande | WerZatSong demande |
|---|---|---|
| Les deux | `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam` | l'URL du webhook, la clé Audiotag et la clé AcoustID |
| Seulement la clé Audiotag | `node werzatsong.js --audfprint --audiotag --shazam` | l'URL du webhook et la clé Audiotag |
| Seulement la clé AcoustID | `node werzatsong.js --audfprint --musicbrainz --shazam` | l'URL du webhook et la clé AcoustID |
| Aucune | `node werzatsong.js --audfprint --shazam --no-discord` | rien |

**Pour utiliser WerZatSong sans le webhook Discord, appuyer sur Entrée quand il le demande: les résultats de cette recherche sont enregistrés seulement dans le dossier `logs`. Avec `--no-discord` dans la commande, ou `NO_DISCORD=true` dans le [fichier des réglages,](#le-fichier-des-réglages-env) il n'est pas demandé du tout.**

WerZatSong crée les dossiers dont il a besoin (`input`, `database`, `logs` et quelques dossiers de travail) et son [fichier des réglages,](#le-fichier-des-réglages-env) puis demande ce dont la commande a besoin. Pour coller, appuyer sur **Ctrl+V** ou faire un clic droit dans l'Invite de commandes, **Cmd+V** dans le Terminal de macOS et **Ctrl+Maj+V** dans la plupart des terminaux Linux.

Ce qui est collé et ne convient pas est signalé et redemandé, et WerZatSong indique l'option qui permet de s'en passer.

Ensuite WerZatSong s'arrête, car il n'y a encore rien à rechercher: les dossiers `database` et `input` sont encore vides.

![Le premier lancement, qui demande le webhook et les clés](../images/setup.png)

`node werzatsong.js --check` vérifie la configuration à tout moment sans rechercher: Node.js, Python et ses paquets, FFmpeg, la base de données, le webhook et les clés dans `.env` et le fichier des crédits. Il ne change rien, pas même `.env`, et dit à la fin si tout ce dont une recherche a besoin est prêt.

![--check signalant deux problèmes](../images/check.jpg)

### 5. Ajouter la base de données d'empreintes

Seul le mode Audfprint en a besoin: `node werzatsong.js --shazam --no-discord` recherche déjà avec Shazam seul, sans base de données.

1. Télécharger des fichiers ou des dossiers de la base de données sur [wzs.cosine.club.](https://wzs.cosine.club) Pour commencer, `watzatsong.zip` (1,4 Go) est un bon choix, avec des enregistrements publiés sur WatZatSong pour savoir ce qu'ils sont.
2. **Décompresser les fichiers ZIP:** sous Windows, faire un clic droit dessus et choisir **Extraire tout.** WerZatSong ne lit que les fichiers `.pklz` qu'ils contiennent, pas le ZIP lui-même.
3. Mettre les dossiers décompressés dans le dossier `database`. Les dossiers qu'ils contiennent peuvent rester tels quels.

La base de données complète occupe des centaines de gigaoctets, et chaque recherche avec Audfprint la lit en entier, donc elle est bien plus rapide sur un SSD que sur un disque externe ou plus ancien. Il n'est pas nécessaire de tout télécharger d'un coup: pour beaucoup de recherches, quelques fichiers PKLZ des bonnes sources (le même genre, les mêmes années) fonctionnent tout aussi bien. Le nom d'un fichier PKLZ dit généralement ce qu'il contient, et `--folder` ne cherche que dans un seul dossier de la base de données.

Pour garder la base de données ailleurs, comme sur un autre disque, écrire ce dossier comme `DATABASE_FOLDER` dans `.env` (par exemple `DATABASE_FOLDER=D:\pklz`, `DATABASE_FOLDER=/Volumes/Drive/pklz` ou `DATABASE_FOLDER=~/pklz`).

![Les dossiers de la base de données dans le dossier database](../images/database.png)

![--folders listant les dossiers de la base de données acceptés par --folder](../images/folders.jpg)

---

## Rechercher des chansons

1. **Mettre les chansons dans le dossier `input`:** jusqu'à **30 fichiers audio** par recherche, en MP3, FLAC, WAV, M4A, AAC, OGG, Opus, WMA ou AIFF. Les fichiers de moins de 5 secondes risquent d'être mal traités, et les noms de fichiers simples, sans symboles rares, marchent le mieux.

   WerZatSong recherche des fichiers audio, pas des liens: une chanson qui se trouve sur YouTube ou un autre site doit d'abord être enregistrée comme fichier audio.

   Les chansons des dossiers à l'intérieur de `input` sont recherchées aussi, à n'importe quelle profondeur, sauf les fichiers et dossiers dont le nom commence par un point et les dossiers nommés `searched`, où `--move-searched` met les fichiers recherchés.

   Audfprint accepte aussi les fichiers d'empreintes d'audfprint lui-même: les fichiers `.afpt` tels quels, et les fichiers de pics `.afpk`, qui sont d'abord transformés en `.afpt`. Seul Audfprint les recherche. Avec des chansons, ils comptent dans les mêmes 30 fichiers, tandis qu'une recherche de fichiers `.afpt` et `.afpk` seuls en accepte n'importe quel nombre.

   `--no-song-limit`, ou `NO_SONG_LIMIT=true` dans `.env` pour toutes les recherches, enlève la limite dans une recherche avec Audfprint seul, pour les chansons et les fichiers `.afpt` et `.afpk` ensemble (voir [Accélérer Audfprint](#accélérer-audfprint)).

   `--input <dossier>` recherche plutôt les chansons d'un autre dossier, et `INPUT_FOLDER` dans `.env` change le dossier de toutes les recherches sans cette option.

2. **Lancer la recherche** avec les modes voulus, par exemple les quatre:

   ```
   node werzatsong.js --audfprint --audiotag --musicbrainz --shazam
   ```

   Les modes peuvent aussi être réglés une fois pour toutes dans le [fichier des réglages,](#le-fichier-des-réglages-env) par exemple `AUDFPRINT=true` et `SHAZAM=true`, et `node werzatsong.js` seul les lance alors. Un mode tapé dans la commande se lance aussi, et `--shazam false` laisse Shazam de côté pour cette recherche.

3. **Attendre "Recherche terminée!"** Les modes en ligne publient dès qu'ils trouvent quelque chose, tandis qu'Audfprint prend le plus de temps et publie à la fin.

4. **Vider le dossier `input`** avant le lot suivant: WerZatSong y laisse les fichiers, et la recherche suivante les chercherait de nouveau. `--move-searched` le fait à la fin de la recherche (voir [Déplacer les fichiers recherchés](#déplacer-les-fichiers-recherchés)).

> [!NOTE]
> Sous Windows, cliquer dans la fenêtre de l'Invite de commandes pendant que WerZatSong travaille le met en pause tant que du texte est sélectionné: s'il semble bloqué, appuyer sur **Échap.** Sélectionner du texte dans les terminaux de macOS et de Linux ne le met pas en pause.

### Déplacer les fichiers recherchés

`--move-searched` déplace les fichiers d'une recherche dans un autre dossier quand toute la recherche est terminée, pour que le dossier d'entrée soit prêt pour le lot suivant. Les fichiers ne sont déplacés qu'à ce moment-là, même quand les modes qu'ils attendent finissent avant. Un fichier est déplacé quand il a une réponse, une correspondance ou aucune correspondance, de chaque mode qu'il attend:

| Mots | Les fichiers attendent |
|---|---|
| aucun (par défaut) | Audfprint, ou chaque mode de la commande quand Audfprint n'en fait pas partie |
| `all` | chaque mode de la commande, même avec d'autres mots |
| `with-audfprint`, `with-audiotag`, `with-musicbrainz`, `with-shazam` | chaque mode nommé, un ou plusieurs |

Les mots vont avant le dossier, après lui ou des deux côtés, et les majuscules n'y comptent pas:

```
node werzatsong.js --audfprint --shazam --move-searched with-shazam "D:/Lostwave/recherches"
node werzatsong.js --audfprint --audiotag --shazam --move-searched "D:/Lostwave/recherches" with-audiotag with-shazam
```

- Sans dossier, les fichiers vont dans un nouveau dossier dans `searched`, à l'intérieur du dossier d'entrée, nommé comme le dossier de résultats de la recherche dans `logs`.
- Les fichiers gardent leurs dossiers, et les dossiers que le déplacement laisse vides sont supprimés.
- Un dossier relatif part du dossier où la commande est tapée. Le nom du dossier est utilisé tel qu'il est écrit, majuscules comprises.
- Un fichier reste dans le dossier d'entrée quand un mode qu'il attend se termine par une erreur sur lui, ou s'arrête avant de l'atteindre. La fin de la recherche liste les fichiers qui restent. Pour Audfprint, la réponse arrive quand il a fini, donc un fichier de la base de données qui échoue ne retient pas les fichiers.
- `all`, et l'absence de mot, n'attendent que les modes qui tournent: un mode laissé de côté au début, comme Audiotag sans clé, n'est pas attendu. Un mode nommé avec un mot `with-` est attendu même dans ce cas. Un mot `with-` pour un mode qui n'est pas dans la commande reçoit un avertissement et est ignoré.
- Un fichier d'empreintes ou de pics Audfprint (`.afpt` ou `.afpk`), que seul Audfprint recherche, est déplacé quand les fichiers attendent Audfprint, et reste sinon.
- Un dossier qui porte le nom d'un mot s'écrit `./with-shazam` (`.\with-shazam` sous Windows), ou avec le mot tapé deux fois: `--move-searched with-shazam with-shazam` déplace les fichiers auxquels Shazam a répondu dans un dossier nommé `with-shazam`.
- Un mot `with-` au milieu du nom du dossier fait partie du nom. Un mot à un caractère près, comme `with-shazm`, `with_shazam` ou `withshazam`, est lui aussi pris comme une partie du dossier. Les deux reçoivent un avertissement.
- Avant la recherche, le terminal indique quels modes les fichiers attendent et où ils vont. Un fichier déjà présent n'est jamais remplacé: celui qui est déplacé reçoit un numéro, comme `chanson (2).flac`. Un dossier qui ne peut pas être créé ou dans lequel il est impossible d'écrire arrête WerZatSong avant le début de la recherche.
- Une recherche qui s'arrête, à cause d'un plantage ou de Ctrl+C, ne déplace rien. [`--resume`](#reprendre-une-recherche-interrompue---resume) déplace les fichiers à sa fin.

`MOVE_SEARCHED` dans le [fichier des réglages](#le-fichier-des-réglages-env) déplace les fichiers de chaque recherche sans `--move-searched`. `MOVE_SEARCHED=true` fait ce que fait `--move-searched` seul, et toute autre valeur contient ses mots et son dossier, comme `MOVE_SEARCHED=with-shazam D:\Lostwave\searched`. Un dossier relatif y part du dossier de WerZatSong. `--move-searched false` ne déplace rien, pour une seule recherche.

### Langues

Tout ce que WerZatSong affiche et écrit peut être en anglais, en français, en italien ou en portugais (brésilien). Ajouter `--language` (ou `-l`) avec l'un de ces choix:

| Langue | `--language` |
|---|---|
| Anglais (par défaut) | `English` ou `en` |
| Français | `Français`, `French` ou `fr` |
| Italien | `Italiano`, `Italian` ou `it` |
| Portugais | `Português`, `Portuguese` ou `pt` |

Les majuscules et les accents ne comptent pas, donc `--language portugues` fonctionne aussi:

```
node werzatsong.js --audfprint --language Français
```

Pour une langue que WerZatSong n'a pas, un avertissement s'affiche et la recherche continue en anglais.

Pour utiliser une langue à chaque fois, l'écrire dans le [fichier des réglages](#le-fichier-des-réglages-env) sous la forme `LANGUAGE=Français` ou `LANGUAGE=fr`. `--language` décide quand même pour la commande où il figure.

Pour traduire WerZatSong dans une autre langue, ou pour améliorer une traduction, voir [**TRANSLATION_GUIDE.md.**](TRANSLATION_GUIDE.md) Un nouveau fichier de traduction fonctionne dès qu'il se trouve dans le dossier `localizations`.

### Lancer sans webhook ou sans clé API

À chaque lancement, WerZatSong demande ce qui lui manque:

- le webhook Discord, quand `.env` n'en a pas et que la commande n'a pas `--webhook-link` (Entrée continue sans Discord jusqu'au prochain lancement);
- une clé API, quand son mode est dans la commande, que `.env` n'en a pas et que la commande n'a pas `--audiotag-key` ou `--musicbrainz-key`.

Deux options changent cela:

- **`--no-discord`** ne publie rien sur Discord, même quand `.env` contient un webhook, et n'en demande pas. Les résultats sont quand même enregistrés dans `logs`. Deux mots ne publient qu'une partie des messages, et demandent le webhook: `--no-discord keep-match` publie seulement les messages "correspondance trouvée", et `--no-discord keep-nomatch` seulement les messages "aucune correspondance trouvée". Avec l'un ou l'autre, l'avertissement sur les fichiers de la base de données qui n'ont pas pu être cherchés est quand même envoyé. `--no-discord all` revient au même que `--no-discord` seul. `NO_DISCORD` dans `.env` fait de même pour chaque commande, avec `true`, `keep-match` ou `keep-nomatch`, et `--no-discord false` publie tous les messages pour une seule commande.

- **`--no-prompt`** ne s'arrête jamais pour demander quoi que ce soit, pour les recherches que personne ne surveille, comme les scripts ou les tâches programmées. WerZatSong utilise ce que contient `.env`, et le webhook ou les clés de `--webhook-link`, `--audiotag-key` et `--musicbrainz-key` quand la commande les a. Sans webhook, rien n'est publié sur Discord, et WerZatSong le dit au démarrage. Sans la clé Audiotag ou AcoustID, cette recherche ne se lance pas et reçoit un avertissement, tandis que les autres se déroulent normalement. S'il ne reste aucun des modes choisis, WerZatSong s'arrête. `NO_PROMPT=true` dans `.env` fait de même pour chaque commande, et `--no-prompt false` demande comme d'habitude pour une seule commande.

Par exemple, avec un `.env` vide, ceci lance Audfprint et Shazam, saute MusicBrainz et Audiotag, et ne publie rien sur Discord:

```
node werzatsong.js --audfprint --musicbrainz --audiotag --shazam --no-prompt
```

Pour ajouter le webhook ou une clé plus tard, lancer WerZatSong une fois sans ces options et les coller quand ils sont demandés, ou les écrire directement dans [`.env`](#le-fichier-des-réglages-env).

### Plusieurs clés API

`AUDIOTAG_KEY` et `ACOUSTID_KEY` dans `.env` acceptent chacun une clé ou plusieurs, séparées par des virgules: `ACOUSTID_KEY=clé1,clé2,clé3`. Quand WerZatSong demande une clé, on peut en coller plusieurs de la même façon. Chaque mode utilise une clé à la fois, en commençant par la première, et la garde tant qu'elle fonctionne.

<details>
<summary><b>Comment les clés sont utilisées</b></summary>

<br>

- Quand une clé échoue, parce que le serveur a une panne, est occupé ou ne répond pas à temps, cette chanson est cherchée de nouveau avec la clé suivante. Quand toutes les clés échouent l'une après l'autre sur la même chanson, le mode passe à la chanson suivante, en repartant de la première clé.
- Une clé qu'Audiotag ou AcoustID n'accepte pas, comme la clé d'un compte Audiotag sans crédit restant, est laissée de côté jusqu'à la fin de la recherche. Quand il ne reste aucune clé, ce mode s'arrête et les autres continuent.
- Une erreur qui concerne la chanson elle-même n'est pas réessayée avec une autre clé: un fichier qu'Audiotag n'arrive pas à lire ou trouve trop court, ou une requête AcoustID refusée pour ce qu'elle demandait, comme une empreinte qu'il ne peut pas lire.
- Avec une seule clé, une requête AcoustID qui ne reçoit pas de réponse, ou qu'AcoustID refuse parce que son serveur a eu une panne, n'est pas disponible ou a reçu trop de demandes, est envoyée de nouveau jusqu'à deux fois, à 3 secondes d'intervalle.
- Une valeur qui n'est pas une clé reçoit un avertissement et est laissée de côté. Les messages ne montrent que les 4 derniers caractères de chaque clé.

</details>

### Clés API pour un seul lancement

`--audiotag-key` et `--musicbrainz-key` ajoutent des clés le temps d'un seul lancement, comme `--webhook-link` le fait pour le webhook. Ces clés ne sont pas enregistrées, et elles passent en premier: la recherche commence avec elles et passe aux clés de `.env` quand elles échouent. Avec elles, WerZatSong ne demande pas de clé, même quand `.env` n'en a pas:

```
node werzatsong.js --audiotag --musicbrainz --audiotag-key 0123456789abcdef0123456789abcdef --musicbrainz-key "AbCdE12345, FgHiJ67890"
```

- Chaque option accepte une clé ou plusieurs, séparées par des virgules, avec ou sans guillemets, vérifiées et utilisées comme décrit dans [Plusieurs clés API](#plusieurs-clés-api).

### Webhook, nom et image

Les messages Discord sont publiés sur le webhook de `.env`, sous le nom WerZatSong et avec son image. Chacun des trois peut être changé dans le [fichier des réglages,](#le-fichier-des-réglages-env) ou le temps d'un seul lancement avec une option, qui prend la place du réglage:

| Ce que cela change | Réglage dans `.env` | Option pour un seul lancement |
|---|---|---|
| Le webhook où les messages sont publiés | `WEBHOOK_URL` | `--webhook-link` |
| Le nom sous lequel ils sont publiés, de 1 à 80 caractères | `WEBHOOK_NAME` | `--webhook-name` |
| L'image à côté des messages, sous forme de lien vers une image sur les serveurs de Discord | `WEBHOOK_AVATAR` | `--webhook-avatar` |

Un `WEBHOOK_NAME` ou un `WEBHOOK_AVATAR` vide désigne le nom ou l'image de WerZatSong. Le lien après `--webhook-link` n'est pas enregistré, et avec cette option WerZatSong ne demande pas de webhook, même quand `.env` n'en a pas. Un nom avec des espaces peut s'écrire avec ou sans guillemets:

```
node werzatsong.js --audfprint --webhook-link "https://discord.com/api/webhooks/..." --webhook-name "Night Shift"
```

**Obtenir le lien d'une image**

Discord n'affiche qu'une image au format `.webp` dont le lien commence par `https://cdn.discordapp.com/icons/`, `https://cdn.discordapp.com/app-icons/` ou `https://cdn.discordapp.com/avatars/`: les liens des icônes de serveurs, des icônes d'applications et des photos de profil. WerZatSong enlève d'abord tout ce qui suit un `?` ou un `#`, comme une taille, et change `.png`, `.jpg` ou `.jpeg` à la fin en `.webp`. Ensuite, il n'accepte le lien que s'il se termine par `.webp`. Pour en obtenir un pour n'importe quelle image:

1. Sur [discord.com/developers/applications,](https://discord.com/developers/applications) créer une application avec **New Application** et téléverser l'image comme son **App Icon.**
2. Faire un clic droit sur l'icône dans cette page et copier l'adresse de l'image (**Copier l'adresse de l'image** ou un choix semblable, selon le navigateur).

Un `--webhook-link` qui n'est pas un lien de webhook Discord reçoit un avertissement, et rien n'est publié: le webhook de `.env` n'est pas utilisé à sa place, donc aucun message ne part vers un autre salon.

### Le mode Audiotag

Audiotag décompte du compte les secondes d'audio qu'il reçoit.

**Ce qui est envoyé pour chaque chanson**

| Ce que ça fait | Par défaut | Réglage dans `.env` |
|---|---|---|
| Combien de secondes de chaque chanson, depuis le début, vont à Audiotag | 180 | `AUDIOTAG_SECONDS` (de 15 à 180) |
| Une chanson plus courte que ce nombre de secondes est répétée jusqu'à durer autant, car Audiotag refuse l'audio trop court | 15 | `AUDIOTAG_MIN_SECONDS` (de 5 à 60) |

Moins de secondes font durer les secondes gratuites du compte pour plus de chansons, mais donnent à Audiotag moins de la chanson à reconnaître.

Audiotag accepte des fichiers jusqu'à 2 Mo, donc un MP3 plus petit est envoyé tel quel. Un MP3 plus grand, ou une chanson dans un autre format, est envoyé sous forme de copie en 8 kHz mono au format FLAC, qui compresse sans perte: 8 kHz mono est le format avec lequel travaille le moteur d'Audiotag. La copie contient autant de ces secondes qu'il en tient.

**Attentes entre les chansons**

Pour que le serveur d'Audiotag ne soit pas sollicité trop souvent depuis un seul ordinateur, WerZatSong espace les requêtes:

| Ce que ça fait | Par défaut | Réglages dans `.env` |
|---|---|---|
| Avant chaque chanson après la première, il attend un nombre de secondes aléatoire entre ces deux valeurs | 10 et 30 | `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX` (de 0 à 300; les deux à 0 pour ne pas attendre) |
| Chaque fois que ce nombre de chansons a été recherché avec la même clé, il fait une pause de ce nombre de secondes | 100 chansons, 300 secondes | `AUDIOTAG_PAUSE_AFTER` (de 0 à 1000; 0 pour aucune pause), `AUDIOTAG_PAUSE_SECONDS` (de 60 à 3600) |

Les chansons sont comptées d'une recherche à l'autre, dans `logs/_audiotag_usage.json`, où chaque clé n'est enregistrée que sous forme de hachage.

**Changer les réglages**

Chaque réglage va dans le [fichier des réglages](#le-fichier-des-réglages-env), par exemple `AUDIOTAG_SECONDS=60`. Pour un seul lancement, chacun a aussi une option du même nom en minuscules et avec des tirets, qui prend la place du réglage: `--audiotag-seconds 60` (voir [Toutes les options](#toutes-les-options)). Une valeur inutilisable, comme une valeur hors limites, est signalée quand elle serait utilisée, et la suivante prend sa place: la valeur de `.env`, puis celle par défaut.

**Erreurs**

Les clés qui échouent, ou qu'Audiotag n'accepte pas, sont traitées comme décrit dans [Plusieurs clés API](#plusieurs-clés-api). Une chanson qui se termine par une erreur ne reçoit pas de message "aucune correspondance trouvée" sur Discord.

### Le mode Shazam

Shazam peut répondre à une seule partie d'une chanson avec une correspondance assurée pour la mauvaise chanson. WerZatSong lui envoie donc des parties de 12 secondes réparties sur la chanson, du milieu vers les bords, et une chanson compte comme trouvée quand deux parties donnent la même chanson à des endroits qui concordent. Dans une chanson de moins de 24 secondes, deux parties ne tiennent pas côte à côte, donc une seule partie suffit. La recherche d'une chanson s'arrête dès qu'elle compte comme trouvée. Une chanson de 24 secondes ou plus trouvée par une seule partie va dans le fichier de résultats, mais n'est pas publiée.

À côté de la chanson, WerZatSong affiche une vidéo YouTube quand Shazam en a une, pour comparer les deux à l'oreille. La vidéo est cherchée d'après les noms de la chanson et de l'artiste, donc ça peut être une autre version ou, avec un titre courant comme "Untitled", une tout autre chanson. Elle ne dit pas si la correspondance est bonne.

**Combien de parties sont envoyées**

| Ce que ça fait | Par défaut | Réglage dans `.env` |
|---|---|---|
| Combien de parties de chaque chanson vont au plus à Shazam | Autant qu'il en faut pour couvrir la chanson, 30 au plus | `SHAZAM_MAX_WINDOWS` (de 1 à 100) |
| Après combien de parties sans aucune correspondance la chanson est prise pour une que Shazam ne connaît pas | La moitié des parties qui couvrent la chanson, arrondie à l'unité supérieure, 5 au moins et 15 au plus | `SHAZAM_GIVE_UP_AFTER` (de 1 à 100) |

Les parties qui couvrent une chanson sont une pour chaque tranche de 12 secondes, plus une pour un dernier morceau plus court: 30 parties couvrent 6 minutes. Elles sont réparties de façon égale sur la chanson, donc elles peuvent se chevaucher: d'une chanson de 19 secondes sont envoyées les 12 premières secondes et les 12 dernières. Une chanson de 12 secondes ou moins est envoyée entière, en une seule partie, et une chanson de plus de 6 minutes reçoit 30 parties séparées par des intervalles. Avec les valeurs par défaut:

| Durée de la chanson | Parties au plus | Parties essayées quand aucune ne trouve rien |
|---|---|---|
| 12 secondes ou moins | 1 | 1 |
| 24 secondes | 2 | 2 |
| 1 minute | 5 | 5 |
| 2 minutes | 10 | 5 |
| 3 minutes | 15 | 8 |
| 4 minutes | 20 | 10 |
| 5 minutes | 25 | 13 |
| 6 minutes ou plus | 30 | 15 |

**Attentes entre les parties**

Shazam limite les requêtes quand il reçoit plus de quelques parties rapprochées. WerZatSong lui envoie donc au plus 3 parties en 60 secondes, à au moins 2 secondes d'intervalle, en comptant les parties envoyées juste avant, y compris par les recherches précédentes. À ce rythme, 15 parties prennent au moins 4 minutes, et 30 parties au moins 9.

**Changer les réglages**

Chaque réglage va dans le [fichier des réglages](#le-fichier-des-réglages-env), par exemple `SHAZAM_MAX_WINDOWS=10`. Pour un seul lancement, chacun a aussi une option du même nom en minuscules et avec des tirets, qui prend la place du réglage: `--shazam-max-windows 10` (voir [Toutes les options](#toutes-les-options)). Une valeur inutilisable, comme une valeur hors limites, est signalée quand elle serait utilisée, et la suivante prend sa place: la valeur de `.env`, puis celle par défaut.

<details>
<summary><b>Quand Shazam limite les requêtes ou ne répond pas</b></summary>

<br>

Quand Shazam limite les requêtes depuis l'ordinateur (HTTP 429), est injoignable ou ne répond pas dans les 30 secondes, WerZatSong attend et redemande la même partie, après des pauses de 60, 120 et 300 secondes. Chaque limite allonge aussi de 30 secondes les 60 du rythme ci-dessus, jusqu'à 180, jusqu'à la fin de la recherche. S'il échoue encore après la dernière pause, la chanson n'a pas de résultat et le mode Shazam s'arrête, tandis que les autres modes continuent.

</details>

---

## Comprendre les résultats

Pour chaque chanson, chaque mode publie un message sur Discord: ce qu'il a trouvé, ou "aucune correspondance trouvée". Dans une recherche de plus de 30 fichiers, Audfprint publie à la place un seul message pour toute la recherche (voir [Audfprint sur Discord](#audfprint-sur-discord)). Les résultats publiés sur Discord sont les plus fiables, les moins susceptibles d'être des faux positifs.

Chaque recherche a aussi son propre dossier dans `logs`, nommé d'après la date et l'heure de son lancement (par exemple `logs/2026-11-25_14-03-51`). Chaque mode qui trouve quelque chose y écrit un fichier texte par chanson, faux positifs compris, et chaque recherche écrit trois fichiers pour toute la recherche, nommés d'après la même date et la même heure:

| Fichier | Ce qu'il contient |
|---|---|
| `<nom du fichier>.musicbrainz.txt` | Une ligne par correspondance, avec son score et le lien vers la piste sur AcoustID |
| `<nom du fichier>.audiotag.txt` | La correspondance telle qu'Audiotag l'envoie |
| `<nom du fichier>.shazam.txt` | La chanson trouvée par Shazam, avec son lien Shazam et, quand il y en a une, une vidéo YouTube |
| `<nom du fichier>.audfprint.txt` | Tous les candidats, ceux qui ont le plus de hachages alignés en premier (voir [Comment lire une entrée d'Audfprint](#comment-lire-une-entrée-daudfprint)) |
| `!summary_<date et heure>.txt` | Les correspondances de chaque mode et une légende des colonnes d'Audfprint (voir [Les fichiers de toute la recherche](#les-fichiers-de-toute-la-recherche)) |
| `!summary_high_matches_<date et heure>.txt` | Toutes les correspondances d'Audfprint, sous forme de tableau |
| `!summary_low_matches_<date et heure>.txt` | Tous les candidats borderline d'Audfprint, sous forme de tableau |

![Entrées d'un fichier de résultats d'Audfprint](../images/results.jpg)

### Journaux d'activité

Les modes MusicBrainz, Audiotag et Shazam écrivent aussi deux journaux chacun dans le même dossier, qu'ils trouvent quelque chose ou non: un journal d'activité avec une ligne par chanson, et un journal de débogage avec chaque réponse du service telle qu'elle est arrivée. Les clés API n'y apparaissent que par leurs 4 derniers caractères.

| Mode | Journal d'activité (une ligne par chanson) | Journal de débogage (chaque réponse telle qu'elle est arrivée) |
|---|---|---|
| MusicBrainz | `_musicbrainz_activity.jsonl`, avec les correspondances, les pistes avec un score inférieur à 60% et le nombre de requêtes AcoustID restées sans réponse | `_musicbrainz_debug.jsonl` |
| Audiotag | `_audiotag_activity.jsonl`, avec ce qu'Audiotag a répondu, la correspondance ou l'erreur, combien de secondes il a reçues, et le format et la taille du fichier envoyé | `_audiotag_debug.jsonl` |
| Shazam | `_shazam_activity.jsonl`, avec la durée de la chanson, les deux limites de sa recherche et ce qu'a obtenu chaque partie essayée | `_shazam_debug.jsonl` |

### Les étiquettes d'Audfprint

| Étiquette | Signification | Publiée sur Discord |
|---|---|---|
| **TRÈS FORTE** | Presque certainement le même enregistrement | Oui |
| **FORTE** | Très probablement le même enregistrement | Oui |
| **PROBABLE** | Probable, mais à écouter | Oui |
| **BORDERLINE** | À vérifier à la main | Non, elle va dans `!summary_low_matches` |
| **NON TROUVÉE** | Sous tous les seuils, listée pour être complet | Non, seulement dans le fichier de la chanson |

Les trois premières étiquettes viennent de trois échelles, chacune une façon de juger une correspondance, et quand plusieurs en donnent une, la plus haute compte:

- **Par la part:** chaque palier demande un nombre de hachages alignés et une part des hachages bruts (cons%), et moins il y a de hachages, plus la part doit être élevée. Rien sous 2% ne compte.
- **Par le hasard:** des fichiers sans rapport alignent aussi quelques hachages, environ 3 + 0,35 × √bruts. Plus une correspondance dépasse ce nombre de fois, plus elle est forte, mais une correspondance avec peu de hachages alignés ne peut pas avoir les étiquettes les plus hautes de cette façon.
- **Par la séparation:** une vraie correspondance s'aligne en général à un seul endroit, alors qu'une correspondance due au hasard s'aligne à peu près aussi bien à plusieurs. Plus une correspondance a de hachages alignés de plus que le meilleur autre endroit de la paire, plus elle est forte.

Ce qui n'obtient aucune des trois est BORDERLINE quand cela reste au moins 1,5 fois au-dessus du hasard, ou quand au moins 6 de ses hachages sont alignés et font au moins la moitié des bruts.

`--ladder` choisit les échelles d'une seule commande: `all`, ou une ou plusieurs de `share`, `chance` et `separation` (échelle A, B et C dans `!summary`), par exemple `--ladder share, separation`. `LADDER` dans `.env` fait de même pour chaque recherche. Une correspondance que seule une échelle laissée de côté étiquetterait est BORDERLINE ou NON TROUVÉE, selon la règle ci-dessus. `legacy` donne les étiquettes de la version 3.2.0: seulement l'échelle par la part, et BORDERLINE pour une correspondance qu'elle n'étiquette pas mais qui a au moins 10 hachages alignés à 2% ou plus, ou au moins 65 sous 2%. Avec `chance` ou `separation`, par exemple `--ladder legacy, chance`, celles-ci ajoutent leurs étiquettes, et ce qu'aucune n'étiquette suit cette règle pour BORDERLINE.

<details>
<summary><b>Les seuils exacts</b></summary>

<br>

Par la part, le premier palier qu'atteint une correspondance donne son étiquette:

| Hachages alignés | cons% | Étiquette |
|---|---|---|
| 65 ou plus | 2 ou plus | TRÈS FORTE |
| 45 ou plus | 2 ou plus | FORTE |
| 40 ou plus | 3 ou plus | FORTE |
| 25 ou plus | 5 ou plus | PROBABLE |
| 20 ou plus | 6 ou plus | PROBABLE |
| 17 ou plus | 7 ou plus | PROBABLE |
| 15 ou plus | 8 ou plus | PROBABLE |
| 13 ou plus | 10 ou plus | PROBABLE |

Par le hasard, le nombre de fois au-dessus du hasard est alignés ÷ (3 + 0,35 × √bruts), où la partie entre parenthèses n'est jamais plus grande que bruts ni plus petite que 1:

| Fois au-dessus du hasard | Étiquette | Hachages alignés nécessaires |
|---|---|---|
| 8 ou plus | TRÈS FORTE | 65 |
| 4 ou plus | FORTE | 40 |
| 2,5 ou plus | PROBABLE | 13 |

Une correspondance qui a moins de hachages alignés que son étiquette n'en demande reçoit la plus haute étiquette qu'ils atteignent, et BORDERLINE sous 13.

Par la séparation, l'écart est le nombre de hachages alignés moins celui du meilleur autre endroit de la paire, à au moins 5 pas de temps (environ 0,12 s) de la correspondance:

| Écart | Étiquette |
|---|---|
| 14 ou plus | TRÈS FORTE |
| 12 ou plus | FORTE |
| 11 ou plus | PROBABLE |

</details>

### Comment lire une entrée d'Audfprint

Chaque entrée d'un fichier d'Audfprint tient sur trois lignes:

```
[TRÈS FORTE] 59 alignés / 61 bruts (96.72%) | x1 | #0 | example-pack-vol-12.pklz | offset 31.27s
Some Song.mp3 (files/@channel/Some Song.mp3)
Crédits: empreintes réalisées par Personne #1 (feuille) | suggéré par Personne #2 (feuille)
```

La première ligne décrit la correspondance:

| Champ | Signification |
|---|---|
| **ÉTIQUETTE** | À quel point la correspondance est probable (voir le tableau ci-dessus). |
| **alignés** | Les hachages correspondants qui s'alignent dans le temps. C'est la preuve principale, mais des chansons sans rapport en alignent aussi par hasard, et d'autant plus que **bruts** est élevé: se fier à l'étiquette. |
| **bruts** | Tous les hachages que le fichier cherché et la correspondance ont en commun, alignés ou non. |
| **cons%** | Alignés divisé par bruts. Les fichiers sans rapport n'atteignent une part élevée que quand bruts est petit, et les étiquettes en tiennent compte. |
| **hits** | Combien de fois les deux fichiers se sont révélés alignés. |
| **rank** | La place de la correspondance dans le premier classement d'Audfprint. C'est une information utile, pas une mesure de fiabilité. |
| **fichier pklz** | Le fichier PKLZ d'où vient la correspondance. |
| **offset** | L'endroit où le fichier cherché s'aligne avec la correspondance, en secondes. Une valeur négative veut dire que le fichier cherché commence plus tôt. |

La deuxième ligne est la chanson trouvée, avec le chemin qu'elle avait quand ses empreintes ont été réalisées, et la troisième ligne donne les [crédits.](#crédits-des-pklz)

`--log compact`, ou `LOG_STYLE=compact` dans `.env`, met plutôt chaque entrée sur une seule ligne, avec les mêmes champs sous une forme plus courte:

```
[TRÈS FORTE] [59/61 | 96.72% | x1 | #0 | 31.27s | example-pack-vol-12.pklz]: Some Song.mp3 | files/@channel/Some Song.mp3 | Crédits: empreintes réalisées par Personne #1 (feuille); suggéré par Personne #2 (feuille)
```

La mise en page vaut pour les fichiers des chansons, `!summary` et les messages Discord. Avec la mise en page compacte, les fichiers des chansons n'ont pas de légende, et celle de `!summary` explique la ligne.

### Après une correspondance

Audfprint montre le nom que le fichier trouvé avait quand ses empreintes ont été réalisées. Souvent il contient l'artiste et le titre, mais certaines sources nomment leurs fichiers par numéro:

| Nom | Ce que c'est | Où regarder |
|---|---|---|
| `WZS708014-solved.mp3` | Une publication sur [WatZatSong,](https://www.watzatsong.com) où l'on demande quelle est une chanson. `708014` est le numéro de la publication, et `-solved` veut dire qu'elle a reçu une réponse | `https://www.watzatsong.com/en/name-that-tune/708014.html`, avec le numéro de la correspondance à la place de `708014` |

Une correspondance dit que l'enregistrement est le même, pas que son nom est le bon. Les chansons lostwave sont souvent mises en ligne sous un surnom, et Shazam répond alors avec ce surnom: mieux vaut vérifier le nom avant de considérer une chanson comme résolue.

### Les fichiers de toute la recherche

`!summary` contient, dans cet ordre:

1. Les réglages avec lesquels la recherche a été lancée, et les seuils des étiquettes.
2. Une légende qui explique chaque colonne des entrées d'Audfprint.
3. Ce que les autres modes ont trouvé, chanson par chanson.
4. Les correspondances d'Audfprint, TRÈS FORTE, FORTE ou PROBABLE, chacune avec ses crédits.
5. La couverture: les fichiers de la base de données qui n'ont pas pu être cherchés, les chansons sans aucun candidat, et les chansons qui ont des candidats, mais aucun TRÈS FORTE, FORTE ou PROBABLE.

`--summary-order`, ou `SUMMARY_ORDER` dans `.env`, règle l'ordre des correspondances d'Audfprint:

| Ordre | Comment les correspondances sont listées |
|---|---|
| `song` (par défaut) | Chanson par chanson, par nom, avec les correspondances de chaque chanson sous son nom |
| `strongest` | Toutes dans une seule liste, celles qui ont le plus de hachages alignés en premier, chacune avec le nom de sa chanson |

Les deux tableaux sont du texte séparé par des tabulations, pour Excel et les autres tableurs: `!summary_high_matches` liste toutes les correspondances, et `!summary_low_matches` tous les candidats BORDERLINE, une ligne chacun, avec les crédits dans la dernière colonne. Leurs nombres ont une virgule décimale. À côté de l'étiquette, `ladder_a`, `ladder_b` et `ladder_c` montrent l'étiquette que chaque échelle donne à elle seule, même pour une échelle laissée de côté par `--ladder`.

Toutes les correspondances et tous les candidats borderline de la recherche sont dans ces fichiers, donc les fichiers des chansons d'une grande recherche peuvent être supprimés une fois ces fichiers gardés.

À la fin de la recherche, le terminal liste les chansons dont le meilleur candidat est TRÈS FORTE ou FORTE, puis compte les chansons dont le meilleur candidat est plus faible et celles sans aucun candidat.

### Audfprint sur Discord

`--webhook-style`, ou `WEBHOOK_STYLE` dans `.env`, règle la façon dont les résultats d'Audfprint arrivent sur Discord:

| Style | Ce qui est publié |
|---|---|
| `songs` | Un message pour chaque chanson: ce qu'Audfprint a trouvé, ou "aucune correspondance trouvée" |
| `summary` | Un seul message à la fin de la recherche, avec la meilleure correspondance de chaque chanson et `!summary` en pièce jointe |

Sans l'un ni l'autre, une recherche de 30 fichiers au plus utilise `songs`, et une plus grande `summary`. Les autres modes publient un message pour chaque chanson dans les deux styles.

Le message `summary` dit combien de chansons ont une correspondance, puis donne la meilleure correspondance de chacune sur deux lignes, celles qui ont le plus de hachages alignés en premier, autant que le message peut en contenir. Un `!summary` de plus de 8 Mio est envoyé en plusieurs parties, un message chacune. Avec `--no-discord keep-match`, le message n'est envoyé que s'il y a une correspondance, et avec `--no-discord keep-nomatch` seulement s'il n'y en a aucune.

---

## Crédits des PKLZ

Les fichiers PKLZ sont faits par des membres de la communauté, et cela demande beaucoup de travail. Trouver de bonnes sources à suggérer n'est pas simple non plus. Chaque entrée d'Audfprint se termine par les crédits:

- **empreintes réalisées par** → qui a fait le fichier PKLZ: la personne qui a réservé la source sur la [feuille Lostwave Fingerprints.](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) Quand une ligne nomme plusieurs personnes qui ont chacune fait leurs propres fichiers, chaque fichier ne reçoit que celle qui l'a fait. Quand la feuille ne le dit pas, le nom du fichier ou de son dossier peut le dire.

- **empreintes peut-être réalisées par** → seulement une supposition, utilisée quand rien de sûr n'est connu.

- **suggéré par** → qui a suggéré la source, quand la feuille le dit avec certitude.

- **scraping réalisé par** → pour un fichier PKLZ de ReverbNation, qui a téléchargé ses chansons depuis ReverbNation, à la place de *suggéré par*. Chaque ligne ReverbNation de la feuille nomme qui a réservé une plage d'ID ReverbNation, et l'ID d'une chanson est son nom de fichier, comme `7002397.mp3`: la ligne dont la plage contient l'ID donne les noms, sinon la ligne du fichier PKLZ. Qui a réalisé les empreintes de ces fichiers vient du chemin de la chanson, qui contient le dossier de la personne qui les a faites, et non de la feuille.

- **aucun crédit connu pour ce pklz** → rien ne dit qui a fait le fichier ni qui en a suggéré la source.

Ce qui n'est pas connu est omis, donc `Crédits: empreintes réalisées par Personne #1 (feuille)` veut dire qu'on ne sait pas avec certitude qui a suggéré cette source. Les fichiers de résultats donnent aussi le lien de la feuille, pour que chaque crédit puisse y être vérifié.

### D'où vient chaque crédit

Chaque partie de la ligne se termine par son origine. La feuille Lostwave Fingerprints est la source principale, utilisée avec des suppositions expérimentales d'après les autres. `credits-overrides.tsv` passe avant la feuille, et le fichier de crédits d'un paquet passe avant toutes.

| Fin | D'où vient le crédit |
|---|---|
| `(fichier de crédits)` | Le fichier de crédits fourni avec le paquet |
| `(credits-overrides.tsv)` | Le fichier `credits-overrides.tsv` de cet ordinateur |
| `(feuille)` | La feuille Lostwave Fingerprints |
| `(wzs.cosine.club)` | Le dossier d'une personne sur wzs.cosine.club |
| `(liste intégrée)` | Les listes de fichiers PKLZ fournies avec WerZatSong |
| `(nom du fichier)` | Le nom du fichier PKLZ |
| `(dossier de la base de données)` | Le dossier où se trouve le fichier PKLZ, dans `database` |
| `(chemin de la chanson)` | Le chemin qu'avait la chanson trouvée quand ses empreintes ont été réalisées |

### Fichiers de crédits

Un paquet de fichiers PKLZ peut avoir un fichier de crédits, un petit fichier `.wzsc` à côté des fichiers PKLZ qui dit qui en a fait les empreintes et qui en a suggéré la source, pour tout le paquet ou pour des fichiers précis. WerZatSong lit chaque fichier de crédits du dossier `database`:

- Les noms pour tout le paquet valent pour chaque fichier PKLZ du dossier du fichier de crédits et des dossiers qu'il contient.
- Chaque fichier qu'il liste est aussi retrouvé par sa somme de contrôle n'importe où dans le dossier `database`, donc renommer un fichier ou déplacer ailleurs le fichier de crédits ne change rien.
- Ce qu'un fichier de crédits ne dit pas, comme qui a suggéré une source, vient quand même de la feuille quand la feuille le dit avec certitude.
- Quand des fichiers de crédits à plusieurs niveaux du dossier `database` couvrent le même fichier PKLZ, le plus proche du fichier passe en premier.

Pour créer le fichier de crédits d'un paquet, taper `npm run credits:file -- <dossier> --fingerprinted-by <nom>`, et ajouter `--suggested-by <nom>` pour qui a suggéré la source. L'un des deux suffit, et les deux peuvent être répétés pour plusieurs personnes.

La commande liste chaque fichier PKLZ du dossier et des dossiers qu'il contient, avec sa taille et sa somme de contrôle, et enregistre le fichier de crédits sous le nom `<nom du dossier>.wzsc` dans ce dossier. `--output` l'enregistre ailleurs: dans un dossier, ou comme fichier, auquel `.wzsc` est ajouté quand son nom ne se termine pas ainsi. Un fichier de crédits enregistré hors du dossier du paquet écrit les noms sur chaque fichier PKLZ qu'il liste, et ne vaut donc que pour ces fichiers, pas pour les autres autour.

[**WZSC File Creator**](https://github.com/LostwaveItalia/WZSCFileCreator) crée aussi des fichiers de crédits, sans WerZatSong: étape par étape, avec des noms pour certains fichiers choisis par numéro ou par motif ou tapés dans un tableur, et avec une vérification de ce que reçoit chaque fichier PKLZ.

### Mettre à jour les crédits

Les crédits sont fournis avec WerZatSong, dans `resources/credits/pklz-credits.tsv`. Ce fichier est mis à jour avec la feuille toutes les heures, donc mettre WerZatSong à jour apporte aussi les crédits les plus récents. Une recherche ne télécharge jamais rien, et quand des crédits manquent, WerZatSong le dit à la fin.

Pour avoir tout de suite ce que dit la feuille, double-cliquer sur **`update-credits.cmd`** sous Windows, ou taper **`sh update-credits.sh`** sous macOS et Linux (`npm run credits:update` fonctionne partout). Il lit la feuille, cherche par leur nom les fichiers PKLZ du dossier `database` et complète les crédits manquants dans les fichiers de résultats déjà présents dans `logs`, quelle que soit la langue dans laquelle ils ont été écrits. Les noms déjà présents ne sont jamais changés.

`-- --save <fichier>` garde une copie de la feuille, et `-- --logs <dossier>` ou `-- --database <dossier>` utilisent d'autres dossiers (avec les fichiers de crédits de cette base de données).

Pour corriger ou ajouter un crédit sur un seul ordinateur, créer **`credits-overrides.tsv`** dans le dossier de WerZatSong, avec une ligne par fichier PKLZ: son nom, puis qui en a fait les empreintes, qui l'a réservé et qui l'a suggéré, séparés par des tabulations (plusieurs noms séparés par `, `).

Pour ajouter des crédits pour tout le monde, remplir la feuille: les colonnes claimed by, suggested by et PKLZ filename sont tout ce dont WerZatSong a besoin.

### Quand la feuille change

| Changement | Ce qui se passe |
|---|---|
| Une nouvelle ligne | Elle est ajoutée. |
| Une ligne modifiée | Ce qu'elle dit maintenant remplace ce qu'elle disait avant. Une cellule vidée garde le nom qu'elle avait. |
| Une ligne supprimée | Elle reste connue. Chaque ligne que la feuille a jamais eue est gardée dans le fichier des crédits, donc une ligne retirée de la feuille n'emporte aucun crédit avec elle. |
| Des lignes, des onglets ou des colonnes déplacés | Rien ne change. Une ligne est reconnue par ce dont elle parle (l'ID de sa chaîne YouTube, sinon son URL, son titre, sa plage d'ID ou son tag, et le type d'onglet où elle se trouve), pas par sa place, et les colonnes sont trouvées par leurs en-têtes. |
| La feuille vidée ou supprimée | Rien n'est perdu, pour la même raison. |
| La feuille qui nomme soudain quelqu'un d'autre pour beaucoup de sources à la fois (plus de 5% de ses lignes, ou plus de 200 quand c'est davantage), comme le ferait une feuille abîmée ou vandalisée | Rien n'est changé, et la mise à jour explique pourquoi. Si les changements sont justes, la taper de nouveau avec `--force` (`npm run credits:update -- --force`). |

<details>
<summary><b>Garder les crédits à jour (pour qui s'occupe de WerZatSong)</b></summary>

<br>

Ces commandes fonctionnent aussi avec `--language`.

- **`.github/workflows/update-credits.yml`** → toutes les heures, GitHub lit la feuille, lance `npm run credits:build` et fait un commit de `resources/credits/pklz-credits.tsv` quand quelque chose a changé. Si la feuille nomme quelqu'un d'autre pour beaucoup de sources à la fois, le workflow échoue. Quand ces changements sont justes, lancer le workflow à la main depuis l'onglet **Actions** en cochant *force.*

- **`npm run credits:build`** → la même chose, à la main. Il recherche de nouveau chaque fichier PKLZ du fichier des crédits et n'enlève jamais rien. `-- --sheet <fichier ou lien>` lit une copie téléchargée de la feuille (`.xlsx`, son export HTML ou des fichiers `.csv`) ou un autre lien. `-- --fresh --list <fichier> --list <fichier>` reconstruit le fichier à partir de listes de fichiers PKLZ (arborescences de dossiers de la base de données ou un chemin par ligne, de la plus récente à la plus ancienne), qui doivent inclure le contenu des archives dans lesquelles arrivent certains fichiers, comme les lots de ReverbNation. `--report <fichier>` écrit aussi d'où vient chaque crédit. Il se termine avec le code de sortie 3 quand la feuille ne peut pas être téléchargée.

- **`npm run credits:report -- --database <dossier>`** → liste les crédits que recevrait chaque fichier PKLZ d'un dossier, fichiers de crédits qu'il contient compris, et comment chacun a été trouvé. `--tree <fichier>` lit plutôt les noms dans une liste, et `--logs <dossier>` passe en revue les fichiers de résultats déjà présents.

Le lien de la feuille est `CREDITS_SHEET` en haut de `utils/credits.js`. La feuille est seulement lue, donc elle doit rester partagée avec "Tous les utilisateurs disposant du lien" en lecture. Les règles pour les noms sont dans `utils/creditsRules.js`:

- `PEOPLE`: le nom que les crédits affichent pour chaque pseudo.
- `FAMILIES`: les paquets dont on connaît les auteurs (y ajouter un paquet quand quelqu'un dit qu'il est à lui).
- `SHEET_MAKERS`: les noms de la feuille dont les fichiers PKLZ sont tous faits par les mêmes personnes, quel que soit qui a réservé leurs lignes.
- `NAMING_STYLES`: les styles de noms de fichiers qu'une seule personne utilise.
- `NAMED_MAKERS`: les façons de nommer les fichiers PKLZ qui disent qui les a faits.
- `PATH_MAKERS`: les chemins de chansons enregistrés qui disent qui a fait un fichier PKLZ.
- `OWN_FOLDERS`: les dossiers dont tous les fichiers PKLZ sont faits par une seule personne.
- `FOLDER_FAMILIES`: les dossiers qui contiennent les fichiers PKLZ d'une personne, qui ne donnent jamais que *peut-être.*

</details>

---

## Toutes les options

Les options se placent après `node werzatsong.js`.

- `--help` (ou `-h`) les liste toutes. Avec des noms d'options après, avec ou sans leurs tirets, il ne liste que celles-là: `--help webhook-name audfprint`.
- `--version` (ou `-v`) affiche la version.
- `--help`, `--version`, `--update`, `--check` et `--folders` font leur travail et s'arrêtent, quoi que dise le reste de la commande, donc aucune recherche ne démarre. Quand une commande en contient plusieurs, seule la première compte.

| Option | Ce qu'elle fait | Par défaut |
|---|---|---|
| `--audfprint` | Cherche avec le mode Audfprint. Une recherche a besoin d'au moins un des quatre modes. | `AUDFPRINT` dans `.env`, sinon pas utilisé |
| `--audiotag` | Cherche avec le mode Audiotag. | `AUDIOTAG` dans `.env`, sinon pas utilisé |
| `--musicbrainz` | Cherche avec le mode MusicBrainz. | `MUSICBRAINZ` dans `.env`, sinon pas utilisé |
| `--shazam` | Cherche avec le mode Shazam. | `SHAZAM` dans `.env`, sinon pas utilisé |
| `--trim <secondes>` | N'utilise que le début de chaque chanson, par exemple `--trim 60`, coupé du fichier sans l'encoder à nouveau. Les longs enregistrements se cherchent plus vite. `--trim 0` utilise la chanson entière. | `TRIM` dans `.env`, sinon la chanson entière |
| `--input <dossier>` | Recherche les chansons d'un autre dossier, par exemple `--input "D:/enregistrements"` ou `--input ~/Musique/inconnues`. Un chemin relatif part du dossier où la commande est tapée. | `INPUT_FOLDER` dans `.env`, sinon `input` |
| `--move-searched [mots] [dossier]` | À la fin de la recherche, déplace les fichiers qui ont reçu une réponse des modes choisis avec `all`, `with-audfprint`, `with-audiotag`, `with-musicbrainz` ou `with-shazam`, dans ce dossier ou dans un nouveau dossier dans `searched` à l'intérieur du dossier d'entrée (voir [Déplacer les fichiers recherchés](#déplacer-les-fichiers-recherchés)). | `MOVE_SEARCHED` dans `.env`, sinon aucun fichier n'est déplacé |
| `--language <langue>`, `-l` | La langue de tout ce que WerZatSong affiche et écrit (voir [Langues](#langues)). | `LANGUAGE` dans `.env`, sinon anglais |
| `--no-prompt` | Ne s'arrête jamais pour demander quoi que ce soit, dans une recherche ou une mise à jour (voir [Lancer sans webhook ou sans clé API](#lancer-sans-webhook-ou-sans-clé-api)). | `NO_PROMPT` dans `.env`, sinon il demande ce qui manque |
| `--check` | Vérifie la configuration (voir [Premier lancement](#4-premier-lancement)). | |
| `--update [mot]`, `-u` | Met à jour WerZatSong. `from-fork`, `force` et `from-fork-force` changent la source et ce qui compte, et les deux mots du fork peuvent être suivis d'un autre fork (voir [Mettre à jour WerZatSong](#mettre-à-jour-werzatsong)). | la version la plus récente |
| **Discord** | | |
| `--no-discord [all \| keep-match \| keep-nomatch]` | Ne publie rien sur Discord, ou, si c'est précisé, seulement certains messages (voir [Lancer sans webhook ou sans clé API](#lancer-sans-webhook-ou-sans-clé-api)). | `NO_DISCORD` dans `.env`, sinon tous les messages sont publiés |
| `--webhook-link <lien>` | Publie les messages Discord de ce lancement sur ce webhook, qui n'est pas enregistré (voir [Webhook, nom et image](#webhook-nom-et-image)). | `WEBHOOK_URL` dans `.env` |
| `--webhook-name <nom>` | Le nom sous lequel les messages Discord de ce lancement sont publiés, de 1 à 80 caractères. | `WEBHOOK_NAME` dans `.env`, sinon WerZatSong |
| `--webhook-avatar <lien>` | L'image à côté des messages Discord de ce lancement, sous forme de lien vers une image sur les serveurs de Discord. | `WEBHOOK_AVATAR` dans `.env`, sinon celle de WerZatSong |
| `--webhook-style <style>` | La façon dont les résultats d'Audfprint arrivent sur Discord: `songs` ou `summary` (voir [Audfprint sur Discord](#audfprint-sur-discord)). | `WEBHOOK_STYLE` dans `.env`, sinon `songs` jusqu'à 30 fichiers et `summary` au-delà |
| **Audfprint** | | |
| `--folders` | Liste les dossiers de la base de données acceptés par `--folder`, chacun avec le nombre de fichiers PKLZ que parcourt sa recherche. | |
| `--folder <dossier>` | Cherche seulement dans un dossier de `database`, par exemple `--folder "indie-rock"`. Son chemin s'écrit à partir du dossier `database` (`--folder "genres/indie-rock"`, avec `/` ou `\`), ou simplement son nom quand un seul dossier le porte. Les majuscules et les minuscules ne comptent pas. | `FOLDER` dans `.env`, sinon toute la base de données |
| `--threads <nombre>` | Combien de fichiers de la base de données sont cherchés en même temps, de 1 au nombre de fils du processeur de l'ordinateur. Moins sont utilisés quand la mémoire manque (voir `MEMORY_KEPT_FREE_GB`). | `THREADS` dans `.env`, sinon les fils du processeur moins ceux que les autres programmes occupent au début de la recherche, en leur laissant au moins 2 |
| `--shifts <1-8>` | Le soin avec lequel les empreintes des chansons sont réalisées. Plus c'est haut, plus il trouve, mais plus c'est lent, et `--shifts 2` cherche plus vite. | `SHIFTS` dans `.env`, sinon 4 |
| `--shard-timeout <minutes>` | Combien de temps un fichier de la base de données peut prendre avant d'être arrêté et signalé comme raté. | `SHARD_TIMEOUT` dans `.env`, sinon 15, ou aucune limite dans une recherche de plus de 30 fichiers ou de fichiers `.afpt` et `.afpk` seuls |
| `--no-song-limit` | Permet à une recherche avec Audfprint seul de prendre n'importe quel nombre de chansons et de fichiers `.afpt` et `.afpk` (voir [Rechercher des chansons](#rechercher-des-chansons)). | `NO_SONG_LIMIT` dans `.env`, sinon 30 fichiers au plus |
| `--log <format>` | La mise en page de chaque correspondance d'Audfprint: `verbose` ou `compact` (voir [Comment lire une entrée d'Audfprint](#comment-lire-une-entrée-daudfprint)). | `LOG_STYLE` dans `.env`, sinon `verbose` |
| `--summary-order <ordre>` | L'ordre des correspondances d'Audfprint dans `!summary`: `song` ou `strongest` (voir [Les fichiers de toute la recherche](#les-fichiers-de-toute-la-recherche)). | `SUMMARY_ORDER` dans `.env`, sinon `song` |
| `--ladder <échelles>` | Les échelles qui donnent les étiquettes d'Audfprint: `all`, ou une ou plusieurs de `share`, `chance`, `separation` et `legacy` (voir [Les étiquettes d'Audfprint](#les-étiquettes-daudfprint)). | `LADDER` dans `.env`, sinon `all` |
| `--resume` | Reprend une recherche interrompue (voir plus bas). | |
| `--analyze-only` | Écrit à nouveau les rapports de la dernière recherche Audfprint, sans chercher (voir plus bas). | |
| `--merge <dossier>` | Maintenance de la base de données (voir plus bas). | |
| **MusicBrainz** | | |
| `--musicbrainz-key <clés>` | Ajoute ces clés AcoustID, une ou plusieurs séparées par des virgules, avant celles de `ACOUSTID_KEY`, pour ce lancement (voir [Clés API pour un seul lancement](#clés-api-pour-un-seul-lancement)). | |
| `--duration <min:max>` | Les durées de chansons, en secondes, que MusicBrainz cherche (de 30 à 600). Pour une chanson courte, essayer `"30:200"`, pour une longue `"300:600"`. | `DURATION` dans `.env`, sinon `"140:360"` |
| `--extension <secondes>` | Aide quand le début de la chanson doit mieux s'aligner, par exemple quand l'enregistrement commence en retard: essayer `--extension 15` si le début semble décalé d'environ 15 secondes (25 au maximum). | `EXTENSION` dans `.env`, sinon 10 |
| **Audiotag** | | |
| `--audiotag-key <clés>` | Ajoute ces clés Audiotag, une ou plusieurs séparées par des virgules, avant celles de `AUDIOTAG_KEY`, pour ce lancement (voir [Clés API pour un seul lancement](#clés-api-pour-un-seul-lancement)). | |
| `--audiotag-seconds <15-180>` | Combien de secondes de chaque chanson, depuis le début, vont à Audiotag (voir [Le mode Audiotag](#le-mode-audiotag)). | `AUDIOTAG_SECONDS` dans `.env`, sinon 180 |
| `--audiotag-min-seconds <5-60>` | Une chanson plus courte que ce nombre de secondes est répétée jusqu'à durer autant. | `AUDIOTAG_MIN_SECONDS` dans `.env`, sinon 15 |
| `--audiotag-cooldown-min <0-300>` | L'attente la plus courte, en secondes, avant chaque chanson après la première. | `AUDIOTAG_COOLDOWN_MIN` dans `.env`, sinon 10 |
| `--audiotag-cooldown-max <0-300>` | L'attente la plus longue, en secondes, avant chaque chanson après la première. Chaque attente est un nombre de secondes aléatoire entre les deux. | `AUDIOTAG_COOLDOWN_MAX` dans `.env`, sinon 30 |
| `--audiotag-pause-after <0-1000>` | Une pause chaque fois que ce nombre de chansons a été recherché avec la même clé, 0 pour aucune pause. | `AUDIOTAG_PAUSE_AFTER` dans `.env`, sinon 100 |
| `--audiotag-pause-seconds <60-3600>` | Combien de secondes dure cette pause. | `AUDIOTAG_PAUSE_SECONDS` dans `.env`, sinon 300 |
| **Shazam** | | |
| `--shazam-max-windows <1-100>` | Combien de parties de 12 secondes de chaque chanson vont au plus à Shazam (voir [Le mode Shazam](#le-mode-shazam)). | `SHAZAM_MAX_WINDOWS` dans `.env`, sinon autant qu'il en faut pour couvrir la chanson, 30 au plus |
| `--shazam-give-up-after <1-100>` | Après combien de parties sans aucune correspondance la chanson est prise pour une que Shazam ne connaît pas. | `SHAZAM_GIVE_UP_AFTER` dans `.env`, sinon la moitié des parties qui couvrent la chanson, arrondie à l'unité supérieure, 5 au moins et 15 au plus |

### Écrire les options

- Les options commencent par `--`, sauf `-h`, `-v`, `-u` et `-l`. Leurs noms ne tiennent compte ni des majuscules ni des tirets ou tirets bas entre leurs mots: `--AUDFPRINT`, `--Move-Searched`, `--moveSearched`, `--move_searched` et `-L` fonctionnent tous. Il en va de même pour les options des commandes des crédits, de `update-werzatsong.cmd` et de `update-werzatsong.sh`.
- Les mots de `--no-discord`, `--language`, `--move-searched`, `--log`, `--summary-order`, `--webhook-style`, `--ladder` et `--update` ne tiennent pas compte des majuscules non plus, comme `KEEP-MATCH`, `With-Shazam` ou `From-Fork`, tout comme `true` et `false`. Les dossiers, les noms, les liens et les clés sont utilisés tels qu'ils sont écrits.
- `false` après une option désactive son réglage de `.env` pour une seule commande: `--shazam false` laisse Shazam de côté quand `.env` contient `SHAZAM=true`, et il en va de même pour les autres modes, `--no-prompt`, `--no-song-limit`, `--no-discord` et `--move-searched`. Parmi les options avec une valeur, `--trim 0` cherche la chanson entière, et `--folder` sans rien après lui toute la base de données.
- Une valeur avec des espaces, comme un nom, un dossier ou une liste de clés API ou d'échelles, peut s'écrire avec ou sans guillemets: après `--webhook-name`, `--input`, `--folder`, `--move-searched`, `--merge`, `--language`, `--audiotag-key`, `--musicbrainz-key` et `--ladder`, les mots jusqu'à l'option suivante forment la valeur, avec un espace entre eux.
- Les guillemets restent nécessaires pour les caractères que le terminal lit lui-même, comme `&` ou `|`. Sous Windows, un chemin entre guillemets s'écrit sans barre oblique inverse finale: `"D:\mes chansons"`, et non `"D:\mes chansons\"`.

### Reprendre une recherche interrompue: `--resume`

Si une recherche avec Audfprint s'arrête en cours de route (la fenêtre a été fermée, l'ordinateur a redémarré, elle a planté), taper:

```
node werzatsong.js --audfprint --resume
```

Seuls les fichiers de la base de données qu'elle n'avait pas terminés sont cherchés, puis tout est rapporté comme d'habitude. Cela ne fonctionne que si aucune autre recherche n'a été lancée entre-temps, parce qu'une nouvelle recherche remplace ce dont `--resume` a besoin. Il liste aussi les chansons que les autres modes n'avaient pas encore atteintes, pour une nouvelle recherche.

Quand la recherche interrompue déplaçait des fichiers, avec `--move-searched` ou `MOVE_SEARCHED`, ses fichiers sont déplacés à la fin comme elle l'indiquait, dans son dossier: les réponses que les autres modes ont données avant l'arrêt comptent, et les fichiers qui en attendent encore une restent. Un `--move-searched` tapé avec `--resume` prend sa place, avec ses propres mots et son propre dossier, alors que `MOVE_SEARCHED` ne compte pas pour `--resume`.

### Écrire à nouveau les rapports: `--analyze-only`

`--analyze-only` écrit à nouveau les rapports de la dernière recherche Audfprint à partir de ce qu'elle a trouvé, sans rien chercher:

```
node werzatsong.js --analyze-only --log compact
```

Les rapports vont dans un nouveau dossier de `logs`, dans la mise en page de `--log`, l'ordre de `--summary-order` et avec les échelles de `--ladder` (ou de leurs réglages), et sur Discord comme d'habitude, dans le style de `--webhook-style`. Cela sert quand WerZatSong a été fermé pendant qu'il écrivait les rapports, pour les avoir dans une autre mise en page, un autre ordre ou avec d'autres échelles, ou après la suppression des fichiers des chansons. Une recherche arrêtée en cours de route est rapportée jusqu'où elle est allée, et `--resume` peut encore la terminer ensuite. Comme `--resume`, cela ne fonctionne que si aucune autre recherche n'a été lancée entre-temps, et aucun autre mode n'est lancé.

### Fusionner les fichiers de la base de données: `--merge`

`--merge <dossier>` réunit les fichiers PKLZ d'un dossier de `database` en quelques gros shards, puis s'arrête. Le dossier se désigne comme avec `--folder`, ou `""` pour tout le dossier `database`, et les shards vont dans un nouveau dossier `<dossier>__merged` à côté de lui.

`--shard-files <nombre>` (64 par défaut) définit combien de fichiers PKLZ vont dans chaque shard, et `--max-dropped <pourcentage>` (3 par défaut) écarte un shard qui perdrait plus que cette part de ses hachages. Chaque shard reçoit à côté de lui un petit fichier `.sources.json` qui retient de quel fichier PKLZ venait chaque chanson, pour que les correspondances du shard gardent leurs [crédits.](#crédits-des-pklz)

### Accélérer Audfprint

- **isal:** installé avec les autres paquets Python (`pip install -r requirements.txt`), il rend le chargement des fichiers de la base de données environ trois fois plus rapide.
- **`--no-song-limit`:** Audfprint lit chaque fichier de la base de données une fois par recherche, donc avec Audfprint seul, une recherche de toutes les chansons prend moins de temps que plusieurs recherches de 30.
- **Avec les modes en ligne:** quand `--audfprint` est dans la commande avec `--musicbrainz`, `--audiotag` ou `--shazam`, ceux-ci cherchent pendant qu'Audfprint lit la base de données, donc toute la recherche dure à peu près autant que le plus lent des deux. Pour chaque chanson, les modes en ligne se suivent: d'abord MusicBrainz, puis Audiotag, puis Shazam.
- **`--webhook-style summary`:** un seul message Discord remplace un message par chanson, et WerZatSong attend 2 secondes avant chaque message. C'est le style par défaut dans une recherche de plus de 30 fichiers.
- **`--folder`** et **`--shifts 2`** accélèrent Audfprint (voir [Toutes les options](#toutes-les-options)), et le [fichier des réglages](#le-fichier-des-réglages-env) contient les autres réglages qui changent sa vitesse.

---

## Le fichier des réglages (.env)

WerZatSong garde ses réglages dans le fichier `.env` de son dossier. Il s'ouvre avec n'importe quel éditeur de texte (le Bloc-notes sous Windows, TextEdit sous macOS, gedit, Kate ou nano sous Linux). La première recherche crée `.env` comme copie de `.env.example`, qui liste chaque réglage ci-dessous avec une note sur ce qu'il prend. Sous macOS et Linux, `.env` est caché, comme tout fichier dont le nom commence par un point: **Cmd+Maj+.** l'affiche dans le Finder, et **Ctrl+H** dans la plupart des gestionnaires de fichiers de Linux.

Chaque ligne est `NOM=valeur`, et une ligne qui commence par `#` est une note, que WerZatSong ignore. Une valeur vide veut dire la valeur par défaut, tout comme un réglage sans ligne dans `.env`, dont la ligne peut y être copiée depuis `.env.example`. Une valeur peut s'écrire avec ou sans guillemets, y compris un chemin avec des espaces, des barres obliques inverses ou un `#`, et un `#` après une espace commence une note en fin de ligne.

La plupart des réglages sont une option réglée pour toutes les recherches, comme `SHIFTS=2` pour `--shifts 2`, et l'option tapée dans une commande prend leur place pour cette commande. Les options qui font une seule chose puis s'arrêtent, comme `--resume` ou `--check`, n'ont pas de réglage. Un dossier qui ne peut pas être utilisé, ou un mot de `NO_DISCORD` que WerZatSong n'a pas, arrête WerZatSong avant la recherche.

| Réglage | Ce que c'est |
|---|---|
| `WEBHOOK_URL` | Le webhook Discord où les résultats sont publiés. |
| `WEBHOOK_NAME`, `WEBHOOK_AVATAR` | *Facultatifs:* le nom sous lequel les messages sont publiés et le lien vers leur image, ceux de WerZatSong s'ils sont vides (voir [Webhook, nom et image](#webhook-nom-et-image)). |
| `NO_DISCORD` | *Facultatif:* `true` ne publie rien sur Discord, comme `--no-discord`, et `keep-match` ou `keep-nomatch` ne publient qu'une partie des messages (voir [Lancer sans webhook ou sans clé API](#lancer-sans-webhook-ou-sans-clé-api)). Tous les messages sont publiés s'il est vide. |
| `AUDIOTAG_KEY` | La clé Audiotag, ou plusieurs séparées par des virgules, utilisées une à la fois (voir [Plusieurs clés API](#plusieurs-clés-api)). `--audiotag-key` ajoute des clés pour un seul lancement. |
| `ACOUSTID_KEY` | La clé AcoustID, ou plusieurs séparées par des virgules, utilisées une à la fois (voir [Plusieurs clés API](#plusieurs-clés-api)). `--musicbrainz-key` ajoute des clés pour un seul lancement. |
| `LANGUAGE` | *Facultatif:* la langue de chaque commande sans `--language`, par exemple `LANGUAGE=Français` ou `LANGUAGE=fr` (voir [Langues](#langues)). |
| `AUDFPRINT`, `AUDIOTAG`, `MUSICBRAINZ`, `SHAZAM` | *Facultatifs:* `true` utilise le mode dans toutes les recherches, comme son option (voir [Rechercher des chansons](#rechercher-des-chansons)). |
| `NO_PROMPT` | *Facultatif:* `true` ne s'arrête jamais pour demander quoi que ce soit, dans une recherche ou une mise à jour, comme `--no-prompt`. |
| `TRIM` | *Facultatif:* combien de secondes de chaque chanson sont cherchées, depuis le début, comme avec `--trim`. La chanson entière s'il est vide ou `0`. |
| `MOVE_SEARCHED` | *Facultatif:* déplace les fichiers de chaque recherche, comme `--move-searched`: `true`, ou ses mots et son dossier (voir [Déplacer les fichiers recherchés](#déplacer-les-fichiers-recherchés)). Rien n'est déplacé s'il est vide. |
| `INPUT_FOLDER` | *Facultatif:* le dossier des chansons à rechercher au lieu de `input`, pour toutes les recherches sans `--input`. Un chemin relatif part du dossier de WerZatSong, et `~` est le dossier personnel. Un dossier indiqué ici n'est jamais créé: s'il manque, n'est pas un dossier ou se trouve dans un des dossiers que WerZatSong vide (`temp`, `processed` et `precomputed`), la recherche s'arrête et le dit. |
| `DATABASE_FOLDER` | *Facultatif:* le dossier des fichiers PKLZ au lieu de `database`, par exemple sur un autre disque (voir [Ajouter la base de données d'empreintes](#5-ajouter-la-base-de-données-dempreintes)), écrit comme `INPUT_FOLDER`. S'il manque, le mode Audfprint s'arrête et le dit. |
| `NODE_COMMAND`, `PYTHON_COMMAND`, `FFMPEG_COMMAND` | La façon de lancer Node.js, Python et FFmpeg (normalement `node`, `python` et `ffmpeg`). Pour un programme qui n'est pas dans le PATH, écrire son chemin complet, par exemple `C:\ffmpeg\bin\ffmpeg.exe` ou `/opt/homebrew/bin/ffmpeg`. |
| `AUDIOTAG_SECONDS`, `AUDIOTAG_MIN_SECONDS`, `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX`, `AUDIOTAG_PAUSE_AFTER`, `AUDIOTAG_PAUSE_SECONDS` | *Facultatifs:* la part de chaque chanson qui va à Audiotag, et combien de temps WerZatSong attend entre deux chansons (voir [Le mode Audiotag](#le-mode-audiotag)). |
| `DURATION`, `EXTENSION` | *Facultatifs:* `--duration` et `--extension` pour toutes les recherches, écrits de la même façon (voir [Toutes les options](#toutes-les-options)). |
| `SHAZAM_MAX_WINDOWS`, `SHAZAM_GIVE_UP_AFTER` | *Facultatifs:* combien de parties de chaque chanson vont au plus à Shazam, et après combien de parties sans aucune correspondance la chanson est prise pour une que Shazam ne connaît pas (voir [Le mode Shazam](#le-mode-shazam)). |
| `FOLDER`, `SHIFTS`, `SHARD_TIMEOUT` | *Facultatifs:* `--folder`, `--shifts` et `--shard-timeout` pour toutes les recherches, écrits de la même façon (voir [Toutes les options](#toutes-les-options)). |
| `THREADS` | *Facultatif:* combien de fichiers de la base de données sont cherchés en même temps, pour toutes les recherches sans `--threads`: de 1 au nombre de fils du processeur de l'ordinateur. Si vide, les fils du processeur moins ceux que les autres programmes occupent au début de la recherche, en leur laissant au moins 2, et une ligne au début de la recherche donne les nombres. Moins sont utilisés quand la mémoire manque (voir `MEMORY_KEPT_FREE_GB`). |
| `MEMORY_KEPT_FREE_GB` | *Facultatif:* combien de mémoire, en Go, reste libre pour les autres programmes en plus de ce qu'ils utilisent déjà (de 0 à 64, 4 si vide). WerZatSong compte pour chaque fichier de la base de données cherché en même temps 0,5 Go, plus la taille du plus gros fichier de la base de données de la recherche, plus autant pour le fichier suivant lu à l'avance (96 Mo au plus), plus 64 Mo pour les empreintes des chansons. Donc quand la mémoire manque, moins de fichiers sont cherchés à la fois, jamais moins d'un, et un avertissement le signale. |
| `NO_SONG_LIMIT` | *Facultatif:* `true` permet à toutes les recherches avec Audfprint seul de prendre n'importe quel nombre de chansons et de fichiers `.afpt` et `.afpk`, comme `--no-song-limit` pour une seule commande. Vide ou `false`, il garde la limite de 30 fichiers. |
| `LOG_STYLE` | *Facultatif:* la mise en page de chaque correspondance d'Audfprint, `verbose` ou `compact`, et `verbose` si vide (voir [Comment lire une entrée d'Audfprint](#comment-lire-une-entrée-daudfprint)). |
| `SUMMARY_ORDER` | *Facultatif:* l'ordre des correspondances d'Audfprint dans `!summary`, `song` ou `strongest`, et `song` si vide (voir [Les fichiers de toute la recherche](#les-fichiers-de-toute-la-recherche)). |
| `LADDER` | *Facultatif:* les échelles qui donnent les étiquettes d'Audfprint, écrites comme avec `--ladder`, et `all` si vide (voir [Les étiquettes d'Audfprint](#les-étiquettes-daudfprint)). |
| `WEBHOOK_STYLE` | *Facultatif:* la façon dont les résultats d'Audfprint arrivent sur Discord, `songs` ou `summary`. Si vide, `songs` jusqu'à 30 fichiers et `summary` au-delà (voir [Audfprint sur Discord](#audfprint-sur-discord)). |
| `SEQUENTIAL_MODES=on` | *Facultatif:* lance les modes en ligne d'abord et Audfprint ensuite, au lieu de tout en même temps. |
| `FAST_INFLATE=off` | *Facultatif:* n'utilise pas isal même quand il est installé. |
| `VERIFY_CHECKSUMS=always` | *Facultatif:* vérifie à chaque recherche que chaque fichier de la base de données n'est pas abîmé. Sans ce réglage (et sans isal), chaque fichier est vérifié la première fois qu'il est lu, puis environ une fois par mois, tant qu'il ne change pas. Avec isal, chaque fichier est de toute façon vérifié à chaque fois. |
| `DISK_PRIORITY=normal` | *Facultatif, Windows seulement:* lit la base de données en priorité normale même quand WerZatSong hérite d'une priorité de disque basse du programme qui l'a lancé, ce qui ralentit beaucoup une recherche. |

> [!CAUTION]
> Le fichier `.env` contient les clés et le webhook. Il ne faut jamais le partager: toute personne qui a l'adresse du webhook peut écrire dans ce salon.

---

## Mettre à jour WerZatSong

`node werzatsong.js --update` (ou `-u`) cherche une version plus récente, dit laquelle il a trouvée et demande avant de changer quoi que ce soit. Double-cliquer sur `update-werzatsong.cmd` (Windows) ou taper `sh update-werzatsong.sh` (macOS et Linux) fait la même chose. WerZatSong ne cherche jamais de mises à jour de lui-même, et avec `--no-prompt`, ou `NO_PROMPT=true` dans `.env`, la mise à jour se fait sans demander.

La façon dont les nouveaux fichiers arrivent dépend de la façon dont le dossier a été téléchargé:

- **Un dossier téléchargé en ZIP** reçoit les fichiers de la version la plus récente depuis GitHub. Seuls les fichiers nouveaux ou différents sont écrits, et le reste du dossier reste tel quel. La mise à jour n'écrit jamais dans `.env`, `database`, `logs`, `cache`, `input` ou `credits-overrides.tsv`, et un `DATABASE_FOLDER` défini dans `utils/consts.js` est conservé. Si la mise à jour s'arrête en cours de route, la relancer la termine.
- **Un dossier cloné avec Git** est mis à jour avec Git (`git fetch`, puis `git merge --ff-only`), depuis la branche qu'il suit. Si la mise à jour change un fichier modifié dans le dossier, Git s'arrête avant de changer quoi que ce soit et nomme le fichier.

Seule une version plus récente que celle du dossier compte. Quand la mise à jour change `package.json`, `package-lock.json` ou `requirements.txt`, `npm install` ou `pip install -r requirements.txt` se lance tout seul. Chaque mise à jour apporte aussi les [crédits](#mettre-à-jour-les-crédits) les plus récents.

![--update ne trouvant aucune version plus récente](../images/update.jpg)

**Choisir vers quoi mettre à jour**

Un mot après `--update`, `update-werzatsong.cmd` ou `update-werzatsong.sh` change la provenance des nouveaux fichiers, ou ceux qui comptent:

| Mot | Met à jour vers |
|---|---|
| aucun | La version la plus récente de WerZatSong, depuis sa page GitHub, ou depuis la branche que suit un dossier Git |
| `from-fork` | La version la plus récente d'un fork de WerZatSong: [LostwaveItalia/WerZatSong](https://github.com/LostwaveItalia/WerZatSong), ou un autre écrit après le mot |
| `force` | Les derniers fichiers de WerZatSong, quel que soit leur numéro de version |
| `from-fork-force` | Les derniers fichiers de ce fork, quel que soit leur numéro de version |

```
node werzatsong.js --update from-fork
update-werzatsong.cmd force
```

- Après `from-fork` ou `from-fork-force`, un autre fork peut s'écrire, sous la forme `compte/nom` ou de son lien GitHub, comme `--update from-fork compte/WerZatSong`. Sans fork indiqué, c'est celui défini comme `UPDATE_FORK_REPOSITORY` dans `utils/consts.js`. Les fichiers d'un fork viennent de sa branche `main`.
- Des changements peuvent arriver sur GitHub avant un nouveau numéro de version. Sans `force` ou `from-fork-force`, ils attendent la version suivante. Quand ce qui est en ligne a le même numéro de version que le dossier mais en diffère, la mise à jour le dit et indique le mot qui l'apporte.
- Dans un dossier téléchargé en ZIP, les deux mots `force` écrivent chaque fichier qui diffère. Quand la source a une version plus ancienne que celle du dossier, ils reviennent à celle-ci, mais jamais à une version plus ancienne que la v3.1.1.
- Dans un dossier cloné avec Git, les deux mots `force` apportent chaque nouveau commit. Git ne fait qu'avancer, donc un dossier avec des commits que la source n'a pas reste tel quel, et la mise à jour le dit.

Pour mettre à jour à la main à la place:

1. Télécharger la nouvelle version en ZIP.
2. Dans le dossier de WerZatSong, **garder** `.env`, `database`, `logs`, `cache` et `credits-overrides.tsv` (s'il existe), et **remplacer tout le reste** par les nouveaux fichiers. Remplacer seulement une partie des fichiers mélange l'ancien et le nouveau code, ce qui mène à des erreurs qui ressemblent à des bugs.
3. Taper de nouveau `npm install` et `pip install -r requirements.txt`.

Avec Git, les étapes 1 et 2 se résument à `git pull` dans le dossier de WerZatSong.

---

## Quand quelque chose ne marche pas

<details>
<summary><b>"... n'est pas reconnu en tant que commande interne ou externe" ou "command not found"</b></summary>

<br>

Le système ne trouve pas ce programme. Voir l'[étape 1 de l'installation,](#1-installer-les-programmes-dont-werzatsong-a-besoin) puis ouvrir une nouvelle fenêtre de terminal.

</details>

<details>
<summary><b>"Trop de fichiers audio!" ou "Trop de fichiers!", avec une limite de 30 fichiers par recherche</b></summary>

<br>

Chercher le reste dans un deuxième lot: `--move-searched` met de côté ceux déjà recherchés. Une recherche de fichiers `.afpt` et `.afpk` seuls n'a pas de limite, et une recherche avec Audfprint seul accepte n'importe quel nombre de fichiers avec `--no-song-limit` (voir [Rechercher des chansons](#rechercher-des-chansons)).

</details>

<details>
<summary><b>"Échec de la lecture de l'audio de ..."</b></summary>

<br>

FFmpeg n'a pas pu lire ce fichier: il est peut-être endommagé, sans audio, ou dans un format pour lequel ce FFmpeg n'a pas été compilé. Les autres fichiers sont quand même recherchés. Le convertir à la main avec un autre programme, puis mettre le fichier converti dans le dossier d'entrée, marche aussi.

</details>

<details>
<summary><b>"... utilise déjà cette installation de WerZatSong"</b></summary>

<br>

Une autre recherche tourne encore depuis le même dossier, peut-être dans une autre fenêtre. Attendre qu'elle se termine.

</details>

<details>
<summary><b>L'URL du webhook ou une clé API "n'est pas valide"</b></summary>

<br>

La copier de nouveau depuis Discord ou le site, sans espaces. Une URL de webhook commence toujours par `https://discord.com/api/webhooks/` suivi de son propre code. Les clés déjà enregistrées peuvent être corrigées dans le [fichier des réglages.](#le-fichier-des-réglages-env)

</details>

<details>
<summary><b>Rien n'arrive sur Discord</b></summary>

<br>

Vérifier `WEBHOOK_URL` dans le [fichier des réglages](#le-fichier-des-réglages-env), ou le lien après `--webhook-link`, et que ni la commande n'a `--no-discord` ni `.env` un `NO_DISCORD`. Si le webhook a été supprimé dans Discord, en créer un nouveau. Avec `--webhook-style summary`, et dans une recherche de plus de 30 fichiers, Audfprint ne publie qu'à la fin de la recherche.

</details>

<details>
<summary><b>Un fichier "est trop court ou silencieux pour être traité" et est ignoré</b></summary>

<br>

L'enregistrement est trop court ou presque silencieux pour une empreinte. Les autres fichiers sont quand même cherchés.

</details>

<details>
<summary><b>"Rien à reprendre"</b></summary>

<br>

Il n'y a aucune recherche interrompue à reprendre (voir [`--resume`](#reprendre-une-recherche-interrompue---resume)). Lancer une recherche normale.

</details>

<details>
<summary><b>"Rien à analyser"</b></summary>

<br>

`temp` ne contient aucune recherche Audfprint dont les rapports peuvent être écrits à nouveau (voir [`--analyze-only`](#écrire-à-nouveau-les-rapports---analyze-only)), ou la dernière a été lancée par une version précédente de WerZatSong. Lancer une recherche normale.

</details>

<details>
<summary><b>"Un chemin entre guillemets se termine par une barre oblique inverse"</b></summary>

<br>

Sous Windows, avec `"D:\mes chansons\"`, l'Invite de commandes et Windows PowerShell 5.1 collent le chemin aux options qui le suivent. WerZatSong le corrige quand il le peut, et sinon s'arrête avant de chercher quoi que ce soit. Écrire le chemin sans la barre oblique inverse finale, `"D:\mes chansons"`, ou avec `/` (`"D:/mes chansons/"`).

</details>

<details>
<summary><b>Dans PowerShell, une commande <code>npm run</code> ne reçoit pas ses options</b></summary>

<br>

PowerShell enlève le `--` qui transmet les options à la commande, et les commandes des crédits le signalent. L'écrire deux fois (`npm run credits:file -- -- <dossier> --fingerprinted-by <nom>`), ou taper la commande dans l'Invite de commandes.

</details>

<details>
<summary><b>Un crédit semble faux ou manque</b></summary>

<br>

Vérifier la ligne du fichier PKLZ sur la [feuille Lostwave Fingerprints](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) et la corriger là, ou ajouter une ligne à `credits-overrides.tsv` pour cet ordinateur seulement (voir [Mettre à jour les crédits](#mettre-à-jour-les-crédits)).

</details>

<details>
<summary><b>Sur macOS, le mode Shazam échoue toujours avec "CERTIFICATE_VERIFY_FAILED"</b></summary>

<br>

Le Python de python.org ne peut pas vérifier les connexions sécurisées tant que **Install Certificates.command** n'a pas été lancé une fois: double-cliquer dessus dans le dossier de Python dans **Applications** (par exemple **Python 3.14**), puis chercher à nouveau. Le Python de Homebrew n'en a pas besoin.

</details>

<details>
<summary><b>Sur macOS, le mode MusicBrainz échoue toujours, ou "fpcalc_macos" ne peut pas être ouvert</b></summary>

<br>

Le mode MusicBrainz crée ses empreintes avec `libs/fpcalc/fpcalc_macos`, et macOS bloque la première fois qu'il est lancé un programme d'un développeur non identifié arrivé dans un fichier ZIP téléchargé. L'autoriser dans **Réglages Système** → **Confidentialité et sécurité,** puis chercher à nouveau. Une copie faite avec `git clone` n'est pas bloquée.

</details>

**Tout le reste:** [le signaler](https://github.com/Nel80s/WerZatSong/issues/new/choose) avec le formulaire de rapport de bug, avec tout ce que le terminal a affiché et ce que dit `node werzatsong.js --check`. Le terminal peut couper le début d'une longue sortie: ajouter `> output.txt 2>&1` à la fin de la commande garde tout dans `output.txt`, prêt à joindre.

---

## Crédits de développement

Développé par **Nel** avec la contribution de **Numerophobe,** **AzureBlast** et **Mystic65.**

Retravaillé par **some random account,** **EierkuchenHD** et **Mystic65.**

Traduction en français par **jacktorrance_overlook.**

---

## Licence

WerZatSong est distribué sous [licence MIT.](../LICENSE) Les programmes fournis dans `libs` gardent leurs propres licences: [audfprint](https://github.com/dpwe/audfprint) (`libs/audfprint`) de Dan Ellis, sous licence MIT, et fpcalc (`libs/fpcalc`) du projet [Chromaprint](https://github.com/acoustid/chromaprint), sous licence LGPL 2.1.
