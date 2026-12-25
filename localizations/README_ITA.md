<div align="center">

# WerZatSong

**Identificare canzoni da file audio con diversi metodi di riconoscimento.**

[![Stelle](https://img.shields.io/github/stars/Nel80s/WerZatSong?style=flat-square&logo=github&label=stelle)](https://github.com/Nel80s/WerZatSong/stargazers)
[![Fork](https://img.shields.io/github/forks/Nel80s/WerZatSong?style=flat-square&logo=github&label=fork)](https://github.com/Nel80s/WerZatSong/network/members)
[![Ultimo aggiornamento](https://img.shields.io/github/last-commit/Nel80s/WerZatSong?style=flat-square&label=ultimo%20aggiornamento)](https://github.com/Nel80s/WerZatSong/commits/main)
[![Commit](https://img.shields.io/github/commit-activity/t/Nel80s/WerZatSong?style=flat-square&label=commit)](https://github.com/Nel80s/WerZatSong/commits/main)
![Dimensione del codice](https://img.shields.io/github/languages/code-size/Nel80s/WerZatSong?style=flat-square&label=codice)
[![Segnalazioni aperte](https://img.shields.io/github/issues/Nel80s/WerZatSong?style=flat-square&label=segnalazioni%20aperte)](https://github.com/Nel80s/WerZatSong/issues)

![Piattaforma](https://img.shields.io/badge/piattaforma-Windows%20%7C%20macOS%20%7C%20Linux-0078D6?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-necessario-007808?style=flat-square&logo=ffmpeg&logoColor=white)
![Risultati su Discord](https://img.shields.io/badge/risultati-Discord-5865F2?style=flat-square&logo=discord&logoColor=white)
![Lingue](https://img.shields.io/badge/lingue-EN%20%7C%20FR%20%7C%20IT%20%7C%20PT-555555?style=flat-square)

[English](../README.md) · [Français](README_FRA.md) · **Italiano** · [Português](README_POR.md)

![WerZatSong che avvia tutte e quattro le modalità su tre canzoni](../images/preview-1.jpg)

![La fine dello stesso comando, con quello che ha trovato ogni modalità](../images/preview-2.jpg)

</div>

---

**WerZatSong** serve per i file audio di cui non si conoscono titolo e artista. Le registrazioni vanno in una cartella, un comando avvia la ricerca e WerZatSong le cerca con un massimo di quattro modalità di ricerca. Quello che trova viene salvato in dei file di testo sul computer e può anche essere pubblicato in un canale Discord.

| Modalità | Come cerca | Serve |
|---|---|---|
| **Audfprint** | Confronta le canzoni con una grande raccolta di PKLZ fatti dalla community, sul computer stesso | Il database dei PKLZ |
| **Audiotag** | Online, su audiotag.info | Una chiave gratuita di Audiotag |
| **MusicBrainz** | Online, nel database di AcoustID e MusicBrainz | Una chiave gratuita di AcoustID |
| **Shazam** | Online, con Shazam, tramite shazamio, un client non ufficiale di Shazam | Niente di più |

Una ricerca può usare una di queste quattro modalità o più di una insieme. Audfprint lavora interamente sul computer, mentre le altre tre inviano le registrazioni a quei servizi online.
WerZatSong funziona su Windows, macOS e Linux, in inglese, francese, italiano e portoghese.

---

## Indice

**Per iniziare**

- [Guida rapida](#guida-rapida)
  - [La prima volta](#la-prima-volta)
  - [Ogni ricerca](#ogni-ricerca)
- [Installazione](#installazione)
  - [1. Installare i programmi che servono a WerZatSong](#1-installare-i-programmi-che-servono-a-werzatsong)
  - [2. Scaricare e installare WerZatSong](#2-scaricare-e-installare-werzatsong)
  - [3. (Facoltativo) Ottenere un webhook di Discord e le chiavi API](#3-facoltativo-ottenere-un-webhook-di-discord-e-le-chiavi-api)
  - [4. Primo avvio](#4-primo-avvio)
  - [5. Aggiungere il database dei PKLZ](#5-aggiungere-il-database-dei-pklz)

**Usare WerZatSong**

- [Cercare le canzoni](#cercare-le-canzoni)
  - [Spostare i file cercati](#spostare-i-file-cercati)
  - [Lingue](#lingue)
  - [Senza webhook o senza una chiave API](#senza-webhook-o-senza-una-chiave-api)
  - [Più chiavi API](#più-chiavi-api)
  - [Chiavi API per un solo comando](#chiavi-api-per-un-solo-comando)
  - [Webhook, nome e immagine](#webhook-nome-e-immagine)
  - [La modalità Audiotag](#la-modalità-audiotag)
  - [La modalità Shazam](#la-modalità-shazam)
- [Capire i risultati](#capire-i-risultati)
  - [Log delle attività](#log-delle-attività)
  - [Le etichette di Audfprint](#le-etichette-di-audfprint)
  - [Come si legge una voce di Audfprint](#come-si-legge-una-voce-di-audfprint)
  - [Dopo una corrispondenza](#dopo-una-corrispondenza)
  - [I file di tutta la ricerca](#i-file-di-tutta-la-ricerca)
  - [Audfprint su Discord](#audfprint-su-discord)
- [Crediti dei PKLZ](#crediti-dei-pklz)
  - [Da dove viene ogni credito](#da-dove-viene-ogni-credito)
  - [File dei crediti](#file-dei-crediti)
  - [Aggiornare i crediti](#aggiornare-i-crediti)
  - [Quando il foglio cambia](#quando-il-foglio-cambia)

**Opzioni e impostazioni**

- [Tutte le opzioni](#tutte-le-opzioni)
  - [Scrivere le opzioni](#scrivere-le-opzioni)
  - [Riprendere una ricerca interrotta: `--resume`](#riprendere-una-ricerca-interrotta---resume)
  - [Riscrivere i resoconti: `--analyze-only`](#riscrivere-i-resoconti---analyze-only)
  - [Unire i file del database: `--merge`](#unire-i-file-del-database---merge)
  - [Velocizzare Audfprint](#velocizzare-audfprint)
- [Il file delle impostazioni (.env)](#il-file-delle-impostazioni-env)

**Aggiornamenti e aiuto**

- [Aggiornare WerZatSong](#aggiornare-werzatsong)
- [Quando qualcosa va storto](#quando-qualcosa-va-storto)

**Crediti e licenza**

- [Crediti di sviluppo](#crediti-di-sviluppo)
- [Licenza](#licenza)

---

## Guida rapida

### La prima volta

1. **Installare** Node.js 22 o superiore, Python 3.13 o superiore e FFmpeg ([passaggio 1](#1-installare-i-programmi-che-servono-a-werzatsong)).
2. **Scaricare** WerZatSong, estrarlo, aprire un terminale nella sua cartella e digitare `npm install`, poi `pip install -r requirements.txt` ([passaggio 2](#2-scaricare-e-installare-werzatsong)).
3. **Ottenere** un webhook di Discord per i risultati, e le chiavi gratuite delle modalità Audiotag e MusicBrainz. Questo passaggio è facoltativo ([passaggio 3](#3-facoltativo-ottenere-un-webhook-di-discord-e-le-chiavi-api)).
4. **Avviare** WerZatSong una volta con le modalità volute, ad esempio `node werzatsong.js --audfprint --shazam`, e incollare quello che chiede, o premere Invio per continuare senza Discord ([passaggio 4](#4-primo-avvio)).
5. **Scaricare** il database dei PKLZ da wzs.cosine.club ed estrarlo nella cartella `database`, per la modalità Audfprint ([passaggio 5](#5-aggiungere-il-database-dei-pklz)).

### Ogni ricerca

1. **Mettere** fino a 30 canzoni nella cartella `input` ([Cercare le canzoni](#cercare-le-canzoni)).
2. **Avviare** la ricerca con le modalità volute, ad esempio tutte e quattro: `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam`.
3. **Aspettare** "Ricerca completata!", poi leggere i risultati su Discord o nella cartella `logs` ([Capire i risultati](#capire-i-risultati)).
4. **Svuotare** la cartella `input` prima della ricerca successiva.

> Un'installazione già presente si aggiorna con `node werzatsong.js --update` (vedere [Aggiornare WerZatSong](#aggiornare-werzatsong)).

---

## Installazione

### 1. Installare i programmi che servono a WerZatSong

WerZatSong ha bisogno di questi programmi gratuiti:

| Programma | A cosa serve |
|---|---|
| [**Node.js**](https://nodejs.org) 22 o superiore (la versione **LTS**) | Fa funzionare WerZatSong |
| [**Python**](https://www.python.org/downloads) 3.13 o superiore | Crea i fingerprint e fa funzionare la modalità Shazam |
| [**FFmpeg**](https://ffmpeg.org/download.html) | Legge e accorcia i file audio |

Il modo più rapido su **Windows** è aprire il **Prompt dei comandi** (premere il tasto Windows, digitare `cmd`, premere Invio) e digitare questi comandi uno alla volta:

```
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.14
winget install Gyan.FFmpeg
```

Digitare di nuovo gli stessi comandi più avanti aggiorna i programmi, e ogni tanto ne vale la pena: FFmpeg e Python ricevono correzioni di sicurezza, e FFmpeg apre file che arrivano da sconosciuti.

Windows su processori ARM (come i portatili Snapdragon) ha bisogno anche di Rust e dei Build Tools per C++, spiegati più sotto in *Installarli a mano*, perché lì alcuni pacchetti Python non hanno una versione già pronta.

Su **macOS** li installa [Homebrew:](https://brew.sh)

```
brew install node python@3.14 ffmpeg
```

Su **Linux** li installa il gestore di pacchetti della distribuzione:

| Distribuzione | Comando |
|---|---|
| Debian, Ubuntu, Mint | `sudo apt install nodejs npm python3 python3-pip python3-venv ffmpeg` |
| Fedora (FFmpeg arriva da RPM Fusion) | `sudo dnf install nodejs npm python3 python3-pip ffmpeg` |
| Arch, Manjaro | `sudo pacman -S nodejs npm python python-pip ffmpeg` |

Su Linux con processori ARM, come un Raspberry Pi, la modalità MusicBrainz ha bisogno anche di `fpcalc` di Chromaprint, perché WerZatSong lo include solo per i processori Intel e AMD a 64 bit. Si installa con `sudo apt install libchromaprint-tools` (Debian, Ubuntu, Mint), `sudo dnf install chromaprint-tools` (Fedora) o `sudo pacman -S chromaprint` (Arch, Manjaro).

Le versioni più vecchie delle distribuzioni possono avere ancora un Node.js precedente alla 22 o un Python precedente alla 3.13. Le versioni si controllano più sotto, e *Installarli a mano* spiega come averne di più recenti.

<details>
<summary><b>Installarli a mano</b></summary>

<br>

**Rust e i Build Tools per C++.** Servono solo su Windows su processori ARM, o quando `pip install` del passaggio 2 dice che ne manca uno. L'installer di Rust è su [rust-lang.org.](https://www.rust-lang.org/tools/install) Su Windows, i Build Tools per C++ sono i [Build Tools per Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) 2017 o successivi: spuntare **"Sviluppo di applicazioni desktop con C++"** nell'installer e riavviare il computer. Su macOS li installa `xcode-select --install` nel Terminale, e su Linux il gestore di pacchetti (`build-essential` e `python3-dev` su Debian, Ubuntu e Mint, `gcc gcc-c++ python3-devel` su Fedora, `base-devel` su Arch e Manjaro).

**Windows.** Scaricare ogni programma dai link qui sopra. Nell'installer di Python, spuntare **"Add python.exe to PATH"** nella prima schermata. FFmpeg arriva come file ZIP senza installer: estrarlo in un posto definitivo (ad esempio `C:\ffmpeg`) e aggiungere la sua cartella `bin` al PATH:

1. Premere il tasto Windows, digitare **variabili d'ambiente** e aprire **Modifica le variabili d'ambiente relative al sistema.**
2. Fare clic su **Variabili d'ambiente...,** selezionare **Path** nell'elenco in alto e fare clic su **Modifica...**
3. Fare clic su **Nuovo,** digitare il percorso della cartella `bin` (ad esempio `C:\ffmpeg\bin`) e fare clic su **OK** in ogni finestra.

**macOS.** I siti di Node.js e di Python hanno degli installer (file `.pkg`) che li aggiungono da soli al PATH. Per FFmpeg, scaricare una build per macOS dal [sito di FFmpeg,](https://ffmpeg.org/download.html) estrarla e spostare il file `ffmpeg` in `/usr/local/bin` (lo fa il comando `sudo mv ffmpeg /usr/local/bin/` nel Terminale). Se la prima volta macOS lo blocca perché viene da uno sviluppatore non identificato, consentirlo in **Impostazioni di Sistema** → **Privacy e sicurezza.**

**Linux.** [nvm](https://github.com/nvm-sh/nvm) installa qualsiasi versione di Node.js senza permessi di amministratore (`nvm install --lts`), e Python 3.14 si trova su [python.org](https://www.python.org/downloads) o, su Ubuntu, nel [PPA deadsnakes.](https://launchpad.net/~deadsnakes/+archive/ubuntu/ppa) Per FFmpeg, le build statiche linkate dal [sito di FFmpeg](https://ffmpeg.org/download.html) funzionano su qualsiasi distribuzione: estrarne una e spostare il file `ffmpeg` in `/usr/local/bin`.

</details>

Poi aprire una **nuova** finestra del terminale e digitare questi comandi uno alla volta. Ognuno dovrebbe mostrare un numero di versione:

```
node -v
npm -v
python --version
pip --version
ffmpeg -version
```

Su macOS e Linux, Python e pip spesso si chiamano `python3` e `pip3`: usare quelli nei comandi di questa guida. WerZatSong trova `python3` da solo.

![I controlli delle versioni di Rust, Node.js, Python e FFmpeg](../images/programs.png)

Se uno di loro risponde *"non è riconosciuto come comando interno o esterno"* (Windows) o *"command not found"* (macOS e Linux), il sistema non trova quel programma, perché non è nel suo PATH. Installarlo di nuovo e aprire una nuova finestra del terminale.

### 2. Scaricare e installare WerZatSong

1. In questa pagina, fare clic sul pulsante verde **<> Code** → **Download ZIP,** ed estrarlo in una cartella qualsiasi (ad esempio `C:\WerZatSong-main` su Windows o `~/WerZatSong-main` su macOS e Linux). *(Con Git, `git clone https://github.com/Nel80s/WerZatSong.git` lo scarica come cartella Git, che si [aggiorna](#aggiornare-werzatsong) con Git.)*
2. Aprire un terminale in quella cartella. Su Windows, aprire la cartella in Esplora file, fare clic sulla barra degli indirizzi in alto, digitare `cmd` e premere Invio. Su macOS e Linux, digitare nel Terminale `cd` seguito dal percorso della cartella. Tutti i comandi da qui in poi vanno digitati lì.
3. Digitare questi comandi uno alla volta:

   ```
   npm install
   pip install -r requirements.txt
   ```

<details>
<summary><b>Uno dei comandi <code>pip install</code> non ha funzionato?</b></summary>

<br>

Di solito è uno di questi casi:

**Un errore che menziona Rust.** Un pacchetto Python non ha una versione già pronta per questo computer e va compilato, e per farlo serve Rust. La causa può essere anche un pip vecchio: prima digitare `python -m pip install --upgrade pip` e riprovare. Se l'errore resta, installare Rust come indicato in *Installarli a mano* nel [passaggio 1](#1-installare-i-programmi-che-servono-a-werzatsong), controllarlo con `rustc --version` in una nuova finestra del terminale e digitare di nuovo i comandi `pip install`.

![L'errore quando manca Rust](../images/rust-error.png)

**Un errore che menziona un compilatore C o C++, di Microsoft Visual C++ o dei Build Tools.** Anche qui un pacchetto Python va compilato, e per farlo servono i Build Tools per C++. Installarli come indicato in *Installarli a mano* nel [passaggio 1](#1-installare-i-programmi-che-servono-a-werzatsong), riavviare il computer su Windows e digitare di nuovo i comandi `pip install`.

![L'errore quando mancano i Build Tools per C++](../images/shazam-error.png)

**Un errore che menziona isal.** isal serve solo a caricare più in fretta i file del database in Audfprint, e WerZatSong funziona anche senza: mettere un `#` prima di `isal` in `requirements.txt` e digitare di nuovo `pip install -r requirements.txt`.

**Un errore che menziona "externally-managed-environment"** (macOS con il Python di Homebrew, Linux recenti). Lì Python non installa pacchetti per tutto il sistema, quindi vanno in un ambiente virtuale dentro la cartella di WerZatSong:

```
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Dopo il [primo avvio,](#4-primo-avvio) scrivere il percorso completo di `.venv/bin/python` come `PYTHON_COMMAND` nel [file delle impostazioni](#il-file-delle-impostazioni-env) (ad esempio `/Users/nome/WerZatSong-main/.venv/bin/python`), così WerZatSong lo usa.

</details>

### 3. (Facoltativo) Ottenere un webhook di Discord e le chiavi API

Questo passaggio si può saltare. Audfprint e Shazam non hanno bisogno di chiavi API, e senza un webhook non viene pubblicato niente su Discord: i risultati vengono comunque salvati nella cartella `logs` (vedere [Senza webhook o senza una chiave API](#senza-webhook-o-senza-una-chiave-api)).

**Un webhook di Discord** è un indirizzo privato che permette a WerZatSong di scrivere in un canale di un server:

1. In Discord, creare un server se non ce n'è già uno (il **+** in fondo all'elenco dei server).
2. Accanto a un canale di testo, fare clic sull'icona dell'ingranaggio (**Modifica canale**) → **Integrazioni** → **Webhook** → **Nuovo webhook.**
3. Fare clic sul nuovo webhook, poi su **Copia URL del webhook.**

**Una chiave di Audiotag** (solo per la modalità Audiotag): creare un account gratuito su [audiotag.info,](https://audiotag.info) aprire la [sezione utente](https://user.audiotag.info) → **API keys** → **Create new API key** e copiare la chiave.

[La modalità Audiotag](#la-modalità-audiotag) spiega come Audiotag conta sull'account i secondi che riceve, quanta parte di ogni canzone viene inviata e come vengono distanziate le richieste.

**Una chiave di AcoustID** (solo per la modalità MusicBrainz): creare un account gratuito su [acoustid.org,](https://acoustid.org) aprire [My Applications](https://acoustid.org/my-applications) → **Register a new application,** compilare i campi con qualsiasi cosa, fare clic su **Register** e copiare la **API key.**

### 4. Primo avvio

La prima ricerca prepara WerZatSong. Digitare **uno** di questi comandi, a seconda delle chiavi ottenute al [passaggio 3](#3-facoltativo-ottenere-un-webhook-di-discord-e-le-chiavi-api):

| Chiavi ottenute al passaggio 3 | Comando | WerZatSong chiede |
|---|---|---|
| Tutte e due | `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam` | il link del webhook, la chiave di Audiotag e la chiave di AcoustID |
| Solo la chiave di Audiotag | `node werzatsong.js --audfprint --audiotag --shazam` | il link del webhook e la chiave di Audiotag |
| Solo la chiave di AcoustID | `node werzatsong.js --audfprint --musicbrainz --shazam` | il link del webhook e la chiave di AcoustID |
| Nessuna | `node werzatsong.js --audfprint --shazam --no-discord` | niente |

**Per usare WerZatSong senza il webhook di Discord, premere Invio quando lo chiede: i risultati di quella ricerca vengono salvati solo nella cartella `logs`. Con `--no-discord` nel comando, o `NO_DISCORD=true` nel [file delle impostazioni,](#il-file-delle-impostazioni-env) non viene chiesto affatto.**

WerZatSong crea le cartelle di cui ha bisogno (`input`, `database`, `logs` e alcune cartelle di lavoro) e il suo [file delle impostazioni,](#il-file-delle-impostazioni-env) poi chiede quello che serve al comando. Per incollare, premere **Ctrl+V** o il tasto destro nel Prompt dei comandi, **Cmd+V** nel Terminale di macOS e **Ctrl+Maiusc+V** nella maggior parte dei terminali Linux.

Se qualcosa di incollato non va bene, WerZatSong lo segnala e lo richiede, e indica l'opzione per farne a meno.

Poi WerZatSong si ferma, perché non c'è ancora niente da cercare: le cartelle `database` e `input` sono ancora vuote.

![Il primo avvio, che chiede il webhook e le chiavi](../images/setup.png)

`node werzatsong.js --check` controlla la configurazione in qualsiasi momento senza cercare: Node.js, Python e i suoi pacchetti, FFmpeg, il database, il webhook e le chiavi nel file `.env` e il file dei crediti. Non cambia niente, nemmeno `.env`, e alla fine dice se tutto ciò che serve a una ricerca è pronto.

![--check che segnala due problemi](../images/check.jpg)

### 5. Aggiungere il database dei PKLZ

Serve solo per la modalità Audfprint: `node werzatsong.js --shazam --no-discord` cerca già con il solo Shazam, senza database.

1. Scaricare file o cartelle del database da [wzs.cosine.club.](https://wzs.cosine.club) Per iniziare va bene `watzatsong.zip` (1,4 GB), con le registrazioni pubblicate su WatZatSong per scoprire cosa sono.
2. **Estrarre i file ZIP:** su Windows, fare clic destro su uno e scegliere **Estrai tutto.** WerZatSong legge solo i file `.pklz` al loro interno, non lo ZIP stesso.
3. Mettere le cartelle estratte nella cartella `database`. Le cartelle al loro interno possono restare così come sono.

Il database completo occupa centinaia di gigabyte, e ogni ricerca con Audfprint lo legge per intero, quindi è molto più veloce su un SSD che su un disco esterno o più vecchio. Non serve scaricarlo tutto in una volta: per molte ricerche, pochi file PKLZ delle fonti giuste (lo stesso genere, gli stessi anni) funzionano altrettanto bene. Il nome di un file PKLZ di solito dice cosa contiene, e `--folder` cerca in una sola cartella del database.

Per tenere il database da un'altra parte, come un altro disco, scrivere quella cartella come `DATABASE_FOLDER` in `.env` (ad esempio `DATABASE_FOLDER=D:\pklz`, `DATABASE_FOLDER=/Volumes/Drive/pklz` o `DATABASE_FOLDER=~/pklz`).

![Le cartelle del database dentro la cartella database](../images/database.png)

![--folders che elenca le cartelle del database accettate da --folder](../images/folders.jpg)

---

## Cercare le canzoni

1. **Mettere le canzoni nella cartella `input`:** fino a **30 file audio** per ricerca, in MP3, FLAC, WAV, M4A, AAC, OGG, Opus, WMA o AIFF. I file sotto i 5 secondi potrebbero non essere cercati bene, e i nomi semplici, senza simboli rari, funzionano meglio.

   WerZatSong cerca file audio, non link: una canzone che si trova su YouTube o su un altro sito va prima salvata come file audio.

   Vengono cercate anche le canzoni nelle cartelle dentro `input`, a qualsiasi profondità, tranne i file e le cartelle il cui nome inizia con un punto e le cartelle chiamate `searched`, dove `--move-searched` mette i file cercati.

   Audfprint accetta anche i file di fingerprint di audfprint stesso: i file `.afpt` così come sono, e i file di picchi `.afpk`, che prima vengono trasformati in `.afpt`. Solo Audfprint li cerca. Insieme alle canzoni contano negli stessi 30 file, mentre una ricerca di soli file `.afpt` e `.afpk` ne accetta un numero qualsiasi.

   `--no-song-limit`, oppure `NO_SONG_LIMIT=true` nel file `.env` per ogni ricerca, toglie il limite in una ricerca con il solo Audfprint, per le canzoni e i file `.afpt` e `.afpk` insieme (vedere [Velocizzare Audfprint](#velocizzare-audfprint)).

   `--input <cartella>` cerca invece le canzoni di un'altra cartella, e `INPUT_FOLDER` in `.env` cambia la cartella di ogni ricerca senza questa opzione.

2. **Avviare la ricerca** con le modalità volute, ad esempio tutte e quattro:

   ```
   node werzatsong.js --audfprint --audiotag --musicbrainz --shazam
   ```

   Le modalità si possono anche impostare una volta per tutte nel [file delle impostazioni,](#il-file-delle-impostazioni-env) ad esempio `AUDFPRINT=true` e `SHAZAM=true`, e allora basta `node werzatsong.js` per avviarle. Una modalità digitata nel comando parte anche lei, e `--shazam false` lascia fuori Shazam da quella ricerca.

3. **Aspettare "Ricerca completata!"** Le modalità online pubblicano appena trovano qualcosa, mentre Audfprint ci mette di più e pubblica alla fine.

4. **Svuotare la cartella `input`** prima del gruppo successivo: WerZatSong lascia lì i file, e la ricerca successiva li cercherebbe di nuovo. `--move-searched` lo fa alla fine della ricerca (vedere [Spostare i file cercati](#spostare-i-file-cercati)).

> [!NOTE]
> Su Windows, fare clic dentro la finestra del Prompt dei comandi mentre WerZatSong lavora lo mette in pausa finché c'è del testo selezionato: se sembra bloccato, premere **Esc.** Selezionare del testo nei terminali di macOS e Linux non lo mette in pausa.

### Spostare i file cercati

`--move-searched` sposta i file di una ricerca in un'altra cartella quando la ricerca è finita del tutto, così la cartella di input è pronta per il gruppo successivo. I file vengono spostati solo allora, anche se le modalità che aspettano finiscono prima. Un file viene spostato quando ha una risposta, una corrispondenza o nessuna corrispondenza, da ogni modalità che aspetta:

| Parole | I file aspettano |
|---|---|
| nessuna (predefinito) | Audfprint, oppure ogni modalità del comando quando Audfprint non è tra queste |
| `all` | ogni modalità del comando, anche con altre parole |
| `with-audfprint`, `with-audiotag`, `with-musicbrainz`, `with-shazam` | ogni modalità nominata, una o più |

Le parole vanno prima della cartella, dopo o da entrambi i lati, e in queste le maiuscole non contano:

```
node werzatsong.js --audfprint --shazam --move-searched with-shazam "D:/Lostwave/cercati"
node werzatsong.js --audfprint --audiotag --shazam --move-searched "D:/Lostwave/cercati" with-audiotag with-shazam
```

- Senza una cartella, i file finiscono in una nuova cartella dentro `searched`, nella cartella di input, con lo stesso nome della cartella dei risultati della ricerca in `logs`.
- I file mantengono le loro cartelle, e le cartelle che lo spostamento lascia vuote vengono eliminate.
- Una cartella relativa parte dalla cartella in cui si digita il comando. Il nome della cartella si usa così come è scritto, maiuscole comprese.
- Un file resta nella cartella di input quando una modalità che aspetta finisce con un errore su di esso, o si ferma prima di arrivarci. La fine della ricerca elenca i file che restano. Per Audfprint, la risposta arriva quando finisce, quindi un file del database che non riesce non trattiene i file.
- `all`, e nessuna parola, aspettano solo le modalità che partono: una lasciata fuori all'inizio, come Audiotag senza chiave, non viene aspettata. Una modalità nominata con una parola `with-` viene aspettata anche in quel caso. Una parola `with-` per una modalità che non è nel comando riceve un avviso e viene ignorata.
- Un file di fingerprint o di picchi di Audfprint (`.afpt` o `.afpk`), che solo Audfprint cerca, viene spostato quando i file aspettano Audfprint, e altrimenti resta.
- Una cartella con il nome di una parola si scrive `./with-shazam` (`.\with-shazam` su Windows), oppure con la parola digitata due volte: `--move-searched with-shazam with-shazam` sposta i file a cui Shazam ha risposto in una cartella chiamata `with-shazam`.
- Una parola `with-` in mezzo al nome della cartella fa parte del nome. Anche una parola sbagliata di un carattere, come `with-shazm`, `with_shazam` o `withshazam`, viene presa come parte della cartella. Entrambe ricevono un avviso.
- Prima della ricerca, il terminale dice quali modalità i file aspettano e dove vanno. Un file già presente non viene mai sostituito: quello spostato riceve un numero, come `canzone (2).flac`. Una cartella che non si può creare o in cui non si può scrivere ferma WerZatSong prima che la ricerca parta.
- Una ricerca che si ferma, per un blocco o per Ctrl+C, non sposta niente. [`--resume`](#riprendere-una-ricerca-interrotta---resume) sposta i file alla sua fine.

`MOVE_SEARCHED` nel [file delle impostazioni](#il-file-delle-impostazioni-env) sposta i file di ogni ricerca senza `--move-searched`. `MOVE_SEARCHED=true` fa quello che fa `--move-searched` da solo, e qualsiasi altro valore contiene le sue parole e la sua cartella, come `MOVE_SEARCHED=with-shazam D:\Lostwave\searched`. Una cartella relativa lì parte dalla cartella di WerZatSong. `--move-searched false` non sposta niente in una sola ricerca.

### Lingue

Tutto quello che WerZatSong mostra e scrive può essere in inglese, francese, italiano o portoghese (brasiliano). Aggiungere `--language` (o `-l`) con uno di questi:

| Lingua | `--language` |
|---|---|
| Inglese (predefinita) | `English` o `en` |
| Francese | `Français`, `French` o `fr` |
| Italiano | `Italiano`, `Italian` o `it` |
| Portoghese | `Português`, `Portuguese` o `pt` |

Maiuscole e accenti non contano, quindi funziona anche `--language portugues`:

```
node werzatsong.js --audfprint --language Italiano
```

Per una lingua che WerZatSong non ha, compare un avviso e la ricerca continua in inglese.

Per usare una lingua ogni volta, scriverla nel [file delle impostazioni](#il-file-delle-impostazioni-env) come `LANGUAGE=Italiano` o `LANGUAGE=it`. `--language` decide comunque per il comando in cui compare.

Per tradurre WerZatSong in un'altra lingua, o per migliorare una traduzione, vedere [**TRANSLATION_GUIDE.md.**](TRANSLATION_GUIDE.md) Un nuovo file di traduzione funziona appena si trova nella cartella `localizations`.

### Senza webhook o senza una chiave API

A ogni avvio, WerZatSong chiede quello che gli manca:

- il webhook di Discord, quando il `.env` non ne ha uno e il comando non ha `--webhook-link` (Invio continua senza Discord fino al prossimo avvio);
- una chiave API, quando la sua modalità è nel comando, il `.env` non ne ha una e il comando non ha `--audiotag-key` o `--musicbrainz-key`.

Due opzioni cambiano questo comportamento:

- **`--no-discord`** non pubblica niente su Discord, anche se il `.env` ha un webhook, e non ne chiede uno. I risultati vengono salvati comunque in `logs`. Due parole pubblicano solo una parte dei messaggi, e serve il webhook: `--no-discord keep-match` pubblica solo i messaggi "corrispondenza trovata", e `--no-discord keep-nomatch` solo quelli "nessuna corrispondenza trovata". Con entrambe, l'avviso sui file del database che non si sono potuti cercare viene inviato comunque. `--no-discord all` equivale a `--no-discord` da solo. `NO_DISCORD` nel `.env` fa lo stesso per ogni comando, con `true`, `keep-match` o `keep-nomatch`, e `--no-discord false` pubblica tutti i messaggi in un solo comando.

- **`--no-prompt`** non si ferma mai a chiedere niente, per le ricerche che nessuno segue, come script o attività programmate. WerZatSong usa quello che c'è nel `.env`, e il webhook o le chiavi di `--webhook-link`, `--audiotag-key` e `--musicbrainz-key` quando il comando li ha. Senza webhook, non viene pubblicato niente su Discord, e WerZatSong lo dice all'avvio. Senza la chiave di Audiotag o di AcoustID, quella ricerca non parte e riceve un avviso, mentre le altre vanno avanti come sempre. Se non resta nessuna delle modalità scelte, WerZatSong si ferma. `NO_PROMPT=true` nel `.env` fa lo stesso per ogni comando, e `--no-prompt false` chiede come sempre in un solo comando.

Ad esempio, con un `.env` vuoto, questo comando fa partire Audfprint e Shazam, salta MusicBrainz e Audiotag e non pubblica niente su Discord:

```
node werzatsong.js --audfprint --musicbrainz --audiotag --shazam --no-prompt
```

Per aggiungere il webhook o una chiave più avanti, avviare WerZatSong una volta senza queste opzioni e incollarli quando richiesto, oppure scriverli direttamente nel [`.env`](#il-file-delle-impostazioni-env).

### Più chiavi API

`AUDIOTAG_KEY` e `ACOUSTID_KEY` nel `.env` accettano ognuna una chiave o più, separate da virgole: `ACOUSTID_KEY=chiave1,chiave2,chiave3`. Quando WerZatSong chiede una chiave, se ne possono incollare più nello stesso modo. Ogni modalità usa una chiave alla volta, a partire dalla prima, e la tiene finché funziona.

<details>
<summary><b>Come vengono usate le chiavi</b></summary>

<br>

- Quando una chiave non riesce, perché il server ha un guasto, è occupato o non risponde in tempo, quella canzone viene cercata di nuovo con la chiave successiva. Quando tutte le chiavi non riescono una dopo l'altra sulla stessa canzone, la modalità passa alla canzone successiva, ripartendo dalla prima chiave.
- Una chiave che Audiotag o AcoustID non accetta, come la chiave di un account di Audiotag senza più credito, viene lasciata fuori fino alla fine della ricerca. Quando non resta nessuna chiave, quella modalità si ferma e le altre continuano.
- Un errore che riguarda la canzone stessa non si riprova con un'altra chiave: un file che Audiotag non riesce a leggere o trova troppo corto, o una richiesta ad AcoustID rifiutata per quello che chiedeva, come un fingerprint che non riesce a leggere.
- Con una sola chiave, una richiesta ad AcoustID che non riceve risposta, o che AcoustID rifiuta perché il suo server ha avuto un guasto, non è disponibile o ha ricevuto troppe richieste, viene inviata di nuovo fino a due volte, a 3 secondi di distanza.
- Un valore che non è una chiave riceve un avviso e viene lasciato fuori. I messaggi mostrano solo gli ultimi 4 caratteri di ogni chiave.

</details>

### Chiavi API per un solo comando

`--audiotag-key` e `--musicbrainz-key` aggiungono chiavi per un solo comando, come fa `--webhook-link` per il webhook. Queste chiavi non vengono salvate, e vengono prima: la ricerca parte con queste e passa alle chiavi del `.env` quando non riescono. Con queste opzioni WerZatSong non chiede una chiave, anche se il `.env` non ne ha una:

```
node werzatsong.js --audiotag --musicbrainz --audiotag-key 0123456789abcdef0123456789abcdef --musicbrainz-key "AbCdE12345, FgHiJ67890"
```

- Ogni opzione accetta una chiave o più, separate da virgole, con o senza virgolette, controllate e usate come descritto in [Più chiavi API](#più-chiavi-api).

### Webhook, nome e immagine

I messaggi su Discord vengono pubblicati sul webhook del `.env`, con il nome WerZatSong e la sua immagine. Tutti e tre si possono cambiare nel [file delle impostazioni,](#il-file-delle-impostazioni-env) oppure per un solo comando con un'opzione, che prende il posto dell'impostazione:

| Cosa cambia | Impostazione nel `.env` | Opzione per un solo comando |
|---|---|---|
| Il webhook su cui vengono pubblicati i messaggi | `WEBHOOK_URL` | `--webhook-link` |
| Il nome con cui vengono pubblicati, da 1 a 80 caratteri | `WEBHOOK_NAME` | `--webhook-name` |
| L'immagine accanto ai messaggi, come link a un'immagine sui server di Discord | `WEBHOOK_AVATAR` | `--webhook-avatar` |

Un `WEBHOOK_NAME` o un `WEBHOOK_AVATAR` vuoto indica il nome o l'immagine di WerZatSong. Il link dopo `--webhook-link` non viene salvato, e con questa opzione WerZatSong non chiede un webhook, anche se il `.env` non ne ha uno. Un nome con spazi si può scrivere con o senza virgolette:

```
node werzatsong.js --audfprint --webhook-link "https://discord.com/api/webhooks/..." --webhook-name "Night Shift"
```

**Ottenere il link di un'immagine**

Discord mostra solo un'immagine in formato `.webp` il cui link inizia con `https://cdn.discordapp.com/icons/`, `https://cdn.discordapp.com/app-icons/` o `https://cdn.discordapp.com/avatars/`: i link delle icone dei server, delle icone delle applicazioni e delle immagini del profilo. WerZatSong prima toglie tutto da un `?` o un `#` in poi, come una dimensione, e cambia `.png`, `.jpg` o `.jpeg` alla fine in `.webp`. Poi accetta il link solo se finisce con `.webp`. Per ottenerne uno per qualsiasi immagine:

1. Su [discord.com/developers/applications,](https://discord.com/developers/applications) creare un'applicazione con **New Application** e caricare l'immagine come sua **App Icon.**
2. Fare clic destro sull'icona in quella pagina e copiare l'indirizzo dell'immagine (**Copia indirizzo immagine** o una voce simile, a seconda del browser).

Un `--webhook-link` che non è il link di un webhook di Discord riceve un avviso, e non viene pubblicato niente: il webhook del `.env` non viene usato al suo posto, così nessun messaggio va in un altro canale.

### La modalità Audiotag

Audiotag conta sull'account i secondi di audio che riceve.

**Cosa viene inviato per ogni canzone**

| Cosa fa | Predefinito | Impostazione nel `.env` |
|---|---|---|
| Quanti secondi di ogni canzone, dall'inizio, vanno ad Audiotag | 180 | `AUDIOTAG_SECONDS` (da 15 a 180) |
| Una canzone più corta di questi secondi viene ripetuta finché non dura tanto, perché Audiotag rifiuta l'audio troppo corto | 15 | `AUDIOTAG_MIN_SECONDS` (da 5 a 60) |

Meno secondi fanno durare i secondi gratuiti dell'account per più canzoni, ma danno ad Audiotag meno canzone da riconoscere.

Audiotag accetta file fino a 2 MB, quindi un MP3 più piccolo viene inviato così com'è. Un MP3 più grande, o una canzone in un altro formato, viene inviato come copia a 8 kHz mono in FLAC, che comprime senza perdita: 8 kHz mono è il formato con cui lavora il motore di Audiotag. La copia contiene tutti i secondi che ci stanno.

**Attese tra una canzone e l'altra**

Perché il server di Audiotag non venga interrogato troppo spesso da un solo computer, WerZatSong distanzia le richieste:

| Cosa fa | Predefinito | Impostazioni nel `.env` |
|---|---|---|
| Prima di ogni canzone dopo la prima, aspetta un numero casuale di secondi tra questi due | 10 e 30 | `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX` (da 0 a 300; tutte e due a 0 per non aspettare) |
| Ogni volta che sono state cercate tante canzoni con la stessa chiave, fa una pausa di tanti secondi | 100 canzoni, 300 secondi | `AUDIOTAG_PAUSE_AFTER` (da 0 a 1000; 0 per nessuna pausa), `AUDIOTAG_PAUSE_SECONDS` (da 60 a 3600) |

Le canzoni vengono contate da una ricerca all'altra, in `logs/_audiotag_usage.json`, dove ogni chiave è salvata solo come hash.

**Cambiare le impostazioni**

Ogni impostazione va nel [file delle impostazioni](#il-file-delle-impostazioni-env), ad esempio `AUDIOTAG_SECONDS=60`. Per un solo comando, ognuna ha anche un'opzione con lo stesso nome in minuscolo e con i trattini, che prende il posto dell'impostazione: `--audiotag-seconds 60` (vedere [Tutte le opzioni](#tutte-le-opzioni)). Un valore che non si può usare, come uno fuori intervallo, viene segnalato quando verrebbe usato, e al suo posto si usa il successivo: il valore del `.env`, poi quello predefinito.

**Errori**

Le chiavi che non funzionano, o che Audiotag non accetta, vengono gestite come descritto in [Più chiavi API](#più-chiavi-api). Una canzone che finisce con un errore non riceve il messaggio "nessuna corrispondenza trovata" su Discord.

### La modalità Shazam

Shazam può rispondere a una singola parte di una canzone con una corrispondenza sicura per la canzone sbagliata. Quindi WerZatSong gli invia parti di 12 secondi sparse lungo la canzone, dal centro verso i lati, e una canzone conta come trovata quando due parti danno la stessa canzone in punti che corrispondono. In una canzone di meno di 24 secondi due parti non stanno una accanto all'altra, quindi lì basta una parte. La ricerca di una canzone si ferma appena conta come trovata. Una canzone di 24 secondi o più trovata da una sola parte va nel file dei risultati, ma non viene pubblicata.

Accanto alla canzone, WerZatSong mostra un video di YouTube quando Shazam ne ha uno, per confrontare i due a orecchio. Il video viene cercato in base ai nomi della canzone e dell'artista, quindi può essere un'altra versione o, con un titolo comune come "Untitled", tutta un'altra canzone. Non dice se la corrispondenza è giusta.

**Quante parti vengono inviate**

| Cosa fa | Predefinito | Impostazione nel `.env` |
|---|---|---|
| Quante parti di ogni canzone vanno al massimo a Shazam | Quante ne servono per coprire la canzone, al massimo 30 | `SHAZAM_MAX_WINDOWS` (da 1 a 100) |
| Dopo quante parti senza alcuna corrispondenza la canzone viene presa per una che Shazam non conosce | Metà delle parti che coprono la canzone, arrotondata per eccesso, almeno 5 e al massimo 15 | `SHAZAM_GIVE_UP_AFTER` (da 1 a 100) |

Le parti che coprono una canzone sono una per ogni 12 secondi, più una per un ultimo tratto più corto: 30 parti coprono 6 minuti. Sono distribuite in modo uniforme sulla canzone, quindi possono sovrapporsi: di una canzone di 19 secondi vengono inviati i primi 12 secondi e gli ultimi 12. Una canzone di 12 secondi o meno viene inviata intera, come una sola parte, e una canzone di più di 6 minuti riceve 30 parti con degli intervalli tra l'una e l'altra. Con i valori predefiniti:

| Durata della canzone | Parti al massimo | Parti provate quando nessuna trova qualcosa |
|---|---|---|
| 12 secondi o meno | 1 | 1 |
| 24 secondi | 2 | 2 |
| 1 minuto | 5 | 5 |
| 2 minuti | 10 | 5 |
| 3 minuti | 15 | 8 |
| 4 minuti | 20 | 10 |
| 5 minuti | 25 | 13 |
| 6 minuti o più | 30 | 15 |

**Attese tra una parte e l'altra**

Shazam limita le richieste quando riceve più di poche parti ravvicinate. Quindi WerZatSong gli invia al massimo 3 parti in 60 secondi, ad almeno 2 secondi l'una dall'altra, contando le parti appena inviate, anche dalle ricerche precedenti. A questo ritmo, 15 parti richiedono almeno 4 minuti, e 30 parti almeno 9.

**Cambiare le impostazioni**

Ogni impostazione va nel [file delle impostazioni](#il-file-delle-impostazioni-env), ad esempio `SHAZAM_MAX_WINDOWS=10`. Per un solo comando, ognuna ha anche un'opzione con lo stesso nome in minuscolo e con i trattini, che prende il posto dell'impostazione: `--shazam-max-windows 10` (vedere [Tutte le opzioni](#tutte-le-opzioni)). Un valore che non si può usare, come uno fuori intervallo, viene segnalato quando verrebbe usato, e al suo posto si usa il successivo: il valore del `.env`, poi quello predefinito.

<details>
<summary><b>Quando Shazam limita le richieste o non risponde</b></summary>

<br>

Quando Shazam limita le richieste dal computer (HTTP 429), non è raggiungibile o non risponde entro 30 secondi, WerZatSong aspetta e chiede di nuovo la stessa parte, dopo pause di 60, 120 e 300 secondi. Ogni limite allunga anche di 30 secondi i 60 del ritmo qui sopra, fino a 180, finché la ricerca non finisce. Se non riesce ancora dopo l'ultima pausa, la canzone resta senza risultato e la modalità Shazam si ferma, mentre le altre modalità vanno avanti.

</details>

---

## Capire i risultati

Per ogni canzone, ogni modalità pubblica un messaggio su Discord: quello che ha trovato, oppure "nessuna corrispondenza trovata". In una ricerca di più di 30 file, Audfprint pubblica invece un solo messaggio per tutta la ricerca (vedere [Audfprint su Discord](#audfprint-su-discord)). I risultati pubblicati su Discord sono i più affidabili, i meno soggetti a falsi positivi.

Ogni ricerca ha anche una sua cartella dentro `logs`, chiamata con la data e l'ora in cui è partita (ad esempio `logs/2026-11-25_14-03-51`). Ogni modalità che trova qualcosa ci scrive un file di testo per canzone, falsi positivi compresi, e ogni ricerca scrive tre file per tutta la ricerca, chiamati con la stessa data e la stessa ora:

| File | Cosa contiene |
|---|---|
| `<nome del file>.musicbrainz.txt` | Una riga per corrispondenza, con il punteggio e il link alla traccia su AcoustID |
| `<nome del file>.audiotag.txt` | La corrispondenza così come la manda Audiotag |
| `<nome del file>.shazam.txt` | La canzone trovata da Shazam, con il suo link di Shazam e, quando c'è, un video di YouTube |
| `<nome del file>.audfprint.txt` | Tutti i candidati, prima quelli con più hash allineati (vedere [Come si legge una voce di Audfprint](#come-si-legge-una-voce-di-audfprint)) |
| `!summary_<data e ora>.txt` | Le corrispondenze di ogni modalità e una legenda delle colonne di Audfprint (vedere [I file di tutta la ricerca](#i-file-di-tutta-la-ricerca)) |
| `!summary_high_matches_<data e ora>.txt` | Tutte le corrispondenze di Audfprint, in una tabella |
| `!summary_low_matches_<data e ora>.txt` | Tutti i candidati al limite di Audfprint, in una tabella |

![Voci di un file dei risultati di Audfprint](../images/results.jpg)

### Log delle attività

Le modalità MusicBrainz, Audiotag e Shazam scrivono anche due log ciascuna nella stessa cartella, che trovino qualcosa o no: un log delle attività con una riga per canzone e un log di debug con ogni risposta del servizio così come è arrivata. Le chiavi API vi compaiono solo con i loro ultimi 4 caratteri.

| Modalità | Log delle attività (una riga per canzone) | Log di debug (ogni risposta così come è arrivata) |
|---|---|---|
| MusicBrainz | `_musicbrainz_activity.jsonl`, con le corrispondenze, le tracce con un punteggio sotto il 60% e quante richieste ad AcoustID non hanno ricevuto risposta | `_musicbrainz_debug.jsonl` |
| Audiotag | `_audiotag_activity.jsonl`, con cosa ha risposto Audiotag, la corrispondenza o l'errore, quanti secondi ha ricevuto, e il formato e la dimensione del file inviato | `_audiotag_debug.jsonl` |
| Shazam | `_shazam_activity.jsonl`, con la durata della canzone, i due limiti della sua ricerca e cosa ha ottenuto ogni parte provata | `_shazam_debug.jsonl` |

### Le etichette di Audfprint

| Etichetta | Significato | Pubblicata su Discord |
|---|---|---|
| **MOLTO FORTE** | Quasi certamente la stessa registrazione | Sì |
| **FORTE** | Molto probabilmente la stessa registrazione | Sì |
| **PROBABILE** | Probabile, ma da ascoltare | Sì |
| **AL LIMITE** | Da controllare a mano | No, va in `!summary_low_matches` |
| **NON TROVATA** | Sotto ogni soglia, elencata per completezza | No, è solo nel file della canzone |

Le prime tre etichette vengono da tre scale, ognuna un modo di giudicare una corrispondenza, e quando più di una ne dà una, conta la più alta:

- **Per quota:** ogni gradino chiede un numero di hash allineati e una quota di quelli grezzi (cons%), e meno sono gli hash, più alta deve essere la quota. Sotto il 2% non conta niente.
- **Per caso:** anche file non collegati allineano qualche hash, circa 3 + 0,35 × √grezzi. Più volte una corrispondenza supera quel numero, più è forte, ma una corrispondenza con pochi hash allineati non può avere le etichette più alte in questo modo.
- **Per separazione:** una corrispondenza vera di solito si allinea in un solo punto, mentre una casuale si allinea più o meno altrettanto bene in diversi. Più hash allineati ha una corrispondenza rispetto al miglior altro punto della coppia, più è forte.

Quello che non ottiene nessuna delle tre è AL LIMITE quando resta almeno 1,5 volte sopra il caso, o quando ha almeno 6 hash allineati che sono almeno la metà dei grezzi.

`--ladder` sceglie le scale di un solo comando: `all`, oppure una o più tra `share`, `chance` e `separation` (scala A, B e C in `!summary`), ad esempio `--ladder share, separation`. `LADDER` nel file `.env` fa lo stesso per ogni ricerca. Una corrispondenza che solo una scala lasciata fuori etichetterebbe è AL LIMITE o NON TROVATA, secondo la regola qui sopra. `legacy` dà le etichette della versione 3.2.0: solo la scala per quota, e AL LIMITE per una corrispondenza che questa non etichetta ma che ha almeno 10 hash allineati al 2% o più, o almeno 65 sotto il 2%. Insieme a `chance` o `separation`, ad esempio `--ladder legacy, chance`, queste aggiungono le loro etichette, e a ciò che nessuna di esse etichetta si applica questa regola per AL LIMITE.

<details>
<summary><b>Le soglie esatte</b></summary>

<br>

Per quota, il primo gradino che una corrispondenza raggiunge le dà l'etichetta:

| Hash allineati | cons% | Etichetta |
|---|---|---|
| 65 o più | 2 o più | MOLTO FORTE |
| 45 o più | 2 o più | FORTE |
| 40 o più | 3 o più | FORTE |
| 25 o più | 5 o più | PROBABILE |
| 20 o più | 6 o più | PROBABILE |
| 17 o più | 7 o più | PROBABILE |
| 15 o più | 8 o più | PROBABILE |
| 13 o più | 10 o più | PROBABILE |

Per caso, le volte sopra il caso sono allineati ÷ (3 + 0,35 × √grezzi), dove la parte tra parentesi non è mai più di grezzi né meno di 1:

| Volte sopra il caso | Etichetta | Hash allineati che servono |
|---|---|---|
| 8 o più | MOLTO FORTE | 65 |
| 4 o più | FORTE | 40 |
| 2,5 o più | PROBABILE | 13 |

Una corrispondenza con meno hash allineati di quelli che servono alla sua etichetta riceve l'etichetta più alta che raggiungono, e AL LIMITE sotto 13.

Per separazione, lo scarto è il numero di hash allineati meno quelli del miglior altro punto della coppia, ad almeno 5 passi di tempo (circa 0,12 s) dalla corrispondenza:

| Scarto | Etichetta |
|---|---|
| 14 o più | MOLTO FORTE |
| 12 o più | FORTE |
| 11 o più | PROBABILE |

</details>

### Come si legge una voce di Audfprint

Ogni voce di un file di Audfprint occupa tre righe:

```
[MOLTO FORTE] 59 allineati / 61 grezzi (96.72%) | x1 | #0 | example-pack-vol-12.pklz | offset 31.27s
Some Song.mp3 (files/@channel/Some Song.mp3)
Crediti: fingerprint di Persona #1 (foglio) | suggerito da Persona #2 (foglio)
```

La prima riga descrive la corrispondenza:

| Campo | Significato |
|---|---|
| **ETICHETTA** | Quanto è probabile la corrispondenza (vedere la tabella qui sopra). |
| **allineati** | Gli hash corrispondenti che si allineano nel tempo. È la prova principale, ma anche canzoni senza legame ne allineano alcuni per caso, e tanti più quanto più alto è **grezzi**, quindi fa fede l'etichetta. |
| **grezzi** | Tutti gli hash che il file cercato e la corrispondenza hanno in comune, allineati o no. |
| **cons%** | Allineati diviso grezzi. I file non collegati arrivano a una quota alta solo quando i grezzi sono pochi, e le etichette ne tengono conto. |
| **hits** | Quante volte i due file sono risultati allineati. |
| **rank** | La posizione della corrispondenza nella prima classifica di Audfprint. È un'informazione utile, non una misura di affidabilità. |
| **file pklz** | Il file PKLZ da cui viene la corrispondenza. |
| **offset** | Dove il file cercato si allinea con la corrispondenza, in secondi. Un valore negativo vuol dire che il file cercato inizia prima. |

La seconda riga è la canzone trovata, con il percorso che aveva quando è stato fatto il PKLZ, e la terza riga riporta i [crediti.](#crediti-dei-pklz)

`--log compact`, oppure `LOG_STYLE=compact` nel `.env`, mette invece ogni voce su una sola riga, con gli stessi campi in forma più breve:

```
[MOLTO FORTE] [59/61 | 96.72% | x1 | #0 | 31.27s | example-pack-vol-12.pklz]: Some Song.mp3 | files/@channel/Some Song.mp3 | Crediti: fingerprint di Persona #1 (foglio); suggerito da Persona #2 (foglio)
```

L'impaginazione vale per i file delle canzoni, per `!summary` e per i messaggi su Discord. Con l'impaginazione compatta i file delle canzoni non hanno la legenda, e quella di `!summary` spiega la riga.

### Dopo una corrispondenza

Audfprint mostra il nome che il file trovato aveva quando è stato fatto il PKLZ. Spesso contiene l'artista e il titolo, ma alcune fonti danno ai file un numero come nome:

| Nome | Cos'è | Dove guardare |
|---|---|---|
| `WZS708014-solved.mp3` | Un post su [WatZatSong,](https://www.watzatsong.com) dove si chiede che canzone è una registrazione. `708014` è il numero del post, e `-solved` vuol dire che ha ricevuto una risposta | `https://www.watzatsong.com/en/name-that-tune/708014.html`, con il numero della corrispondenza al posto di `708014` |

Una corrispondenza dice che la registrazione è la stessa, non che il nome è quello giusto. Le canzoni lostwave vengono spesso caricate con un soprannome, e Shazam allora risponde con quel soprannome: conviene controllare il nome prima di considerare risolta una canzone.

### I file di tutta la ricerca

`!summary` contiene, in questo ordine:

1. Le impostazioni con cui è partita la ricerca, e le soglie delle etichette.
2. Una legenda che spiega ogni colonna delle voci di Audfprint.
3. Quello che hanno trovato le altre modalità, canzone per canzone.
4. Le corrispondenze di Audfprint, MOLTO FORTE, FORTE o PROBABILE, ognuna con i suoi crediti.
5. La copertura: i file del database che non si sono potuti cercare, le canzoni senza nessun candidato, e le canzoni che hanno candidati, ma nessuno MOLTO FORTE, FORTE o PROBABILE.

`--summary-order`, oppure `SUMMARY_ORDER` nel `.env`, stabilisce l'ordine delle corrispondenze di Audfprint:

| Ordine | Come vengono elencate le corrispondenze |
|---|---|
| `song` (predefinito) | Canzone per canzone, per nome, con le corrispondenze di ogni canzone sotto il suo nome |
| `strongest` | Tutte in un solo elenco, prima quelle con più hash allineati, ognuna con il nome della sua canzone |

Le due tabelle sono testo separato da tabulazioni, per Excel e gli altri programmi di fogli di calcolo: `!summary_high_matches` elenca tutte le corrispondenze, e `!summary_low_matches` tutti i candidati AL LIMITE, una riga ciascuno, con i crediti nell'ultima colonna. I loro numeri hanno la virgola decimale. Accanto all'etichetta, `ladder_a`, `ladder_b` e `ladder_c` mostrano l'etichetta che ogni scala dà da sola, anche per una scala lasciata fuori da `--ladder`.

Tutte le corrispondenze e tutti i candidati al limite della ricerca sono in questi file, quindi i file delle canzoni di una ricerca grande si possono cancellare, una volta tenuti questi.

Alla fine della ricerca, il terminale elenca le canzoni il cui miglior candidato è MOLTO FORTE o FORTE, poi conta le canzoni il cui miglior candidato è più debole e quelle senza nessun candidato.

### Audfprint su Discord

`--webhook-style`, oppure `WEBHOOK_STYLE` nel `.env`, stabilisce come i risultati di Audfprint arrivano su Discord:

| Stile | Cosa viene pubblicato |
|---|---|
| `songs` | Un messaggio per ogni canzone: quello che Audfprint ha trovato, oppure "nessuna corrispondenza trovata" |
| `summary` | Un solo messaggio alla fine della ricerca, con la migliore corrispondenza di ogni canzone e `!summary` in allegato |

Senza nessuno dei due, una ricerca fino a 30 file usa `songs`, e una più grande `summary`. Le altre modalità pubblicano un messaggio per ogni canzone in tutti e due gli stili.

Il messaggio `summary` dice quante canzoni hanno una corrispondenza, poi riporta la migliore corrispondenza di ognuna su due righe, prima quelle con più hash allineati, quante ne stanno nel messaggio. Un `!summary` di più di 8 MiB viene inviato in più parti, un messaggio ciascuna. Con `--no-discord keep-match` il messaggio viene inviato solo quando c'è una corrispondenza, e con `--no-discord keep-nomatch` solo quando non ce n'è nessuna.

---

## Crediti dei PKLZ

I file PKLZ sono fatti da persone della community, e richiedono molto lavoro. Nemmeno trovare buone fonti da suggerire è semplice. Ogni voce di Audfprint finisce con i crediti:

- **fingerprint di** → chi ha fatto il file PKLZ: chi ha rivendicato la fonte sul [foglio Lostwave Fingerprints.](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) Quando una riga nomina più persone che hanno fatto ciascuna i propri file, ogni file riceve solo chi l'ha fatto. Quando il foglio non lo dice, può dirlo il nome del file o della sua cartella.

- **forse fingerprint di** → solo un'ipotesi, usata quando non si sa niente di certo.

- **suggerito da** → chi ha suggerito la fonte, quando il foglio lo dice con certezza.

- **scraping di** → per un file PKLZ di ReverbNation, chi ha scaricato le sue canzoni da ReverbNation, al posto di *suggerito da*. Ogni riga ReverbNation del foglio nomina chi ha rivendicato un intervallo di ID di ReverbNation, e l'ID di una canzone è il nome del suo file, come `7002397.mp3`: i nomi li dà la riga il cui intervallo contiene l'ID, altrimenti la riga del file PKLZ. Chi ha fatto questi PKLZ si ricava dal percorso della canzone, che contiene la cartella di chi li ha fatti, invece che dal foglio.

- **nessun credito noto per questo pklz** → niente dice chi ha fatto il file o chi ne ha suggerito la fonte.

Quello che non si sa viene omesso, quindi `Crediti: fingerprint di Persona #1 (foglio)` vuol dire che non si sa con certezza chi abbia suggerito quella fonte. I file dei risultati contengono anche il link al foglio, così ogni credito si può ricontrollare lì.

### Da dove viene ogni credito

Ogni parte della riga finisce con la sua provenienza. Il foglio Lostwave Fingerprints è la fonte principale, usato insieme a ipotesi sperimentali dalle altre. `credits-overrides.tsv` viene prima del foglio, e il file dei crediti di un pacchetto viene prima di tutte.

| Finale | Da dove viene |
|---|---|
| `(file dei crediti)` | Il file dei crediti arrivato con il pacchetto |
| `(credits-overrides.tsv)` | Il file `credits-overrides.tsv` di questo computer |
| `(foglio)` | Il foglio Lostwave Fingerprints |
| `(wzs.cosine.club)` | La cartella di una persona su wzs.cosine.club |
| `(elenco integrato)` | Gli elenchi di file PKLZ inclusi in WerZatSong |
| `(nome del file)` | Il nome del file PKLZ |
| `(cartella del database)` | La cartella in cui si trova il file PKLZ, dentro `database` |
| `(percorso della canzone)` | Il percorso che aveva la canzone trovata quando è stato fatto il PKLZ |

### File dei crediti

Un pacchetto di file PKLZ può avere un file dei crediti, un piccolo file `.wzsc` accanto ai file PKLZ che dice chi li ha fatti e chi ne ha suggerito la fonte, per tutto il pacchetto o per singoli file. WerZatSong legge ogni file dei crediti nella cartella `database`:

- I nomi per tutto il pacchetto valgono per ogni file PKLZ nella cartella del file dei crediti e nelle cartelle al suo interno.
- Ogni file che elenca si trova anche dal suo checksum in qualunque punto della cartella `database`, quindi rinominare un file o spostare altrove il file dei crediti non cambia niente.
- Quello che un file dei crediti non dice, come chi ha suggerito una fonte, viene comunque dal foglio quando il foglio lo dice con certezza.
- Quando file dei crediti a più livelli della cartella `database` coprono lo stesso file PKLZ, viene prima quello più vicino al file.

Per creare il file dei crediti di un pacchetto, scrivere `npm run credits:file -- <cartella> --fingerprinted-by <nome>`, e aggiungere `--suggested-by <nome>` per chi ha suggerito la fonte. Ne basta uno dei due, ed entrambi si possono ripetere per più persone.

Il comando elenca ogni file PKLZ nella cartella e nelle cartelle al suo interno, con la sua dimensione e il suo checksum, e salva il file dei crediti come `<nome della cartella>.wzsc` in quella cartella. `--output` lo salva altrove: in una cartella, oppure come file, a cui viene aggiunto `.wzsc` quando il nome non finisce così. Un file dei crediti salvato fuori dalla cartella del pacchetto scrive i nomi su ogni file PKLZ che elenca, così vale per quei file e non per gli altri che hanno intorno.

Anche [**WZSC File Creator**](https://github.com/LostwaveItalia/WZSCFileCreator) crea i file dei crediti, senza WerZatSong: passo per passo, con nomi per singoli file scelti per numero o per schema o scritti in un foglio di calcolo, e con un controllo di cosa riceve ogni file PKLZ.

### Aggiornare i crediti

I crediti arrivano insieme a WerZatSong, in `resources/credits/pklz-credits.tsv`. Quel file viene aggiornato con il foglio ogni ora, quindi aggiornando WerZatSong arrivano anche i crediti più recenti. Una ricerca non scarica mai niente, e quando mancano dei crediti WerZatSong lo dice alla fine.

Per avere subito quello che dice il foglio, fare doppio clic su **`update-credits.cmd`** su Windows, oppure digitare **`sh update-credits.sh`** su macOS e Linux (`npm run credits:update` funziona ovunque). Legge il foglio, cerca per nome i file PKLZ della cartella `database` e completa i crediti mancanti nei file dei risultati già presenti in `logs`, in qualunque lingua siano scritti. I nomi già presenti non vengono mai cambiati.

`-- --save <file>` salva una copia del foglio, e `-- --logs <cartella>` o `-- --database <cartella>` usano altre cartelle (con i file dei crediti di quel database).

Per correggere o aggiungere un credito solo su un computer, creare **`credits-overrides.tsv`** nella cartella di WerZatSong, con una riga per ogni file PKLZ: il suo nome, poi chi l'ha fatto, chi l'ha rivendicato e chi l'ha suggerito, separati da tabulazioni (più nomi separati da `, `).

Per aggiungere crediti per tutti, compilare il foglio: le colonne claimed by, suggested by e PKLZ filename sono tutto quello che serve a WerZatSong.

### Quando il foglio cambia

| Cambiamento | Cosa succede |
|---|---|
| Una riga nuova | Viene aggiunta. |
| Una riga modificata | Quello che dice ora sostituisce quello che diceva prima. Una cella svuotata tiene il nome che aveva. |
| Una riga cancellata | Resta nota. Ogni riga che il foglio ha mai avuto viene conservata nel file dei crediti, quindi una riga tolta dal foglio non si porta via nessun credito. |
| Righe, schede o colonne spostate | Non cambia niente. Una riga si riconosce da ciò di cui parla (l'ID del suo canale YouTube, altrimenti il suo URL, titolo, intervallo di ID o tag, e il tipo di scheda in cui si trova), non dalla sua posizione, e le colonne si trovano dalle intestazioni. |
| Il foglio svuotato o cancellato | Non si perde niente, per lo stesso motivo. |
| Il foglio che all'improvviso nomina qualcun altro per molte fonti insieme (più del 5% delle sue righe, o più di 200 quando sono di più), come farebbe un foglio danneggiato o vandalizzato | Non cambia niente, e l'aggiornamento spiega perché. Se le modifiche sono giuste, digitarlo di nuovo con `--force` (`npm run credits:update -- --force`). |

<details>
<summary><b>Tenere aggiornati i crediti (per chi si occupa di WerZatSong)</b></summary>

<br>

Funzionano anche con `--language`.

- **`.github/workflows/update-credits.yml`** → ogni ora, GitHub legge il foglio, lancia `npm run credits:build` e fa il commit di `resources/credits/pklz-credits.tsv` quando qualcosa è cambiato. Se il foglio nomina qualcun altro per molte fonti insieme, il workflow fallisce. Quando quelle modifiche sono giuste, avviare il workflow a mano dalla scheda **Actions** spuntando *force.*

- **`npm run credits:build`** → lo stesso, a mano. Ricontrolla ogni file PKLZ del file dei crediti e non toglie mai niente. `-- --sheet <file o link>` legge una copia scaricata del foglio (`.xlsx`, la sua esportazione HTML o file `.csv`) o un altro link. `-- --fresh --list <file> --list <file>` ricostruisce il file da elenchi di file PKLZ (filetree delle cartelle del database o un percorso per riga, dal più recente), che devono includere il contenuto degli archivi in cui arrivano alcuni file, come i gruppi di ReverbNation. `--report <file>` scrive anche da dove viene ogni credito. Finisce con il codice di uscita 3 quando il foglio non si può scaricare.

- **`npm run credits:report -- --database <cartella>`** → elenca i crediti che riceverebbe ogni file PKLZ di una cartella, compresi i file dei crediti che contiene, e come è stato trovato ciascuno. `--tree <file>` legge invece i nomi da un elenco, e `--logs <cartella>` passa in rassegna i file dei risultati già presenti.

Il link del foglio è `CREDITS_SHEET` all'inizio di `utils/credits.js`. Il foglio viene solo letto, quindi deve restare condiviso con "Chiunque abbia il link" come visualizzatore. Le regole per i nomi sono in `utils/creditsRules.js`:

- `PEOPLE`: il nome che i crediti mostrano per ogni soprannome.
- `FAMILIES`: i pacchetti di cui si sanno gli autori (aggiungere lì un pacchetto quando qualcuno dice che è suo).
- `SHEET_MAKERS`: i nomi sul foglio i cui file PKLZ sono fatti tutti dalle stesse persone, chiunque abbia rivendicato le loro righe.
- `NAMING_STYLES`: gli stili di nomi di file che usa una sola persona.
- `NAMED_MAKERS`: i modi di chiamare i file PKLZ che dicono chi li ha fatti.
- `PATH_MAKERS`: i percorsi delle canzoni salvati nei file che dicono chi ha fatto un file PKLZ.
- `OWN_FOLDERS`: le cartelle i cui file PKLZ sono fatti tutti da una sola persona.
- `FOLDER_FAMILIES`: le cartelle che contengono i file PKLZ di una persona, che danno sempre e solo *forse.*

</details>

---

## Tutte le opzioni

Le opzioni vanno dopo `node werzatsong.js`.

- `--help` (o `-h`) le elenca tutte. Con dei nomi di opzioni dopo, con o senza i trattini, elenca solo quelle: `--help webhook-name audfprint`.
- `--version` (o `-v`) mostra la versione.
- `--help`, `--version`, `--update`, `--check` e `--folders` fanno il loro lavoro e si fermano, qualunque altra cosa ci sia nel comando, quindi nessuna ricerca parte. Quando un comando ne ha più di una, conta solo la prima.

| Opzione | Cosa fa | Predefinito |
|---|---|---|
| `--audfprint` | Cerca con la modalità Audfprint. Una ricerca ha bisogno di almeno una delle quattro modalità. | `AUDFPRINT` nel file `.env`, altrimenti non usata |
| `--audiotag` | Cerca con la modalità Audiotag. | `AUDIOTAG` nel file `.env`, altrimenti non usata |
| `--musicbrainz` | Cerca con la modalità MusicBrainz. | `MUSICBRAINZ` nel file `.env`, altrimenti non usata |
| `--shazam` | Cerca con la modalità Shazam. | `SHAZAM` nel file `.env`, altrimenti non usata |
| `--trim <secondi>` | Usa solo la prima parte di ogni canzone, ad esempio `--trim 60`, tagliata dal file senza codificarla di nuovo. Le registrazioni lunghe si cercano più in fretta. `--trim 0` usa la canzone intera. | `TRIM` nel file `.env`, altrimenti la canzone intera |
| `--input <cartella>` | Cerca le canzoni di un'altra cartella, ad esempio `--input "D:/registrazioni"` o `--input ~/Musica/sconosciute`. Un percorso relativo parte dalla cartella in cui si scrive il comando. | `INPUT_FOLDER` nel file `.env`, altrimenti `input` |
| `--move-searched [parole] [cartella]` | Alla fine della ricerca, sposta i file che hanno ricevuto una risposta dalle modalità scelte con `all`, `with-audfprint`, `with-audiotag`, `with-musicbrainz` o `with-shazam`, in quella cartella oppure in una nuova cartella dentro `searched` nella cartella di input (vedere [Spostare i file cercati](#spostare-i-file-cercati)). | `MOVE_SEARCHED` nel file `.env`, altrimenti nessun file viene spostato |
| `--language <lingua>`, `-l` | La lingua di tutto quello che WerZatSong mostra e scrive (vedere [Lingue](#lingue)). | `LANGUAGE` nel file `.env`, altrimenti inglese |
| `--no-prompt` | Non si ferma mai a chiedere niente, in una ricerca o in un aggiornamento (vedere [Senza webhook o senza una chiave API](#senza-webhook-o-senza-una-chiave-api)). | `NO_PROMPT` nel file `.env`, altrimenti chiede quello che manca |
| `--check` | Controlla la configurazione (vedere [Primo avvio](#4-primo-avvio)). | |
| `--update [parola]`, `-u` | Aggiorna WerZatSong. `from-fork`, `force` e `from-fork-force` cambiano da dove e cosa conta, e dopo le due parole del fork si può scrivere un altro fork (vedere [Aggiornare WerZatSong](#aggiornare-werzatsong)). | la versione più recente |
| **Discord** | | |
| `--no-discord [all \| keep-match \| keep-nomatch]` | Non pubblica niente su Discord, o, se specificato, solo alcuni messaggi (vedere [Senza webhook o senza una chiave API](#senza-webhook-o-senza-una-chiave-api)). | `NO_DISCORD` nel file `.env`, altrimenti vengono pubblicati tutti i messaggi |
| `--webhook-link <link>` | Pubblica con questo webhook i messaggi su Discord di questo comando, e non viene salvato (vedere [Webhook, nome e immagine](#webhook-nome-e-immagine)). | `WEBHOOK_URL` nel file `.env` |
| `--webhook-name <nome>` | Il nome con cui vengono pubblicati i messaggi su Discord di questo comando, da 1 a 80 caratteri. | `WEBHOOK_NAME` nel file `.env`, altrimenti WerZatSong |
| `--webhook-avatar <link>` | L'immagine accanto ai messaggi su Discord di questo comando, come link a un'immagine sui server di Discord. | `WEBHOOK_AVATAR` nel file `.env`, altrimenti quella di WerZatSong |
| `--webhook-style <stile>` | Come i risultati di Audfprint arrivano su Discord: `songs` o `summary` (vedere [Audfprint su Discord](#audfprint-su-discord)). | `WEBHOOK_STYLE` nel file `.env`, altrimenti `songs` fino a 30 file e `summary` oltre |
| **Audfprint** | | |
| `--folders` | Elenca le cartelle del database accettate da `--folder`, ognuna con il numero di file PKLZ che la sua ricerca esamina. | |
| `--folder <cartella>` | Cerca solo in una cartella dentro `database`, ad esempio `--folder "indie-rock"`. Il percorso si scrive a partire dalla cartella `database` (`--folder "generi/indie-rock"`, con `/` o `\`), oppure basta il nome quando una sola cartella lo ha. Maiuscole e minuscole non contano. | `FOLDER` nel file `.env`, altrimenti tutto il database |
| `--threads <numero>` | Quanti file del database vengono cercati contemporaneamente, da 1 al numero di thread del processore del computer. Se ne usano meno quando la memoria scarseggia (vedere `MEMORY_KEPT_FREE_GB`). | `THREADS` nel file `.env`, altrimenti i thread del processore meno quelli occupati dagli altri programmi all'inizio della ricerca, lasciandone loro almeno 2 |
| `--shifts <1-8>` | Quanto accuratamente vengono fatti i fingerprint delle canzoni. Più è alto, più trova ma più è lento, e `--shifts 2` cerca più in fretta. | `SHIFTS` nel file `.env`, altrimenti 4 |
| `--shard-timeout <minuti>` | Quanto tempo può richiedere un file del database prima di essere fermato e segnalato come non riuscito. | `SHARD_TIMEOUT` nel file `.env`, altrimenti 15, oppure nessun limite in una ricerca di più di 30 file o di soli file `.afpt` e `.afpk` |
| `--no-song-limit` | Permette a una ricerca con il solo Audfprint di accettare un numero qualsiasi di canzoni e di file `.afpt` e `.afpk` (vedere [Cercare le canzoni](#cercare-le-canzoni)). | `NO_SONG_LIMIT` nel file `.env`, altrimenti al massimo 30 file |
| `--log <impaginazione>` | L'impaginazione di ogni corrispondenza di Audfprint: `verbose` o `compact` (vedere [Come si legge una voce di Audfprint](#come-si-legge-una-voce-di-audfprint)). | `LOG_STYLE` nel file `.env`, altrimenti `verbose` |
| `--summary-order <ordine>` | L'ordine delle corrispondenze di Audfprint in `!summary`: `song` o `strongest` (vedere [I file di tutta la ricerca](#i-file-di-tutta-la-ricerca)). | `SUMMARY_ORDER` nel file `.env`, altrimenti `song` |
| `--ladder <scale>` | Le scale che danno le etichette di Audfprint: `all`, oppure una o più tra `share`, `chance`, `separation` e `legacy` (vedere [Le etichette di Audfprint](#le-etichette-di-audfprint)). | `LADDER` nel file `.env`, altrimenti `all` |
| `--resume` | Riprende una ricerca interrotta (vedere più sotto). | |
| `--analyze-only` | Riscrive i resoconti dell'ultima ricerca di Audfprint, senza cercare (vedere più sotto). | |
| `--merge <cartella>` | Manutenzione del database (vedere più sotto). | |
| **MusicBrainz** | | |
| `--musicbrainz-key <chiavi>` | Aggiunge queste chiavi di AcoustID, una o più separate da virgole, prima di quelle di `ACOUSTID_KEY`, per questo comando (vedere [Chiavi API per un solo comando](#chiavi-api-per-un-solo-comando)). | |
| `--duration <min:max>` | Le durate delle canzoni, in secondi, che MusicBrainz cerca (da 30 a 600). Per una canzone breve provare `"30:200"`, per una lunga `"300:600"`. | `DURATION` nel file `.env`, altrimenti `"140:360"` |
| `--extension <secondi>` | Aiuta quando l'inizio della canzone deve allinearsi meglio, ad esempio quando la registrazione parte in ritardo: provare `--extension 15` se l'inizio sembra spostato di circa 15 secondi (al massimo 25). | `EXTENSION` nel file `.env`, altrimenti 10 |
| **Audiotag** | | |
| `--audiotag-key <chiavi>` | Aggiunge queste chiavi di Audiotag, una o più separate da virgole, prima di quelle di `AUDIOTAG_KEY`, per questo comando (vedere [Chiavi API per un solo comando](#chiavi-api-per-un-solo-comando)). | |
| `--audiotag-seconds <15-180>` | Quanti secondi di ogni canzone, dall'inizio, vanno ad Audiotag (vedere [La modalità Audiotag](#la-modalità-audiotag)). | `AUDIOTAG_SECONDS` nel file `.env`, altrimenti 180 |
| `--audiotag-min-seconds <5-60>` | Una canzone più corta di questo numero di secondi viene ripetuta finché non dura così tanto. | `AUDIOTAG_MIN_SECONDS` nel file `.env`, altrimenti 15 |
| `--audiotag-cooldown-min <0-300>` | L'attesa più breve, in secondi, prima di ogni canzone dopo la prima. | `AUDIOTAG_COOLDOWN_MIN` nel file `.env`, altrimenti 10 |
| `--audiotag-cooldown-max <0-300>` | L'attesa più lunga, in secondi, prima di ogni canzone dopo la prima. Ogni attesa è un numero casuale di secondi tra le due. | `AUDIOTAG_COOLDOWN_MAX` nel file `.env`, altrimenti 30 |
| `--audiotag-pause-after <0-1000>` | Una pausa ogni volta che si arriva a questo numero di canzoni cercate con la stessa chiave, 0 per nessuna pausa. | `AUDIOTAG_PAUSE_AFTER` nel file `.env`, altrimenti 100 |
| `--audiotag-pause-seconds <60-3600>` | Quanti secondi dura quella pausa. | `AUDIOTAG_PAUSE_SECONDS` nel file `.env`, altrimenti 300 |
| **Shazam** | | |
| `--shazam-max-windows <1-100>` | Quante parti di 12 secondi di ogni canzone vanno al massimo a Shazam (vedere [La modalità Shazam](#la-modalità-shazam)). | `SHAZAM_MAX_WINDOWS` nel file `.env`, altrimenti quante ne servono per coprire la canzone, al massimo 30 |
| `--shazam-give-up-after <1-100>` | Dopo quante parti senza alcuna corrispondenza la canzone viene presa per una che Shazam non conosce. | `SHAZAM_GIVE_UP_AFTER` nel file `.env`, altrimenti metà delle parti che coprono la canzone, arrotondata per eccesso, almeno 5 e al massimo 15 |

### Scrivere le opzioni

- Le opzioni iniziano con `--`, tranne `-h`, `-v`, `-u` e `-l`. Nei loro nomi non contano le maiuscole né i trattini o i trattini bassi tra le parole: `--AUDFPRINT`, `--Move-Searched`, `--moveSearched`, `--move_searched` e `-L` funzionano tutti. Lo stesso vale per le opzioni dei comandi dei crediti, di `update-werzatsong.cmd` e di `update-werzatsong.sh`.
- Anche nelle parole di `--no-discord`, `--language`, `--move-searched`, `--log`, `--summary-order`, `--webhook-style`, `--ladder` e `--update` le maiuscole non contano, come `KEEP-MATCH`, `With-Shazam` o `From-Fork`, e lo stesso vale per `true` e `false`. Cartelle, nomi, link e chiavi si usano così come sono scritti.
- `false` dopo un'opzione disattiva la sua impostazione del `.env` per un solo comando: `--shazam false` lascia fuori Shazam quando il `.env` ha `SHAZAM=true`, e lo stesso vale per le altre modalità, `--no-prompt`, `--no-song-limit`, `--no-discord` e `--move-searched`. Tra le opzioni con un valore, `--trim 0` cerca la canzone intera, e `--folder` senza niente dopo tutto il database.
- Un valore con spazi, come un nome, una cartella o un elenco di chiavi API o di scale, si può scrivere con o senza virgolette: dopo `--webhook-name`, `--input`, `--folder`, `--move-searched`, `--merge`, `--language`, `--audiotag-key`, `--musicbrainz-key` e `--ladder`, le parole fino all'opzione successiva formano il valore, con uno spazio tra l'una e l'altra.
- Le virgolette servono comunque per i caratteri che il terminale legge da sé, come `&` o `|`. Su Windows, un percorso tra virgolette si scrive senza barra rovesciata finale: `"D:\canzoni mie"`, non `"D:\canzoni mie\"`.

### Riprendere una ricerca interrotta: `--resume`

Se una ricerca con Audfprint si ferma a metà (la finestra è stata chiusa, il computer si è riavviato, si è bloccata), digitare:

```
node werzatsong.js --audfprint --resume
```

Vengono cercati solo i file del database che non aveva finito, poi tutto viene riportato come sempre. Funziona solo se nel frattempo non è stata avviata un'altra ricerca, perché una nuova ricerca sostituisce quello che serve a `--resume`. Elenca anche le canzoni a cui le altre modalità non erano ancora arrivate, per una ricerca nuova.

Quando la ricerca interrotta spostava i file, con `--move-searched` o `MOVE_SEARCHED`, i suoi file vengono spostati alla fine come diceva, nella sua cartella: le risposte che le altre modalità hanno dato prima dell'interruzione contano, e i file a cui ne manca ancora una restano. Un `--move-searched` digitato insieme a `--resume` prende il suo posto, con le sue parole e la sua cartella, mentre `MOVE_SEARCHED` non conta per `--resume`.

### Riscrivere i resoconti: `--analyze-only`

`--analyze-only` riscrive i resoconti dell'ultima ricerca di Audfprint a partire da quello che ha trovato, senza cercare niente:

```
node werzatsong.js --analyze-only --log compact
```

I resoconti vanno in una nuova cartella dentro `logs`, nell'impaginazione di `--log`, nell'ordine di `--summary-order` e con le scale di `--ladder` (o delle loro impostazioni), e su Discord come sempre, nello stile di `--webhook-style`. Serve quando WerZatSong è stato chiuso mentre scriveva i resoconti, per averli in un'altra impaginazione, in un altro ordine o con altre scale, o dopo aver cancellato i file delle canzoni. Una ricerca fermata a metà viene riportata fin dove è arrivata, e `--resume` può ancora completarla dopo. Come `--resume`, funziona solo se nel frattempo non è stata avviata un'altra ricerca, e non fa partire nessun'altra modalità.

### Unire i file del database: `--merge`

`--merge <cartella>` unisce i file PKLZ di una cartella dentro `database` in pochi shard grandi, poi si ferma. La cartella si indica come con `--folder`, o `""` per tutta la cartella `database`, e gli shard vanno in una nuova cartella `<cartella>__merged` accanto ad essa.

`--shard-files <numero>` (predefinito 64) imposta quanti file PKLZ vanno in ogni shard, e `--max-dropped <percentuale>` (predefinito 3) scarta uno shard che perderebbe più di quella quota dei suoi hash. Ogni shard ha accanto un piccolo file `.sources.json` che ricorda da quale file PKLZ veniva ogni canzone, così le corrispondenze dello shard mantengono i loro [crediti.](#crediti-dei-pklz)

### Velocizzare Audfprint

- **isal:** installato insieme agli altri pacchetti Python (`pip install -r requirements.txt`), rende il caricamento dei file del database circa tre volte più veloce.
- **`--no-song-limit`:** Audfprint legge ogni file del database una volta per ricerca, quindi con il solo Audfprint una ricerca di tutte le canzoni richiede meno tempo di diverse ricerche da 30.
- **Insieme alle modalità online:** quando `--audfprint` è nel comando insieme a `--musicbrainz`, `--audiotag` o `--shazam`, queste cercano mentre Audfprint legge il database, quindi tutta la ricerca dura più o meno quanto la più lenta delle due. Per ogni canzone, le modalità online lavorano una dopo l'altra: prima MusicBrainz, poi Audiotag, poi Shazam.
- **`--webhook-style summary`:** un solo messaggio su Discord prende il posto di un messaggio per canzone, e WerZatSong aspetta 2 secondi prima di ogni messaggio. È lo stile predefinito in una ricerca di più di 30 file.
- **`--folder`** e **`--shifts 2`** rendono Audfprint più veloce (vedere [Tutte le opzioni](#tutte-le-opzioni)), e il [file delle impostazioni](#il-file-delle-impostazioni-env) ha le altre impostazioni che ne cambiano la velocità.

---

## Il file delle impostazioni (.env)

WerZatSong tiene le sue impostazioni nel file `.env` nella sua cartella. Si apre con qualsiasi editor di testo (Blocco note su Windows, TextEdit su macOS, gedit, Kate o nano su Linux). La prima ricerca crea il `.env` come copia di `.env.example`, che elenca ogni impostazione qui sotto con una nota su cosa accetta. Su macOS e Linux il `.env` è nascosto, come ogni file il cui nome inizia con un punto: **Cmd+Maiusc+.** lo mostra nel Finder, e **Ctrl+H** nella maggior parte dei file manager di Linux.

Ogni riga è `NOME=valore`, e una riga che inizia con `#` è una nota, che WerZatSong salta. Un valore vuoto vuol dire il valore predefinito, e così anche un'impostazione senza una riga nel `.env`, la cui riga si può copiare da `.env.example`. Un valore si può scrivere con o senza virgolette, anche un percorso con spazi, barre rovesciate o `#`, e un `#` dopo uno spazio inizia una nota a fine riga.

La maggior parte delle impostazioni è un'opzione impostata per ogni ricerca, come `SHIFTS=2` per `--shifts 2`, e l'opzione digitata in un comando ne prende il posto per quel comando. Le opzioni che fanno una sola cosa e poi si fermano, come `--resume` o `--check`, non hanno un'impostazione. Una cartella che non si può usare, o una parola di `NO_DISCORD` che WerZatSong non ha, ferma WerZatSong prima della ricerca.

| Impostazione | Cos'è |
|---|---|
| `WEBHOOK_URL` | Il webhook di Discord in cui vengono pubblicati i risultati. |
| `WEBHOOK_NAME`, `WEBHOOK_AVATAR` | *Facoltative:* il nome con cui vengono pubblicati i messaggi e il link alla loro immagine, quelli di WerZatSong se vuote (vedere [Webhook, nome e immagine](#webhook-nome-e-immagine)). |
| `NO_DISCORD` | *Facoltativa:* `true` non pubblica niente su Discord, come `--no-discord`, e `keep-match` o `keep-nomatch` pubblicano solo una parte dei messaggi (vedere [Senza webhook o senza una chiave API](#senza-webhook-o-senza-una-chiave-api)). Vuota, vengono pubblicati tutti i messaggi. |
| `AUDIOTAG_KEY` | La chiave di Audiotag, o più chiavi separate da virgole, usate una alla volta (vedere [Più chiavi API](#più-chiavi-api)). `--audiotag-key` aggiunge chiavi per un solo comando. |
| `ACOUSTID_KEY` | La chiave di AcoustID, o più chiavi separate da virgole, usate una alla volta (vedere [Più chiavi API](#più-chiavi-api)). `--musicbrainz-key` aggiunge chiavi per un solo comando. |
| `LANGUAGE` | *Facoltativa:* la lingua di ogni comando senza `--language`, ad esempio `LANGUAGE=Italiano` o `LANGUAGE=it` (vedere [Lingue](#lingue)). |
| `AUDFPRINT`, `AUDIOTAG`, `MUSICBRAINZ`, `SHAZAM` | *Facoltative:* `true` usa la modalità in ogni ricerca, come la sua opzione (vedere [Cercare le canzoni](#cercare-le-canzoni)). |
| `NO_PROMPT` | *Facoltativa:* `true` non si ferma mai a chiedere niente, in una ricerca o in un aggiornamento, come `--no-prompt`. |
| `TRIM` | *Facoltativa:* quanti secondi di ogni canzone vengono cercati, dall'inizio, come con `--trim`. La canzone intera se vuota o `0`. |
| `MOVE_SEARCHED` | *Facoltativa:* sposta i file di ogni ricerca, come `--move-searched`: `true`, oppure le sue parole e la sua cartella (vedere [Spostare i file cercati](#spostare-i-file-cercati)). Vuota, non viene spostato niente. |
| `INPUT_FOLDER` | *Facoltativa:* la cartella delle canzoni da cercare invece di `input`, per ogni ricerca senza `--input`. Un percorso relativo parte dalla cartella di WerZatSong, e `~` è la cartella home. Una cartella indicata qui non viene mai creata: se manca, non è una cartella o si trova in una delle cartelle che WerZatSong svuota (`temp`, `processed` e `precomputed`), la ricerca si interrompe e lo dice. |
| `DATABASE_FOLDER` | *Facoltativa:* la cartella dei file PKLZ invece di `database`, ad esempio su un altro disco (vedere [Aggiungere il database dei PKLZ](#5-aggiungere-il-database-dei-pklz)), scritta come `INPUT_FOLDER`. Se manca, la modalità Audfprint si interrompe e lo dice. |
| `NODE_COMMAND`, `PYTHON_COMMAND`, `FFMPEG_COMMAND` | Come vengono avviati Node.js, Python e FFmpeg (di solito `node`, `python` e `ffmpeg`). Per un programma che non è nel PATH, scrivere il suo percorso completo, ad esempio `C:\ffmpeg\bin\ffmpeg.exe` o `/opt/homebrew/bin/ffmpeg`. |
| `AUDIOTAG_SECONDS`, `AUDIOTAG_MIN_SECONDS`, `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX`, `AUDIOTAG_PAUSE_AFTER`, `AUDIOTAG_PAUSE_SECONDS` | *Facoltative:* quanta parte di ogni canzone va ad Audiotag, e quanto WerZatSong aspetta tra una canzone e l'altra (vedere [La modalità Audiotag](#la-modalità-audiotag)). |
| `DURATION`, `EXTENSION` | *Facoltative:* `--duration` ed `--extension` per ogni ricerca, scritte allo stesso modo (vedere [Tutte le opzioni](#tutte-le-opzioni)). |
| `SHAZAM_MAX_WINDOWS`, `SHAZAM_GIVE_UP_AFTER` | *Facoltative:* quante parti di ogni canzone vanno al massimo a Shazam, e dopo quante parti senza alcuna corrispondenza la canzone viene presa per una che Shazam non conosce (vedere [La modalità Shazam](#la-modalità-shazam)). |
| `FOLDER`, `SHIFTS`, `SHARD_TIMEOUT` | *Facoltative:* `--folder`, `--shifts` e `--shard-timeout` per ogni ricerca, scritte allo stesso modo (vedere [Tutte le opzioni](#tutte-le-opzioni)). |
| `THREADS` | *Facoltativa:* quanti file del database vengono cercati contemporaneamente, per ogni ricerca senza `--threads`: da 1 al numero di thread del processore del computer. Se vuota, i thread del processore meno quelli occupati dagli altri programmi all'inizio della ricerca, lasciandone loro almeno 2, e una riga all'inizio della ricerca ne indica i numeri. Se ne usano meno quando la memoria scarseggia (vedere `MEMORY_KEPT_FREE_GB`). |
| `MEMORY_KEPT_FREE_GB` | *Facoltativa:* quanta memoria, in GB, resta libera per gli altri programmi oltre a quella che usano già (da 0 a 64, 4 se vuota). WerZatSong conta per ogni file del database cercato contemporaneamente 0,5 GB, più la dimensione del file del database più grande della ricerca, più altrettanto per il file successivo letto in anticipo (al massimo 96 MB), più 64 MB per i fingerprint delle canzoni. Quindi quando la memoria scarseggia ne vengono cercati meno alla volta, mai meno di uno, e un avviso lo segnala. |
| `NO_SONG_LIMIT` | *Facoltativa:* `true` permette a ogni ricerca con il solo Audfprint di accettare un numero qualsiasi di canzoni e di file `.afpt` e `.afpk`, come fa `--no-song-limit` per un solo comando. Vuota o `false`, mantiene il limite di 30 file. |
| `LOG_STYLE` | *Facoltativa:* l'impaginazione di ogni corrispondenza di Audfprint, `verbose` o `compact`, e `verbose` se vuota (vedere [Come si legge una voce di Audfprint](#come-si-legge-una-voce-di-audfprint)). |
| `SUMMARY_ORDER` | *Facoltativa:* l'ordine delle corrispondenze di Audfprint in `!summary`, `song` o `strongest`, e `song` se vuota (vedere [I file di tutta la ricerca](#i-file-di-tutta-la-ricerca)). |
| `LADDER` | *Facoltativa:* le scale che danno le etichette di Audfprint, scritte come con `--ladder`, e `all` se vuota (vedere [Le etichette di Audfprint](#le-etichette-di-audfprint)). |
| `WEBHOOK_STYLE` | *Facoltativa:* come i risultati di Audfprint arrivano su Discord, `songs` o `summary`. Se vuota, `songs` fino a 30 file e `summary` oltre (vedere [Audfprint su Discord](#audfprint-su-discord)). |
| `SEQUENTIAL_MODES=on` | *Facoltativa:* fa partire prima le modalità online e poi Audfprint, invece che contemporaneamente. |
| `FAST_INFLATE=off` | *Facoltativa:* non usa isal anche quando è installato. |
| `VERIFY_CHECKSUMS=always` | *Facoltativa:* controlla che ogni file del database non sia danneggiato a ogni ricerca. Senza (e senza isal), ogni file viene controllato la prima volta che viene letto e poi circa una volta al mese, finché non cambia. Con isal, ogni file viene controllato comunque ogni volta. |
| `DISK_PRIORITY=normal` | *Facoltativa, solo Windows:* legge il database con priorità normale anche quando WerZatSong eredita una priorità del disco bassa dal programma che l'ha avviato, cosa che rallenta molto una ricerca. |

> [!CAUTION]
> Il file `.env` contiene le chiavi e il webhook. Non va mai condiviso: chiunque abbia l'indirizzo del webhook può scrivere in quel canale.

---

## Aggiornare WerZatSong

`node werzatsong.js --update` (o `-u`) cerca una versione più recente, dice quale ha trovato e chiede prima di cambiare qualcosa. Fare doppio clic su `update-werzatsong.cmd` (Windows) o digitare `sh update-werzatsong.sh` (macOS e Linux) fa la stessa cosa. WerZatSong non cerca mai aggiornamenti da solo, e con `--no-prompt`, oppure `NO_PROMPT=true` nel `.env`, l'aggiornamento va avanti senza chiedere.

Come arrivano i nuovi file dipende da come è stata scaricata la cartella:

- **Una cartella scaricata come ZIP** riceve i file della versione più recente da GitHub. Vengono scritti solo i file nuovi o diversi, e il resto della cartella resta com'è. L'aggiornamento non scrive mai in `.env`, `database`, `logs`, `cache`, `input` o `credits-overrides.tsv`, e un `DATABASE_FOLDER` impostato in `utils/consts.js` viene mantenuto. Se l'aggiornamento si ferma a metà, avviarlo di nuovo lo completa.
- **Una cartella clonata con Git** viene aggiornata con Git (`git fetch`, poi `git merge --ff-only`), dal ramo che segue. Se l'aggiornamento cambia un file modificato nella cartella, Git si ferma prima di cambiare qualcosa e indica il file.

Conta solo una versione più recente di quella nella cartella. Quando l'aggiornamento cambia `package.json`, `package-lock.json` o `requirements.txt`, `npm install` o `pip install -r requirements.txt` parte da solo. Ogni aggiornamento porta anche i [crediti](#aggiornare-i-crediti) più recenti.

![--update che non trova una versione più recente](../images/update.jpg)

**Scegliere a cosa aggiornare**

Una parola dopo `--update`, `update-werzatsong.cmd` o `update-werzatsong.sh` cambia da dove arrivano i nuovi file, o quali contano:

| Parola | Aggiorna a |
|---|---|
| nessuna | La versione più recente di WerZatSong, dalla sua pagina GitHub, o dal ramo che segue una cartella Git |
| `from-fork` | La versione più recente di un fork di WerZatSong: [LostwaveItalia/WerZatSong](https://github.com/LostwaveItalia/WerZatSong), o un altro scritto dopo la parola |
| `force` | Gli ultimi file di WerZatSong, qualunque sia il loro numero di versione |
| `from-fork-force` | Gli ultimi file di quel fork, qualunque sia il loro numero di versione |

```
node werzatsong.js --update from-fork
update-werzatsong.cmd force
```

- Dopo `from-fork` o `from-fork-force` si può scrivere un altro fork, come `account/nome` o come il suo link di GitHub, per esempio `--update from-fork account/WerZatSong`. Senza un altro fork, si usa quello impostato come `UPDATE_FORK_REPOSITORY` in `utils/consts.js`. I file di un fork arrivano dal suo branch `main`.
- Le modifiche possono arrivare su GitHub prima di un nuovo numero di versione. Senza `force` o `from-fork-force`, aspettano la versione successiva. Quando quello che c'è online ha lo stesso numero di versione della cartella ma è diverso, l'aggiornamento lo dice e indica la parola che lo porta.
- In una cartella scaricata come ZIP, le due parole `force` scrivono ogni file diverso. Quando la fonte ha una versione più vecchia della cartella, tornano a quella, ma mai a una versione più vecchia della v3.1.1.
- In una cartella clonata con Git, le due parole `force` portano ogni nuovo commit. Git va solo avanti, quindi una cartella con dei commit che la fonte non ha resta com'è, e l'aggiornamento lo dice.

Per aggiornare a mano, invece:

1. Scaricare la nuova versione come ZIP.
2. Nella cartella di WerZatSong, **tenere** `.env`, `database`, `logs`, `cache` e `credits-overrides.tsv` (se c'è), e **sostituire tutto il resto** con i nuovi file. Sostituire solo alcuni file mescola codice vecchio e nuovo, e questo porta a errori che sembrano bug.
3. Digitare di nuovo `npm install` e `pip install -r requirements.txt`.

Con Git, i passaggi 1 e 2 si riducono a `git pull` nella cartella di WerZatSong.

---

## Quando qualcosa va storto

<details>
<summary><b>"... non è riconosciuto come comando interno o esterno" o "command not found"</b></summary>

<br>

Il sistema non trova quel programma. Vedere il [passaggio 1 dell'installazione,](#1-installare-i-programmi-che-servono-a-werzatsong) poi aprire una nuova finestra del terminale.

</details>

<details>
<summary><b>"Troppi file audio!" o "Troppi file!", con un limite di 30 file per ricerca</b></summary>

<br>

Cercare il resto in un secondo gruppo: `--move-searched` sposta via quelli già cercati. Una ricerca di soli file `.afpt` e `.afpk` non ha limiti, e una ricerca con il solo Audfprint accetta un numero qualsiasi di file con `--no-song-limit` (vedere [Cercare le canzoni](#cercare-le-canzoni)).

</details>

<details>
<summary><b>"Impossibile leggere l'audio di ..."</b></summary>

<br>

FFmpeg non è riuscito a leggere quel file: potrebbe essere danneggiato, non contenere audio, o essere in un formato per cui questo FFmpeg non è stato compilato. Gli altri file vengono cercati comunque. Funziona anche convertirlo a mano con un altro programma, e poi mettere il file convertito nella cartella di input.

</details>

<details>
<summary><b>"... sta già usando questa installazione di WerZatSong"</b></summary>

<br>

Un'altra ricerca è ancora in corso dalla stessa cartella, magari in un'altra finestra. Aspettare che finisca.

</details>

<details>
<summary><b>Il link del webhook o una chiave API "non è valido"</b></summary>

<br>

Copiarlo di nuovo da Discord o dal sito, senza spazi. Un link di webhook inizia sempre con `https://discord.com/api/webhooks/` seguito dal suo codice. Le chiavi già salvate si possono correggere nel [file delle impostazioni.](#il-file-delle-impostazioni-env)

</details>

<details>
<summary><b>Su Discord non arriva niente</b></summary>

<br>

Controllare `WEBHOOK_URL` nel [file delle impostazioni](#il-file-delle-impostazioni-env), o il link dopo `--webhook-link`, e che né il comando abbia `--no-discord` né il `.env` un `NO_DISCORD`. Se il webhook è stato cancellato in Discord, crearne uno nuovo. Con `--webhook-style summary`, e in una ricerca di più di 30 file, Audfprint pubblica solo alla fine della ricerca.

</details>

<details>
<summary><b>Un file "è troppo corto o silenzioso per essere precalcolato" e viene saltato</b></summary>

<br>

La registrazione è troppo corta o quasi silenziosa per un fingerprint. Gli altri file vengono cercati comunque.

</details>

<details>
<summary><b>"Niente da riprendere"</b></summary>

<br>

Non c'è nessuna ricerca interrotta da riprendere (vedere [`--resume`](#riprendere-una-ricerca-interrotta---resume)). Avviare una ricerca normale.

</details>

<details>
<summary><b>"Niente da analizzare"</b></summary>

<br>

`temp` non contiene nessuna ricerca di Audfprint di cui si possano riscrivere i resoconti (vedere [`--analyze-only`](#riscrivere-i-resoconti---analyze-only)), oppure l'ultima è stata avviata da una versione precedente di WerZatSong. Avviare una ricerca normale.

</details>

<details>
<summary><b>"Un percorso tra virgolette finisce con una barra rovesciata"</b></summary>

<br>

Su Windows, con `"D:\canzoni mie\"` il Prompt dei comandi e Windows PowerShell 5.1 uniscono il percorso alle opzioni che lo seguono. WerZatSong lo sistema quando può, altrimenti si ferma prima di cercare qualsiasi cosa. Scrivere il percorso senza la barra rovesciata finale, `"D:\canzoni mie"`, oppure con `/` (`"D:/canzoni mie/"`).

</details>

<details>
<summary><b>In PowerShell, un comando <code>npm run</code> non riceve le sue opzioni</b></summary>

<br>

PowerShell toglie il `--` che passa le opzioni al comando, e i comandi dei crediti lo segnalano. Scriverlo due volte (`npm run credits:file -- -- <cartella> --fingerprinted-by <nome>`), oppure scrivere il comando nel Prompt dei comandi.

</details>

<details>
<summary><b>Un credito sembra sbagliato o manca</b></summary>

<br>

Controllare la riga del file PKLZ sul [foglio Lostwave Fingerprints](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) e correggerla lì, oppure aggiungere una riga a `credits-overrides.tsv` solo per questo computer (vedere [Aggiornare i crediti](#aggiornare-i-crediti)).

</details>

<details>
<summary><b>Su macOS, la modalità Shazam non riesce mai, con "CERTIFICATE_VERIFY_FAILED"</b></summary>

<br>

Il Python di python.org non riesce a controllare le connessioni sicure finché **Install Certificates.command** non è stato avviato una volta: fare doppio clic su di esso nella cartella di Python in **Applicazioni** (per esempio **Python 3.14**), poi cercare di nuovo. Il Python di Homebrew non ne ha bisogno.

</details>

<details>
<summary><b>Su macOS, la modalità MusicBrainz non riesce mai, oppure "fpcalc_macos" non si può aprire</b></summary>

<br>

La modalità MusicBrainz crea i suoi fingerprint con `libs/fpcalc/fpcalc_macos`, e macOS blocca la prima volta che viene avviato un programma di uno sviluppatore non identificato arrivato in un file ZIP scaricato. Consentirlo in **Impostazioni di Sistema** → **Privacy e sicurezza,** poi cercare di nuovo. Una copia fatta con `git clone` non viene bloccata.

</details>

**Tutto il resto:** [segnalarlo](https://github.com/Nel80s/WerZatSong/issues/new/choose) con il modulo per i bug, insieme a tutto quello che ha mostrato il terminale e a quello che dice `node werzatsong.js --check`. Il terminale potrebbe tagliare l'inizio di un output lungo: aggiungendo `> output.txt 2>&1` alla fine del comando, resta tutto in `output.txt`, pronto da allegare.

---

## Crediti di sviluppo

Sviluppato da **Nel** con contributi di **Numerophobe,** **AzureBlast** e **Mystic65.**

Rifatto da **some random account,** **EierkuchenHD** e **Mystic65.**

Traduzione in italiano a cura di **some random account.**

---

## Licenza

WerZatSong è distribuito con la [licenza MIT.](../LICENSE) I programmi inclusi in `libs` mantengono le proprie licenze: [audfprint](https://github.com/dpwe/audfprint) (`libs/audfprint`) di Dan Ellis, con licenza MIT, e fpcalc (`libs/fpcalc`) del progetto [Chromaprint](https://github.com/acoustid/chromaprint), con licenza LGPL 2.1.
