<div align="center">

# WerZatSong

**Identificar músicas a partir de arquivos de áudio com diferentes métodos de reconhecimento.**

[![Estrelas](https://img.shields.io/github/stars/Nel80s/WerZatSong?style=flat-square&logo=github&label=estrelas)](https://github.com/Nel80s/WerZatSong/stargazers)
[![Forks](https://img.shields.io/github/forks/Nel80s/WerZatSong?style=flat-square&logo=github&label=forks)](https://github.com/Nel80s/WerZatSong/network/members)
[![Última atualização](https://img.shields.io/github/last-commit/Nel80s/WerZatSong?style=flat-square&label=%C3%BAltima%20atualiza%C3%A7%C3%A3o)](https://github.com/Nel80s/WerZatSong/commits/main)
[![Commits](https://img.shields.io/github/commit-activity/t/Nel80s/WerZatSong?style=flat-square&label=commits)](https://github.com/Nel80s/WerZatSong/commits/main)
![Tamanho do código](https://img.shields.io/github/languages/code-size/Nel80s/WerZatSong?style=flat-square&label=c%C3%B3digo)
[![Problemas em aberto](https://img.shields.io/github/issues/Nel80s/WerZatSong?style=flat-square&label=problemas%20em%20aberto)](https://github.com/Nel80s/WerZatSong/issues)

![Plataformas](https://img.shields.io/badge/plataforma-Windows%20%7C%20macOS%20%7C%20Linux-0078D6?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-necess%C3%A1rio-007808?style=flat-square&logo=ffmpeg&logoColor=white)
![Resultados no Discord](https://img.shields.io/badge/resultados-Discord-5865F2?style=flat-square&logo=discord&logoColor=white)
![Idiomas](https://img.shields.io/badge/idiomas-EN%20%7C%20FR%20%7C%20IT%20%7C%20PT-555555?style=flat-square)

[English](../README.md) · [Français](README_FRA.md) · [Italiano](README_ITA.md) · **Português**

![O WerZatSong iniciando os quatro modos em três músicas](../images/preview-1.jpg)

![O fim do mesmo comando, com o que cada modo encontrou](../images/preview-2.jpg)

</div>

---

O **WerZatSong** serve para arquivos de áudio cujo título e artista não são conhecidos. As gravações vão para uma pasta, um comando inicia a busca, e o WerZatSong procura cada música com até quatro modos de busca. O que ele encontra é salvo em arquivos de texto no computador e também pode ser publicado em um canal do Discord.

| Modo | Como busca | Precisa de |
|---|---|---|
| **Audfprint** | Compara as músicas com uma grande coleção de impressões digitais feitas pela comunidade, no próprio computador | O banco de dados de impressões digitais |
| **Audiotag** | Online, no audiotag.info | Uma chave gratuita do Audiotag |
| **MusicBrainz** | Online, no banco de dados do AcoustID e do MusicBrainz | Uma chave gratuita do AcoustID |
| **Shazam** | Online, com o Shazam, por meio do shazamio, um cliente não oficial do Shazam | Nada a mais |

Uma busca pode usar um desses quatro modos ou vários juntos. O Audfprint funciona inteiramente no computador, enquanto os outros três enviam as gravações aos serviços online indicados acima.
O WerZatSong funciona no Windows, no macOS e no Linux, em inglês, francês, italiano e português.

---

## Sumário

**Primeiros passos**

- [Guia rápido](#guia-rápido)
  - [A primeira vez](#a-primeira-vez)
  - [Cada busca](#cada-busca)
- [Instalação](#instalação)
  - [1. Instalar os programas de que o WerZatSong precisa](#1-instalar-os-programas-de-que-o-werzatsong-precisa)
  - [2. Baixar e instalar o WerZatSong](#2-baixar-e-instalar-o-werzatsong)
  - [3. (Opcional) Obter um webhook do Discord e as chaves de API](#3-opcional-obter-um-webhook-do-discord-e-as-chaves-de-api)
  - [4. Primeiro uso](#4-primeiro-uso)
  - [5. Adicionar o banco de dados de impressões digitais](#5-adicionar-o-banco-de-dados-de-impressões-digitais)

**Usar o WerZatSong**

- [Buscar músicas](#buscar-músicas)
  - [Mover os arquivos buscados](#mover-os-arquivos-buscados)
  - [Idiomas](#idiomas)
  - [Rodar sem webhook ou sem uma chave de API](#rodar-sem-webhook-ou-sem-uma-chave-de-api)
  - [Várias chaves de API](#várias-chaves-de-api)
  - [Chaves de API para um só comando](#chaves-de-api-para-um-só-comando)
  - [Webhook, nome e imagem](#webhook-nome-e-imagem)
  - [O modo Audiotag](#o-modo-audiotag)
  - [O modo Shazam](#o-modo-shazam)
- [Entender os resultados](#entender-os-resultados)
  - [Registros de atividade](#registros-de-atividade)
  - [Os rótulos do Audfprint](#os-rótulos-do-audfprint)
  - [Como ler uma entrada do Audfprint](#como-ler-uma-entrada-do-audfprint)
  - [Depois de uma correspondência](#depois-de-uma-correspondência)
  - [Os arquivos da busca inteira](#os-arquivos-da-busca-inteira)
  - [O Audfprint no Discord](#o-audfprint-no-discord)
- [Créditos dos PKLZ](#créditos-dos-pklz)
  - [De onde vem cada crédito](#de-onde-vem-cada-crédito)
  - [Arquivos de créditos](#arquivos-de-créditos)
  - [Atualizar os créditos](#atualizar-os-créditos)
  - [Quando a planilha muda](#quando-a-planilha-muda)

**Opções e configurações**

- [Todas as opções](#todas-as-opções)
  - [Escrever as opções](#escrever-as-opções)
  - [Retomar uma busca interrompida: `--resume`](#retomar-uma-busca-interrompida---resume)
  - [Escrever de novo os relatórios: `--analyze-only`](#escrever-de-novo-os-relatórios---analyze-only)
  - [Juntar os arquivos do banco de dados: `--merge`](#juntar-os-arquivos-do-banco-de-dados---merge)
  - [Acelerar o Audfprint](#acelerar-o-audfprint)
- [O arquivo de configurações (.env)](#o-arquivo-de-configurações-env)

**Atualizações e ajuda**

- [Atualizar o WerZatSong](#atualizar-o-werzatsong)
- [Quando algo dá errado](#quando-algo-dá-errado)

**Créditos e licença**

- [Créditos de desenvolvimento](#créditos-de-desenvolvimento)
- [Licença](#licença)

---

## Guia rápido

### A primeira vez

1. **Instalar** o Node.js 22 ou mais recente, o Python 3.13 ou mais recente e o FFmpeg ([passo 1](#1-instalar-os-programas-de-que-o-werzatsong-precisa)).
2. **Baixar** o WerZatSong, extraí-lo, abrir um terminal na pasta dele e digitar `npm install`, depois `pip install -r requirements.txt` ([passo 2](#2-baixar-e-instalar-o-werzatsong)).
3. **Obter** um webhook do Discord para os resultados, e as chaves gratuitas dos modos Audiotag e MusicBrainz. Este passo é opcional ([passo 3](#3-opcional-obter-um-webhook-do-discord-e-as-chaves-de-api)).
4. **Iniciar** o WerZatSong uma vez com os modos desejados, por exemplo `node werzatsong.js --audfprint --shazam`, e colar o que ele pedir, ou apertar Enter para continuar sem o Discord ([passo 4](#4-primeiro-uso)).
5. **Baixar** o banco de dados de impressões digitais do wzs.cosine.club e extraí-lo na pasta `database`, para o modo Audfprint ([passo 5](#5-adicionar-o-banco-de-dados-de-impressões-digitais)).

### Cada busca

1. **Colocar** até 30 músicas na pasta `input` ([Buscar músicas](#buscar-músicas)).
2. **Iniciar** a busca com os modos desejados, por exemplo as quatro: `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam`.
3. **Esperar** o "Busca concluída!" e depois ler os resultados no Discord ou na pasta `logs` ([Entender os resultados](#entender-os-resultados)).
4. **Esvaziar** a pasta `input` antes da próxima busca.

> Uma instalação existente é atualizada com `node werzatsong.js --update` (ver [Atualizar o WerZatSong](#atualizar-o-werzatsong)).

---

## Instalação

### 1. Instalar os programas de que o WerZatSong precisa

O WerZatSong precisa destes programas gratuitos:

| Programa | Para que serve |
|---|---|
| [**Node.js**](https://nodejs.org) 22 ou mais recente (a versão **LTS**) | Faz o WerZatSong funcionar |
| [**Python**](https://www.python.org/downloads) 3.13 ou mais recente | Faz as impressões digitais e roda o modo Shazam |
| [**FFmpeg**](https://ffmpeg.org/download.html) | Lê e encurta os arquivos de áudio |

O jeito mais rápido no **Windows** é abrir o **Prompt de Comando** (apertar a tecla Windows, digitar `cmd`, apertar Enter) e digitar estes comandos um de cada vez:

```
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.14
winget install Gyan.FFmpeg
```

Digitar os mesmos comandos de novo mais tarde atualiza os programas, o que vale a pena de vez em quando: o FFmpeg e o Python recebem correções de segurança, e o FFmpeg abre arquivos que vêm de desconhecidos.

O Windows em processadores ARM (como os notebooks Snapdragon) também precisa do Rust e das Build Tools de C++, explicados mais abaixo em *Instalando à mão*, porque alguns pacotes do Python não têm uma versão pronta para ele.

No **macOS**, o [Homebrew](https://brew.sh) instala todos:

```
brew install node python@3.14 ffmpeg
```

No **Linux**, o gerenciador de pacotes da distribuição os instala:

| Distribuição | Comando |
|---|---|
| Debian, Ubuntu, Mint | `sudo apt install nodejs npm python3 python3-pip python3-venv ffmpeg` |
| Fedora (o FFmpeg vem do RPM Fusion) | `sudo dnf install nodejs npm python3 python3-pip ffmpeg` |
| Arch, Manjaro | `sudo pacman -S nodejs npm python python-pip ffmpeg` |

No Linux em processadores ARM, como um Raspberry Pi, o modo MusicBrainz também precisa do `fpcalc` do Chromaprint, já que o WerZatSong só vem com ele para processadores Intel e AMD de 64 bits. Ele é instalado com `sudo apt install libchromaprint-tools` (Debian, Ubuntu, Mint), `sudo dnf install chromaprint-tools` (Fedora) ou `sudo pacman -S chromaprint` (Arch, Manjaro).

Versões mais antigas das distribuições ainda podem trazer um Node.js anterior ao 22 ou um Python anterior ao 3.13. As versões são conferidas mais abaixo, e *Instalando à mão* explica como obter versões mais novas.

<details>
<summary><b>Instalando à mão</b></summary>

<br>

**Rust e Build Tools de C++.** Só são necessários no Windows em processadores ARM, ou quando o `pip install` do passo 2 diz que falta um deles. O instalador do Rust está no [rust-lang.org.](https://www.rust-lang.org/tools/install) No Windows, as Build Tools de C++ são as [Build Tools para Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/) 2017 ou mais recentes: marcar **"Desenvolvimento para desktop com C++"** no instalador e reiniciar o computador. No macOS, o `xcode-select --install` no Terminal as instala, e no Linux o gerenciador de pacotes (`build-essential` e `python3-dev` no Debian, Ubuntu e Mint, `gcc gcc-c++ python3-devel` no Fedora, `base-devel` no Arch e Manjaro).

**Windows.** Baixar cada programa pelos links acima. No instalador do Python, marcar **"Add python.exe to PATH"** na primeira tela. O FFmpeg vem como um arquivo ZIP sem instalador: extraí-lo em um lugar definitivo (por exemplo `C:\ffmpeg`) e adicionar a pasta `bin` dele ao PATH:

1. Apertar a tecla Windows, digitar **variáveis de ambiente** e abrir **Editar as variáveis de ambiente do sistema.**
2. Clicar em **Variáveis de Ambiente...,** selecionar **Path** na lista de cima e clicar em **Editar...**
3. Clicar em **Novo,** digitar o caminho da pasta `bin` (por exemplo `C:\ffmpeg\bin`) e clicar em **OK** em todas as janelas.

**macOS.** Os sites do Node.js e do Python têm instaladores (arquivos `.pkg`) que os colocam no PATH sozinhos. Para o FFmpeg, baixar uma versão para macOS pelo [site do FFmpeg,](https://ffmpeg.org/download.html) extraí-la e mover o arquivo `ffmpeg` para `/usr/local/bin` (o comando `sudo mv ffmpeg /usr/local/bin/` no Terminal faz isso). Se o macOS bloqueá-lo na primeira vez por vir de um desenvolvedor não identificado, permitir em **Ajustes do Sistema** → **Privacidade e Segurança.**

**Linux.** O [nvm](https://github.com/nvm-sh/nvm) instala qualquer versão do Node.js sem permissões de administrador (`nvm install --lts`), e o Python 3.14 está no [python.org](https://www.python.org/downloads) ou, no Ubuntu, no [PPA deadsnakes.](https://launchpad.net/~deadsnakes/+archive/ubuntu/ppa) Para o FFmpeg, as versões estáticas indicadas no [site do FFmpeg](https://ffmpeg.org/download.html) funcionam em qualquer distribuição: extrair uma e mover o arquivo `ffmpeg` para `/usr/local/bin`.

</details>

Depois, abrir uma janela **nova** do terminal e digitar estes comandos um de cada vez. Cada um deve mostrar um número de versão:

```
node -v
npm -v
python --version
pip --version
ffmpeg -version
```

No macOS e no Linux, o Python e o pip costumam se chamar `python3` e `pip3`: usar esses nos comandos deste guia. O WerZatSong encontra o `python3` sozinho.

![As verificações das versões do Rust, do Node.js, do Python e do FFmpeg](../images/programs.png)

Se algum deles responder *"não é reconhecido como um comando interno ou externo"* (Windows) ou *"command not found"* (macOS e Linux), o sistema não encontra esse programa, porque ele não está no PATH. Instalá-lo de novo e abrir uma janela nova do terminal.

### 2. Baixar e instalar o WerZatSong

1. Nesta página, clicar no botão verde **<> Code** → **Download ZIP,** e extraí-lo em qualquer pasta (por exemplo `C:\WerZatSong-main` no Windows ou `~/WerZatSong-main` no macOS e no Linux). *(Com o Git, `git clone https://github.com/Nel80s/WerZatSong.git` o baixa como pasta do Git, que é [atualizada](#atualizar-o-werzatsong) com o Git.)*
2. Abrir um terminal nessa pasta. No Windows, abrir a pasta no Explorador de Arquivos, clicar na barra de endereço no alto, digitar `cmd` e apertar Enter. No macOS e no Linux, digitar no Terminal `cd` seguido do caminho da pasta. Todos os comandos daqui em diante são digitados ali.
3. Digitar estes comandos um de cada vez:

   ```
   npm install
   pip install -r requirements.txt
   ```

<details>
<summary><b>Se a instalação com <code>pip install</code> não funcionar</b></summary>

<br>

Geralmente é um destes casos:

**Um erro que menciona Rust.** Um pacote do Python não tem uma versão pronta para este computador e precisa ser compilado, o que exige o Rust. Um pip antigo também pode ser a causa: primeiro digitar `python -m pip install --upgrade pip` e tentar de novo. Se o erro continuar, instalar o Rust como mostrado em *Instalando à mão* no [passo 1](#1-instalar-os-programas-de-que-o-werzatsong-precisa), conferir com `rustc --version` em uma janela nova do terminal e digitar de novo os comandos `pip install`.

![O erro quando falta o Rust](../images/rust-error.png)

**Um erro que menciona um compilador C ou C++, de Microsoft Visual C++ ou de Build Tools.** Aqui também um pacote do Python precisa ser compilado, o que exige as Build Tools de C++. Instalá-las como mostrado em *Instalando à mão* no [passo 1](#1-instalar-os-programas-de-que-o-werzatsong-precisa), reiniciar o computador no Windows e digitar de novo os comandos `pip install`.

![O erro quando faltam as Build Tools de C++](../images/shazam-error.png)

**Um erro que menciona o isal.** O isal só serve para carregar mais rápido os arquivos do banco de dados no Audfprint, e o WerZatSong funciona sem ele: colocar um `#` antes de `isal` no `requirements.txt` e digitar `pip install -r requirements.txt` de novo.

**Um erro que menciona "externally-managed-environment"** (macOS com o Python do Homebrew, Linux recentes). Ali o Python não instala pacotes para o sistema inteiro, então eles vão para um ambiente virtual dentro da pasta do WerZatSong:

```
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Depois do [primeiro uso,](#4-primeiro-uso) escrever o caminho completo de `.venv/bin/python` como `PYTHON_COMMAND` no [arquivo de configurações](#o-arquivo-de-configurações-env) (por exemplo `/Users/nome/WerZatSong-main/.venv/bin/python`), para que o WerZatSong o use.

</details>

### 3. (Opcional) Obter um webhook do Discord e as chaves de API

Este passo pode ser pulado. O Audfprint e o Shazam não precisam de nenhuma chave de API, e sem um webhook nada é publicado no Discord: os resultados continuam sendo salvos na pasta `logs` (ver [Rodar sem webhook ou sem uma chave de API](#rodar-sem-webhook-ou-sem-uma-chave-de-api)).

**Um webhook do Discord** é um endereço privado que permite ao WerZatSong publicar em um canal de um servidor:

1. No Discord, criar um servidor se ainda não houver um (o **+** no fim da lista de servidores).
2. Ao lado de um canal de texto, clicar no ícone de engrenagem (**Editar canal**) → **Integrações** → **Webhooks** → **Novo webhook.**
3. Clicar no novo webhook e depois em **Copiar URL do webhook.**

**Uma chave do Audiotag** (só para o modo Audiotag): criar uma conta gratuita no [audiotag.info,](https://audiotag.info) abrir a [seção do usuário](https://user.audiotag.info) → **API keys** → **Create new API key** e copiar a chave.

[O modo Audiotag](#o-modo-audiotag) explica como o Audiotag desconta da conta os segundos que recebe, quanto de cada música é enviado e como os pedidos são espaçados.

**Uma chave do AcoustID** (só para o modo MusicBrainz): criar uma conta gratuita no [acoustid.org,](https://acoustid.org) abrir [My Applications](https://acoustid.org/my-applications) → **Register a new application,** preencher os campos com qualquer coisa, clicar em **Register** e copiar a **API key.**

### 4. Primeiro uso

A primeira busca prepara o WerZatSong. Digitar **um** destes comandos, conforme as chaves obtidas no [passo 3](#3-opcional-obter-um-webhook-do-discord-e-as-chaves-de-api):

| Chaves obtidas no passo 3 | Comando | O WerZatSong pede |
|---|---|---|
| As duas | `node werzatsong.js --audfprint --audiotag --musicbrainz --shazam` | a URL do webhook, a chave do Audiotag e a chave do AcoustID |
| Só a chave do Audiotag | `node werzatsong.js --audfprint --audiotag --shazam` | a URL do webhook e a chave do Audiotag |
| Só a chave do AcoustID | `node werzatsong.js --audfprint --musicbrainz --shazam` | a URL do webhook e a chave do AcoustID |
| Nenhuma | `node werzatsong.js --audfprint --shazam --no-discord` | nada |

**Para usar o WerZatSong sem o webhook do Discord, apertar Enter quando ele for pedido: os resultados dessa busca são salvos só na pasta `logs`. Com `--no-discord` no comando, ou `NO_DISCORD=true` no [arquivo de configurações,](#o-arquivo-de-configurações-env) ele nem é pedido.**

O WerZatSong cria as pastas de que precisa (`input`, `database`, `logs` e algumas pastas de trabalho) e o [arquivo de configurações](#o-arquivo-de-configurações-env) dele, e depois pede aquilo de que o comando precisa. Para colar, apertar **Ctrl+V** ou clicar com o botão direito no Prompt de Comando, **Cmd+V** no Terminal do macOS e **Ctrl+Shift+V** na maioria dos terminais Linux.

O que for colado e não estiver certo é apontado e pedido de novo, e o WerZatSong indica a opção que segue sem aquilo.

Então o WerZatSong para, porque ainda não há nada para buscar: as pastas `database` e `input` ainda estão vazias.

![O primeiro uso, pedindo o webhook e as chaves](../images/setup.png)

`node werzatsong.js --check` verifica a configuração a qualquer momento sem buscar: o Node.js, o Python e os pacotes dele, o FFmpeg, o banco de dados, o webhook e as chaves no `.env` e o arquivo de créditos. Ele não muda nada, nem o `.env`, e no final diz se tudo o que uma busca precisa está pronto.

![O --check apontando dois problemas](../images/check.jpg)

### 5. Adicionar o banco de dados de impressões digitais

Só é necessário para o modo Audfprint: `node werzatsong.js --shazam --no-discord` já busca só com o Shazam, sem banco de dados.

1. Baixar arquivos ou pastas do banco de dados no [wzs.cosine.club.](https://wzs.cosine.club) Um bom primeiro é o `watzatsong.zip` (1,4 GB), com gravações publicadas no WatZatSong para descobrir o que são.
2. **Extrair os arquivos ZIP:** no Windows, clicar com o botão direito em um e escolher **Extrair Tudo.** O WerZatSong só lê os arquivos `.pklz` dentro deles, não o ZIP em si.
3. Colocar as pastas extraídas na pasta `database`. As pastas dentro delas podem ficar do jeito que estão.

O banco de dados completo ocupa centenas de gigabytes e é lido por inteiro a cada busca com o Audfprint, então fica bem mais rápido em um SSD do que em um disco externo ou mais antigo. Não é preciso baixar tudo de uma vez: para muitas buscas, alguns arquivos PKLZ das fontes certas (o mesmo gênero, os mesmos anos) funcionam igualmente bem. O nome de um arquivo PKLZ costuma dizer o que ele contém, e `--folder` busca em uma só pasta do banco de dados.

Para guardar o banco de dados em outro lugar, como outro disco, escrever essa pasta como `DATABASE_FOLDER` em `.env` (por exemplo `DATABASE_FOLDER=D:\pklz`, `DATABASE_FOLDER=/Volumes/Drive/pklz` ou `DATABASE_FOLDER=~/pklz`).

![As pastas do banco de dados dentro da pasta database](../images/database.png)

![O --folders listando as pastas do banco de dados aceitas por --folder](../images/folders.jpg)

---

## Buscar músicas

1. **Colocar as músicas na pasta `input`:** até **30 arquivos de áudio** por busca, em MP3, FLAC, WAV, M4A, AAC, OGG, Opus, WMA ou AIFF. Arquivos com menos de 5 segundos podem não ser buscados direito, e nomes de arquivo simples, sem símbolos raros, funcionam melhor.

   O WerZatSong busca arquivos de áudio, não links: uma música que está no YouTube ou em outro site precisa ser salva como arquivo de áudio primeiro.

   As músicas em pastas dentro de `input` também são buscadas, em qualquer profundidade, exceto os arquivos e pastas cujo nome começa com um ponto e as pastas chamadas `searched`, onde o `--move-searched` coloca os arquivos buscados.

   O Audfprint também aceita os arquivos de impressões digitais do próprio audfprint: os arquivos `.afpt` como estão, e os arquivos de picos `.afpk`, que antes são transformados em `.afpt`. Só o Audfprint os busca. Junto com músicas, eles contam nos mesmos 30 arquivos, enquanto uma busca só de arquivos `.afpt` e `.afpk` aceita qualquer quantidade deles.

   O `--no-song-limit`, ou `NO_SONG_LIMIT=true` no `.env` para toda busca, tira o limite em uma busca só com o Audfprint, para as músicas e os arquivos `.afpt` e `.afpk` juntos (ver [Acelerar o Audfprint](#acelerar-o-audfprint)).

   `--input <pasta>` busca as músicas de outra pasta em vez disso, e `INPUT_FOLDER` no `.env` muda a pasta de toda busca sem essa opção.

2. **Iniciar a busca** com os modos desejados, por exemplo as quatro:

   ```
   node werzatsong.js --audfprint --audiotag --musicbrainz --shazam
   ```

   Os modos também podem ser definidos de uma vez no [arquivo de configurações,](#o-arquivo-de-configurações-env) por exemplo `AUDFPRINT=true` e `SHAZAM=true`, e então `node werzatsong.js` sozinho os inicia. Um modo digitado no comando também roda, e `--shazam false` deixa o Shazam de fora dessa busca.

3. **Esperar o "Busca concluída!"** Os modos online publicam assim que encontram algo, enquanto o Audfprint demora mais e publica no final.

4. **Esvaziar a pasta `input`** antes do próximo lote: o WerZatSong deixa os arquivos lá, e a próxima busca os buscaria de novo. O `--move-searched` faz isso no fim da busca (ver [Mover os arquivos buscados](#mover-os-arquivos-buscados)).

> [!NOTE]
> No Windows, clicar dentro da janela do Prompt de Comando enquanto o WerZatSong trabalha o deixa em pausa enquanto houver texto selecionado: se ele parecer travado, apertar **Esc.** Selecionar texto nos terminais do macOS e do Linux não o pausa.

### Mover os arquivos buscados

O `--move-searched` move os arquivos de uma busca para outra pasta quando a busca inteira termina, para que a pasta de entrada fique pronta para o próximo lote. Os arquivos só são movidos nesse momento, mesmo quando os modos que eles esperam terminam antes. Um arquivo é movido quando tem uma resposta, uma correspondência ou nenhuma correspondência, de cada modo que ele espera:

| Palavras | Os arquivos esperam |
|---|---|
| nenhuma (o padrão) | o Audfprint, ou cada modo do comando quando o Audfprint não está entre eles |
| `all` | cada modo do comando, mesmo com outras palavras |
| `with-audfprint`, `with-audiotag`, `with-musicbrainz`, `with-shazam` | cada modo indicado, um ou mais |

As palavras vão antes da pasta, depois dela ou dos dois lados, e maiúsculas e minúsculas não importam nelas:

```
node werzatsong.js --audfprint --shazam --move-searched with-shazam "D:/Lostwave/buscados"
node werzatsong.js --audfprint --audiotag --shazam --move-searched "D:/Lostwave/buscados" with-audiotag with-shazam
```

- Sem uma pasta, os arquivos vão para uma pasta nova dentro de `searched`, na pasta de entrada, com o mesmo nome da pasta de resultados da busca em `logs`.
- Os arquivos mantêm as suas pastas, e as pastas que ficam vazias depois de mover os arquivos são apagadas.
- Uma pasta relativa parte da pasta em que o comando é digitado. O nome da pasta é usado como está escrito, com as maiúsculas.
- Um arquivo fica na pasta de entrada quando um modo que ele espera termina com um erro nele, ou para antes de chegar a ele. O fim da busca lista os arquivos que ficam. Para o Audfprint, a resposta chega quando ele termina, então um arquivo do banco de dados que falha não segura os arquivos.
- `all`, e nenhuma palavra, esperam só os modos que rodam: um deixado de fora no começo, como o Audiotag sem chave, não é esperado. Um modo indicado com uma palavra `with-` é esperado mesmo assim. Uma palavra `with-` de um modo que não está no comando recebe um aviso e é ignorada.
- Um arquivo de impressões digitais ou de picos do Audfprint (`.afpt` ou `.afpk`), que só o Audfprint busca, é movido quando os arquivos esperam o Audfprint, e fica nos outros casos.
- Uma pasta com o nome de uma palavra é escrita `./with-shazam` (`.\with-shazam` no Windows), ou com a palavra digitada duas vezes: `--move-searched with-shazam with-shazam` move os arquivos que o Shazam respondeu para uma pasta chamada `with-shazam`.
- Uma palavra `with-` no meio do nome da pasta faz parte do nome. Uma palavra com um caractere de diferença, como `with-shazm`, `with_shazam` ou `withshazam`, também é tomada como parte da pasta. As duas recebem um aviso.
- Antes da busca, o terminal diz quais modos os arquivos esperam e para onde eles vão. Um arquivo que já esteja lá nunca é substituído: o que foi movido recebe um número, como `musica (2).flac`. Uma pasta que não pode ser criada ou que não aceita gravação faz o WerZatSong parar antes de a busca começar.
- Uma busca que para, por um travamento ou por Ctrl+C, não move nada. O [`--resume`](#retomar-uma-busca-interrompida---resume) move os arquivos no fim dele.

`MOVE_SEARCHED` no [arquivo de configurações](#o-arquivo-de-configurações-env) move os arquivos de toda busca sem `--move-searched`. `MOVE_SEARCHED=true` faz o que o `--move-searched` sozinho faz, e qualquer outro valor traz as palavras e a pasta dele, como `MOVE_SEARCHED=with-shazam D:\Lostwave\searched`. Uma pasta relativa ali parte da pasta do WerZatSong. `--move-searched false` não move nada em uma só busca.

### Idiomas

Tudo o que o WerZatSong mostra e escreve pode estar em inglês, francês, italiano ou português (brasileiro). Adicionar `--language` (ou `-l`) com uma destas opções:

| Idioma | `--language` |
|---|---|
| Inglês (o padrão) | `English` ou `en` |
| Francês | `Français`, `French` ou `fr` |
| Italiano | `Italiano`, `Italian` ou `it` |
| Português | `Português`, `Portuguese` ou `pt` |

Maiúsculas e acentos não importam, então `--language portugues` também funciona:

```
node werzatsong.js --audfprint --language Português
```

Para um idioma que o WerZatSong não tem, aparece um aviso e a busca continua em inglês.

Para usar um idioma sempre, escrever no [arquivo de configurações](#o-arquivo-de-configurações-env) `LANGUAGE=Português` ou `LANGUAGE=pt`. O `--language` continua decidindo no comando em que aparece.

Para traduzir o WerZatSong para outro idioma, ou para melhorar uma tradução, ver o [**TRANSLATION_GUIDE.md.**](TRANSLATION_GUIDE.md) Um arquivo de tradução novo funciona assim que é colocado na pasta `localizations`.

### Rodar sem webhook ou sem uma chave de API

Toda vez que é iniciado, o WerZatSong pede o que falta:

- o webhook do Discord, quando o `.env` não tem um e o comando não tem `--webhook-link` (Enter continua sem o Discord até o próximo início);
- uma chave de API, quando o modo dela está no comando, o `.env` não tem uma e o comando não tem `--audiotag-key` ou `--musicbrainz-key`.

Duas opções mudam isso:

- **`--no-discord`** não publica nada no Discord, mesmo quando o `.env` tem um webhook, e não pede um. Os resultados continuam sendo salvos em `logs`. Duas palavras publicam só parte das mensagens, e pedem o webhook: `--no-discord keep-match` publica só as mensagens de "correspondência encontrada", e `--no-discord keep-nomatch` só as de "nenhuma correspondência encontrada". Com qualquer uma delas, o aviso sobre os arquivos do banco de dados que não puderam ser buscados é enviado mesmo assim. `--no-discord all` é o mesmo que `--no-discord` sozinho. `NO_DISCORD` no `.env` faz o mesmo para todo comando, com `true`, `keep-match` ou `keep-nomatch`, e `--no-discord false` publica todas as mensagens em um só comando.

- **`--no-prompt`** nunca para para perguntar nada, para buscas que ninguém está acompanhando, como scripts ou tarefas agendadas. O WerZatSong usa o que estiver no `.env`, e o webhook ou as chaves de `--webhook-link`, `--audiotag-key` e `--musicbrainz-key` quando o comando os tem. Sem webhook, nada é publicado no Discord, e o WerZatSong avisa disso ao iniciar. Sem a chave do Audiotag ou do AcoustID, essa busca não começa e recebe um aviso, enquanto as outras seguem normalmente. Se não sobrar nenhum dos modos escolhidos, o WerZatSong para. `NO_PROMPT=true` no `.env` faz o mesmo para todo comando, e `--no-prompt false` pergunta como de costume em um só comando.

Por exemplo, com um `.env` vazio, isto roda o Audfprint e o Shazam, pula o MusicBrainz e o Audiotag e não publica nada no Discord:

```
node werzatsong.js --audfprint --musicbrainz --audiotag --shazam --no-prompt
```

Para adicionar o webhook ou uma chave mais tarde, iniciar o WerZatSong uma vez sem essas opções e colar quando for pedido, ou escrever direto no [`.env`](#o-arquivo-de-configurações-env).

### Várias chaves de API

O `AUDIOTAG_KEY` e o `ACOUSTID_KEY` no `.env` aceitam cada um uma chave ou várias, separadas por vírgulas: `ACOUSTID_KEY=chave1,chave2,chave3`. Quando o WerZatSong pede uma chave, várias podem ser coladas do mesmo jeito. Cada modo usa uma chave por vez, começando pela primeira, e fica com ela enquanto funciona.

<details>
<summary><b>Como as chaves são usadas</b></summary>

<br>

- Quando uma chave falha, porque o servidor falhou, está ocupado ou não responde a tempo, aquela música é buscada de novo com a chave seguinte. Quando todas as chaves falham uma depois da outra na mesma música, o modo passa para a música seguinte, começando de novo pela primeira chave.
- Uma chave que o Audiotag ou o AcoustID não aceita, como a chave de uma conta do Audiotag sem crédito, fica de fora até o fim da busca. Quando não sobra nenhuma chave, esse modo para e os outros continuam.
- Um erro sobre a própria música não é tentado com outra chave: um arquivo que o Audiotag não consegue ler ou acha curto demais, ou um pedido ao AcoustID recusado pelo que pedia, como uma impressão digital que ele não consegue ler.
- Com uma só chave, um pedido ao AcoustID que não recebe resposta, ou que o AcoustID recusa porque o servidor dele falhou, está indisponível ou recebeu pedidos demais, é enviado de novo até duas vezes, com 3 segundos de intervalo.
- Um valor que não é uma chave recebe um aviso e fica de fora. As mensagens mostram só os últimos 4 caracteres de cada chave.

</details>

### Chaves de API para um só comando

`--audiotag-key` e `--musicbrainz-key` acrescentam chaves só para um comando, como o `--webhook-link` faz com o webhook. Essas chaves não são salvas, e vêm primeiro: a busca começa com elas e continua com as chaves do `.env` quando elas falham. Com elas, o WerZatSong não pede uma chave, mesmo quando o `.env` não tem nenhuma:

```
node werzatsong.js --audiotag --musicbrainz --audiotag-key 0123456789abcdef0123456789abcdef --musicbrainz-key "AbCdE12345, FgHiJ67890"
```

- Cada opção aceita uma chave ou várias, separadas por vírgulas, com ou sem aspas, verificadas e usadas como descrito em [Várias chaves de API](#várias-chaves-de-api).

### Webhook, nome e imagem

As mensagens do Discord são publicadas no webhook do `.env`, com o nome WerZatSong e a imagem dele. Cada um dos três pode ser mudado no [arquivo de configurações,](#o-arquivo-de-configurações-env) ou só para um comando com uma opção, que fica no lugar da configuração:

| O que muda | Configuração no `.env` | Opção para um só comando |
|---|---|---|
| O webhook em que as mensagens são publicadas | `WEBHOOK_URL` | `--webhook-link` |
| O nome com que são publicadas, de 1 a 80 caracteres | `WEBHOOK_NAME` | `--webhook-name` |
| A imagem ao lado delas, como link para uma imagem nos servidores do Discord | `WEBHOOK_AVATAR` | `--webhook-avatar` |

Um `WEBHOOK_NAME` ou `WEBHOOK_AVATAR` vazio indica o nome ou a imagem do WerZatSong. O link depois de `--webhook-link` não é salvo, e com essa opção o WerZatSong não pede um webhook, mesmo quando o `.env` não tem um. Um nome com espaços pode ser escrito com ou sem aspas:

```
node werzatsong.js --audfprint --webhook-link "https://discord.com/api/webhooks/..." --webhook-name "Night Shift"
```

**Como conseguir o link de uma imagem**

O Discord só mostra uma imagem no formato `.webp` cujo link começa com `https://cdn.discordapp.com/icons/`, `https://cdn.discordapp.com/app-icons/` ou `https://cdn.discordapp.com/avatars/`: os links dos ícones de servidores, dos ícones de aplicativos e das fotos de perfil. O WerZatSong primeiro tira a parte a partir de um `?` ou `#`, como um tamanho, e muda `.png`, `.jpg` ou `.jpeg` no final para `.webp`. Depois, só aceita o link quando ele termina em `.webp`. Para conseguir um para qualquer imagem:

1. Em [discord.com/developers/applications,](https://discord.com/developers/applications) criar um aplicativo com **New Application** e enviar a imagem como o **App Icon** dele.
2. Clicar com o botão direito no ícone nessa página e copiar o endereço da imagem (**Copiar endereço da imagem** ou uma opção parecida, dependendo do navegador).

Um `--webhook-link` que não é o link de um webhook do Discord recebe um aviso, e nada é publicado: o webhook do `.env` não é usado no lugar dele, então nenhuma mensagem vai para outro canal.

### O modo Audiotag

O Audiotag desconta da conta os segundos de áudio que recebe.

**O que é enviado de cada música**

| O que faz | Padrão | Configuração no `.env` |
|---|---|---|
| Quantos segundos de cada música, desde o começo, vão para o Audiotag | 180 | `AUDIOTAG_SECONDS` (de 15 a 180) |
| Uma música mais curta que esse número de segundos é repetida até durar isso, já que o Audiotag recusa áudio curto demais | 15 | `AUDIOTAG_MIN_SECONDS` (de 5 a 60) |

Menos segundos fazem os segundos grátis da conta durarem para mais músicas, mas dão ao Audiotag menos da música para reconhecer.

O Audiotag aceita arquivos de até 2 MB, então um MP3 menor é enviado como está. Um MP3 maior, ou uma música em outro formato, é enviado como uma cópia em 8 kHz mono em FLAC, que comprime sem perda: 8 kHz mono é o formato com que o motor do Audiotag trabalha. A cópia tem todos os segundos que couberem.

**Esperas entre uma música e outra**

Para que o servidor do Audiotag não seja consultado com frequência demais de um só computador, o WerZatSong espaça os pedidos:

| O que faz | Padrão | Configurações no `.env` |
|---|---|---|
| Antes de cada música depois da primeira, espera um número aleatório de segundos entre estes dois | 10 e 30 | `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX` (de 0 a 300; as duas em 0 para não esperar) |
| Cada vez que esse número de músicas foi buscado com a mesma chave, faz uma pausa desse número de segundos | 100 músicas, 300 segundos | `AUDIOTAG_PAUSE_AFTER` (de 0 a 1000; 0 para nenhuma pausa), `AUDIOTAG_PAUSE_SECONDS` (de 60 a 3600) |

As músicas são contadas de uma busca para outra, em `logs/_audiotag_usage.json`, onde cada chave é guardada só como hash.

**Mudar as configurações**

Cada configuração vai no [arquivo de configurações](#o-arquivo-de-configurações-env), por exemplo `AUDIOTAG_SECONDS=60`. Para um só comando, cada uma também tem uma opção com o mesmo nome em minúsculas e com hifens, que fica no lugar da configuração: `--audiotag-seconds 60` (ver [Todas as opções](#todas-as-opções)). Um valor que não pode ser usado, como um fora do intervalo, é apontado quando seria usado, e o seguinte fica no lugar dele: o valor do `.env`, depois o padrão.

**Erros**

As chaves que falham, ou que o Audiotag não aceita, são tratadas como descrito em [Várias chaves de API](#várias-chaves-de-api). Uma música que termina com um erro não recebe a mensagem "nenhuma correspondência encontrada" no Discord.

### O modo Shazam

O Shazam pode responder a uma única parte de uma música com uma correspondência confiante para a música errada. Por isso o WerZatSong envia partes de 12 segundos espalhadas pela música, do meio para as pontas, e uma música conta como encontrada quando duas partes dão a mesma música em pontos que batem. Em uma música de menos de 24 segundos, duas partes não cabem lado a lado, então basta uma parte. A busca de uma música para assim que ela conta como encontrada. Uma música de 24 segundos ou mais encontrada por uma só parte vai para o arquivo de resultados, mas não é publicada.

Ao lado da música, o WerZatSong mostra um vídeo do YouTube quando o Shazam tem um, para comparar os dois de ouvido. O vídeo é procurado pelos nomes da música e do artista, então pode ser outra versão ou, com um título comum como "Untitled", outra música completamente diferente. Ele não diz se a correspondência está certa.

**Quantas partes são enviadas**

| O que faz | Padrão | Configuração no `.env` |
|---|---|---|
| Quantas partes de cada música vão no máximo para o Shazam | Quantas forem necessárias para cobrir a música, no máximo 30 | `SHAZAM_MAX_WINDOWS` (de 1 a 100) |
| Depois de quantas partes sem nenhuma correspondência a música é tomada como uma que o Shazam não conhece | Metade das partes que cobrem a música, arredondada para cima, no mínimo 5 e no máximo 15 | `SHAZAM_GIVE_UP_AFTER` (de 1 a 100) |

As partes que cobrem uma música são uma para cada 12 segundos, mais uma para um último trecho mais curto: 30 partes cobrem 6 minutos. Elas são distribuídas por igual na música, então podem se sobrepor: de uma música de 19 segundos são enviados os primeiros 12 segundos e os últimos 12. Uma música de 12 segundos ou menos é enviada inteira, como uma só parte, e uma música de mais de 6 minutos recebe 30 partes com intervalos entre elas. Com os valores padrão:

| Duração da música | Partes no máximo | Partes testadas quando nenhuma encontra algo |
|---|---|---|
| 12 segundos ou menos | 1 | 1 |
| 24 segundos | 2 | 2 |
| 1 minuto | 5 | 5 |
| 2 minutos | 10 | 5 |
| 3 minutos | 15 | 8 |
| 4 minutos | 20 | 10 |
| 5 minutos | 25 | 13 |
| 6 minutos ou mais | 30 | 15 |

**Esperas entre uma parte e outra**

O Shazam limita os pedidos quando recebe mais do que poucas partes próximas umas das outras. Por isso o WerZatSong envia no máximo 3 partes em 60 segundos, com pelo menos 2 segundos de intervalo, contando as partes enviadas logo antes, inclusive por buscas anteriores. Nesse ritmo, 15 partes levam pelo menos 4 minutos, e 30 partes pelo menos 9.

**Mudar as configurações**

Cada configuração vai no [arquivo de configurações](#o-arquivo-de-configurações-env), por exemplo `SHAZAM_MAX_WINDOWS=10`. Para um só comando, cada uma também tem uma opção com o mesmo nome em minúsculas e com hifens, que fica no lugar da configuração: `--shazam-max-windows 10` (ver [Todas as opções](#todas-as-opções)). Um valor que não pode ser usado, como um fora do intervalo, é apontado quando seria usado, e o seguinte fica no lugar dele: o valor do `.env`, depois o padrão.

<details>
<summary><b>Quando o Shazam limita os pedidos ou não responde</b></summary>

<br>

Quando o Shazam limita os pedidos do computador (HTTP 429), está inacessível ou não responde em 30 segundos, o WerZatSong espera e pede de novo a mesma parte, depois de pausas de 60, 120 e 300 segundos. Cada limite também deixa os 60 segundos do ritmo acima 30 segundos mais longos, até 180, até o fim da busca. Se ainda falhar depois da última pausa, a música fica sem resultado e o modo Shazam para, enquanto os outros modos continuam.

</details>

---

## Entender os resultados

Para cada música, cada modo publica uma mensagem no Discord: o que encontrou, ou "nenhuma correspondência encontrada". Em uma busca de mais de 30 arquivos, o Audfprint publica em vez disso uma só mensagem para a busca inteira (ver [O Audfprint no Discord](#o-audfprint-no-discord)). Os resultados publicados no Discord são os mais confiáveis, os que têm menos chance de ser falsos positivos.

Cada busca também ganha uma pasta própria dentro de `logs`, com o nome da data e da hora em que começou (por exemplo `logs/2026-11-25_14-03-51`). Cada modo que encontra algo escreve ali um arquivo de texto por música, falsos positivos incluídos, e cada busca escreve três arquivos para a busca inteira, com o nome da mesma data e hora:

| Arquivo | O que contém |
|---|---|
| `<nome do arquivo>.musicbrainz.txt` | Uma linha por correspondência, com a pontuação e o link da faixa no AcoustID |
| `<nome do arquivo>.audiotag.txt` | A correspondência do jeito que o Audiotag manda |
| `<nome do arquivo>.shazam.txt` | A música que o Shazam encontrou, com o link do Shazam e, quando há, um vídeo do YouTube |
| `<nome do arquivo>.audfprint.txt` | Todos os candidatos, primeiro os que têm mais hashes alinhados (ver [Como ler uma entrada do Audfprint](#como-ler-uma-entrada-do-audfprint)) |
| `!summary_<data e hora>.txt` | As correspondências de cada modo e uma legenda das colunas do Audfprint (ver [Os arquivos da busca inteira](#os-arquivos-da-busca-inteira)) |
| `!summary_high_matches_<data e hora>.txt` | Todas as correspondências do Audfprint, em uma tabela |
| `!summary_low_matches_<data e hora>.txt` | Todos os candidatos borderline do Audfprint, em uma tabela |

![Entradas de um arquivo de resultados do Audfprint](../images/results.jpg)

### Registros de atividade

Os modos MusicBrainz, Audiotag e Shazam também escrevem dois registros cada um na mesma pasta, encontrando algo ou não: um registro de atividade com uma linha por música, e um registro de depuração com cada resposta do serviço do jeito que chegou. As chaves de API só aparecem neles pelos 4 últimos caracteres.

| Modo | Registro de atividade (uma linha por música) | Registro de depuração (cada resposta do jeito que chegou) |
|---|---|---|
| MusicBrainz | `_musicbrainz_activity.jsonl`, com as correspondências, as faixas com pontuação abaixo de 60% e quantos pedidos ao AcoustID ficaram sem resposta | `_musicbrainz_debug.jsonl` |
| Audiotag | `_audiotag_activity.jsonl`, com o que o Audiotag respondeu, a correspondência ou o erro, quantos segundos ele recebeu, e o formato e o tamanho do arquivo enviado | `_audiotag_debug.jsonl` |
| Shazam | `_shazam_activity.jsonl`, com a duração da música, os dois limites da busca dela e o que cada parte testada obteve | `_shazam_debug.jsonl` |

### Os rótulos do Audfprint

| Rótulo | Significado | Publicado no Discord |
|---|---|---|
| **MUITO FORTE** | Quase certamente a mesma gravação | Sim |
| **FORTE** | Muito provavelmente a mesma gravação | Sim |
| **PROVÁVEL** | Provável, mas vale ouvir | Sim |
| **BORDERLINE** | Vale conferir à mão | Não, vai para o `!summary_low_matches` |
| **NÃO ENCONTRADA** | Abaixo de todos os limites, listada para ficar completa | Não, fica só no arquivo da música |

Os três primeiros rótulos vêm de três escadas, cada uma sendo uma maneira de julgar uma correspondência, e quando mais de uma dá um, vale o mais alto:

- **Pela parcela:** cada degrau pede um número de hashes alinhados e uma parcela dos brutos (cons%), e quanto menos hashes, mais alta a parcela precisa ser. Nada abaixo de 2% conta.
- **Pelo acaso:** arquivos sem relação também alinham alguns hashes, cerca de 3 + 0,35 × √brutos. Quanto mais vezes uma correspondência passa desse número, mais forte ela é, mas uma correspondência com poucos hashes alinhados não pode ter os rótulos mais altos dessa maneira.
- **Pela separação:** uma correspondência real costuma se alinhar em um só ponto, enquanto uma por acaso se alinha quase tão bem em vários. Quanto mais hashes alinhados uma correspondência tem a mais que o melhor outro ponto do par, mais forte ela é.

O que não recebe nenhum dos três é BORDERLINE quando ainda fica pelo menos 1,5 vez acima do acaso, ou quando tem pelo menos 6 hashes alinhados que são pelo menos metade dos brutos.

O `--ladder` escolhe as escadas de um só comando: `all`, ou uma ou mais entre `share`, `chance` e `separation` (escada A, B e C no `!summary`), por exemplo `--ladder share, separation`. O `LADDER` no `.env` faz o mesmo em toda busca. Uma correspondência que só uma escada deixada de fora rotularia fica BORDERLINE ou NÃO ENCONTRADA, pela regra acima. O `legacy` dá os rótulos da versão 3.2.0: só a escada pela parcela, e BORDERLINE para uma correspondência que ela não rotula mas que tem pelo menos 10 hashes alinhados a 2% ou mais, ou pelo menos 65 abaixo de 2%. Junto com `chance` ou `separation`, por exemplo `--ladder legacy, chance`, estas somam os seus rótulos, e o que nenhuma delas rotula segue esta regra para BORDERLINE.

<details>
<summary><b>Os limites exatos</b></summary>

<br>

Pela parcela, o primeiro degrau que uma correspondência alcança dá o rótulo dela:

| Hashes alinhados | cons% | Rótulo |
|---|---|---|
| 65 ou mais | 2 ou mais | MUITO FORTE |
| 45 ou mais | 2 ou mais | FORTE |
| 40 ou mais | 3 ou mais | FORTE |
| 25 ou mais | 5 ou mais | PROVÁVEL |
| 20 ou mais | 6 ou mais | PROVÁVEL |
| 17 ou mais | 7 ou mais | PROVÁVEL |
| 15 ou mais | 8 ou mais | PROVÁVEL |
| 13 ou mais | 10 ou mais | PROVÁVEL |

Pelo acaso, as vezes acima do acaso são alinhados ÷ (3 + 0,35 × √brutos), em que a parte entre parênteses nunca é maior que brutos nem menor que 1:

| Vezes acima do acaso | Rótulo | Hashes alinhados necessários |
|---|---|---|
| 8 ou mais | MUITO FORTE | 65 |
| 4 ou mais | FORTE | 40 |
| 2,5 ou mais | PROVÁVEL | 13 |

Uma correspondência com menos hashes alinhados do que o rótulo dela pede recebe o rótulo mais alto que eles alcançam, e BORDERLINE abaixo de 13.

Pela separação, a diferença é o número de hashes alinhados menos os do melhor outro ponto do par, a pelo menos 5 passos de tempo (cerca de 0,12 s) da correspondência:

| Diferença | Rótulo |
|---|---|
| 14 ou mais | MUITO FORTE |
| 12 ou mais | FORTE |
| 11 ou mais | PROVÁVEL |

</details>

### Como ler uma entrada do Audfprint

Cada entrada de um arquivo do Audfprint ocupa três linhas:

```
[MUITO FORTE] 59 alinhados / 61 brutos (96.72%) | x1 | #0 | example-pack-vol-12.pklz | offset 31.27s
Some Song.mp3 (files/@channel/Some Song.mp3)
Créditos: impressões digitais feitas por Pessoa #1 (planilha) | sugerido por Pessoa #2 (planilha)
```

A primeira linha descreve a correspondência:

| Campo | Significado |
|---|---|
| **RÓTULO** | O quanto a correspondência é provável (ver a tabela acima). |
| **alinhados** | Os hashes correspondentes que se alinham no tempo. É a evidência principal, mas músicas sem relação também alinham alguns por acaso, e mais deles quanto maior for **brutos**, então vale o rótulo. |
| **brutos** | Todos os hashes que o arquivo buscado e a correspondência têm em comum, alinhados ou não. |
| **cons%** | Alinhados dividido por brutos. Arquivos sem relação só chegam a uma parcela alta quando brutos é pequeno, e os rótulos levam isso em conta. |
| **hits** | Quantas vezes os dois arquivos se mostraram alinhados. |
| **rank** | A posição da correspondência na primeira classificação do Audfprint. É uma informação útil, não uma medida de confiança. |
| **arquivo pklz** | O arquivo PKLZ de onde veio a correspondência. |
| **offset** | Onde o arquivo buscado se alinha com a correspondência, em segundos. Um valor negativo quer dizer que o arquivo buscado começa antes. |

A segunda linha é a música encontrada, com o caminho que ela tinha quando as impressões digitais foram feitas, e a terceira linha traz os [créditos.](#créditos-dos-pklz)

`--log compact`, ou `LOG_STYLE=compact` no `.env`, coloca em vez disso cada entrada em uma só linha, com os mesmos campos em uma forma mais curta:

```
[MUITO FORTE] [59/61 | 96.72% | x1 | #0 | 31.27s | example-pack-vol-12.pklz]: Some Song.mp3 | files/@channel/Some Song.mp3 | Créditos: impressões digitais feitas por Pessoa #1 (planilha); sugerido por Pessoa #2 (planilha)
```

O formato vale para os arquivos das músicas, o `!summary` e as mensagens no Discord. No formato compacto, os arquivos das músicas não têm legenda, e a do `!summary` explica a linha.

### Depois de uma correspondência

O Audfprint mostra o nome que o arquivo encontrado tinha quando as impressões digitais foram feitas. Muitas vezes ele traz o artista e o título, mas algumas fontes dão números como nome aos arquivos:

| Nome | O que é | Onde olhar |
|---|---|---|
| `WZS708014-solved.mp3` | Uma publicação no [WatZatSong,](https://www.watzatsong.com) onde as pessoas perguntam que música é uma gravação. `708014` é o número da publicação, e `-solved` quer dizer que ela recebeu uma resposta | `https://www.watzatsong.com/en/name-that-tune/708014.html`, com o número da correspondência no lugar de `708014` |

Uma correspondência diz que a gravação é a mesma, não que o nome dela está certo. Músicas lostwave costumam ser publicadas com um apelido, e o Shazam então responde com esse apelido, por isso vale conferir o nome antes de considerar uma música resolvida.

### Os arquivos da busca inteira

O `!summary` traz, nesta ordem:

1. As configurações com que a busca rodou, e os limites dos rótulos.
2. Uma legenda que explica cada coluna das entradas do Audfprint.
3. O que os outros modos encontraram, música por música.
4. As correspondências do Audfprint, MUITO FORTE, FORTE ou PROVÁVEL, cada uma com os créditos dela.
5. A cobertura: os arquivos do banco de dados que não puderam ser buscados, as músicas sem nenhum candidato, e as músicas que têm candidatos, mas nenhum MUITO FORTE, FORTE ou PROVÁVEL.

`--summary-order`, ou `SUMMARY_ORDER` no `.env`, define a ordem das correspondências do Audfprint:

| Ordem | Como as correspondências são listadas |
|---|---|
| `song` (o padrão) | Música por música, por nome, com as correspondências de cada música abaixo do nome dela |
| `strongest` | Todas em uma só lista, primeiro as que têm mais hashes alinhados, cada uma com o nome da música dela |

As duas tabelas são texto separado por tabulações, para o Excel e outros programas de planilha: `!summary_high_matches` lista todas as correspondências, e `!summary_low_matches` todos os candidatos BORDERLINE, uma linha cada, com os créditos na última coluna. Os números delas têm vírgula decimal. Ao lado do rótulo, `ladder_a`, `ladder_b` e `ladder_c` mostram o rótulo que cada escada dá sozinha, também para uma escada deixada de fora pelo `--ladder`.

Todas as correspondências e todos os candidatos borderline da busca estão nesses arquivos, então os arquivos das músicas de uma busca grande podem ser apagados depois de guardar esses.

No fim da busca, o terminal lista as músicas cujo melhor candidato é MUITO FORTE ou FORTE, e depois conta as músicas cujo melhor candidato é mais fraco e as que não têm nenhum candidato.

### O Audfprint no Discord

`--webhook-style`, ou `WEBHOOK_STYLE` no `.env`, define como os resultados do Audfprint chegam ao Discord:

| Estilo | O que é publicado |
|---|---|
| `songs` | Uma mensagem para cada música: o que o Audfprint encontrou, ou "nenhuma correspondência encontrada" |
| `summary` | Uma só mensagem quando a busca termina, com a melhor correspondência de cada música e o `!summary` anexado |

Sem nenhum dos dois, uma busca de até 30 arquivos usa `songs`, e uma maior `summary`. Os outros modos publicam uma mensagem para cada música nos dois estilos.

A mensagem `summary` diz quantas músicas têm uma correspondência, e depois traz a melhor correspondência de cada uma em duas linhas, primeiro as que têm mais hashes alinhados, quantas couberem na mensagem. Um `!summary` maior que 8 MiB é enviado em partes, uma mensagem cada. Com `--no-discord keep-match` a mensagem só é enviada quando há uma correspondência, e com `--no-discord keep-nomatch` só quando não há nenhuma.

---

## Créditos dos PKLZ

Os arquivos PKLZ são feitos por pessoas da comunidade, e isso dá muito trabalho. Encontrar boas fontes para sugerir também não é simples. Toda entrada do Audfprint termina com os créditos:

- **impressões digitais feitas por** → quem fez o arquivo PKLZ: quem reservou a fonte na [planilha Lostwave Fingerprints.](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) Quando uma linha cita várias pessoas que fizeram cada uma os próprios arquivos, cada arquivo recebe só quem o fez. Quando a planilha não diz, o nome do arquivo ou da pasta dele pode dizer.

- **impressões digitais talvez feitas por** → só um palpite, usado quando não se sabe nada com certeza.

- **sugerido por** → quem sugeriu a fonte, quando a planilha diz com certeza.

- **scraping realizado por** → para um arquivo PKLZ do ReverbNation, quem baixou as músicas dele do ReverbNation, no lugar de *sugerido por*. Cada linha ReverbNation da planilha cita quem reservou um intervalo de IDs do ReverbNation, e o ID de uma música é o nome do arquivo dela, como `7002397.mp3`: a linha cujo intervalo contém o ID dá os nomes, senão a linha do arquivo PKLZ. Quem fez as impressões digitais desses arquivos vem do caminho da música, que contém a pasta de quem os fez, e não da planilha.

- **nenhum crédito conhecido para este pklz** → nada diz quem fez o arquivo nem quem sugeriu a fonte dele.

O que não se sabe fica de fora, então `Créditos: impressões digitais feitas por Pessoa #1 (planilha)` quer dizer que não se sabe com certeza quem sugeriu essa fonte. Os arquivos de resultados também trazem o link da planilha, para que qualquer crédito possa ser conferido lá.

### De onde vem cada crédito

Cada parte da linha termina com a origem dela. A planilha Lostwave Fingerprints é a fonte principal, usada junto com palpites experimentais a partir das outras. O `credits-overrides.tsv` vem antes da planilha, e o arquivo de créditos de um pacote vem antes de todas.

| Final | De onde vem |
|---|---|
| `(arquivo de créditos)` | O arquivo de créditos que veio com o pacote |
| `(credits-overrides.tsv)` | O arquivo `credits-overrides.tsv` deste computador |
| `(planilha)` | A planilha Lostwave Fingerprints |
| `(wzs.cosine.club)` | A pasta de uma pessoa no wzs.cosine.club |
| `(lista embutida)` | As listas de arquivos PKLZ que vêm com o WerZatSong |
| `(nome do arquivo)` | O nome do arquivo PKLZ |
| `(pasta do banco de dados)` | A pasta em que o arquivo PKLZ está, dentro de `database` |
| `(caminho da música)` | O caminho que a música encontrada tinha quando as impressões digitais foram feitas |

### Arquivos de créditos

Um pacote de arquivos PKLZ pode vir com um arquivo de créditos, um pequeno arquivo `.wzsc` ao lado dos arquivos PKLZ que diz quem fez as impressões digitais e quem sugeriu a fonte deles, para o pacote inteiro ou para arquivos específicos. O WerZatSong lê todos os arquivos de créditos da pasta `database`:

- Os nomes do pacote valem para todos os arquivos PKLZ da pasta do arquivo de créditos e das pastas dentro dela.
- Cada arquivo listado também é encontrado pela soma de verificação em qualquer lugar da pasta `database`, então renomear um arquivo ou mover o arquivo de créditos para outro lugar não muda nada.
- O que um arquivo de créditos não diz, como quem sugeriu uma fonte, continua vindo da planilha quando ela diz com certeza.
- Quando um arquivo PKLZ é coberto por arquivos de créditos em vários níveis da pasta `database`, o mais próximo do arquivo vem primeiro.

Para criar o arquivo de créditos de um pacote, digitar `npm run credits:file -- <pasta> --fingerprinted-by <nome>`, e adicionar `--suggested-by <nome>` para quem sugeriu a fonte. Um dos dois basta, e os dois podem ser repetidos para várias pessoas.

O comando lista todos os arquivos PKLZ da pasta e das pastas dentro dela, com o tamanho e a soma de verificação de cada um, e salva o arquivo de créditos como `<nome da pasta>.wzsc` nessa pasta. O `--output` salva em outro lugar: em uma pasta, ou como arquivo, que ganha `.wzsc` no final quando o nome não termina assim. Um arquivo de créditos salvo fora da pasta do pacote grava os nomes em cada arquivo PKLZ que lista, então vale para esses arquivos e não para os outros em volta.

O [**WZSC File Creator**](https://github.com/LostwaveItalia/WZSCFileCreator) também cria arquivos de créditos, sem o WerZatSong: passo a passo, com nomes para arquivos específicos escolhidos por número ou por padrão ou digitados numa planilha, e com uma verificação do que cada arquivo PKLZ recebe.

### Atualizar os créditos

Os créditos vêm junto com o WerZatSong, em `resources/credits/pklz-credits.tsv`. Esse arquivo é atualizado com a planilha a cada hora, então atualizar o WerZatSong também traz os créditos mais recentes. Uma busca nunca baixa nada, e quando faltam créditos, o WerZatSong avisa no final.

Para ter agora mesmo o que a planilha diz, dar um clique duplo em **`update-credits.cmd`** no Windows, ou digitar **`sh update-credits.sh`** no macOS e no Linux (`npm run credits:update` funciona em qualquer lugar). Ele lê a planilha, procura pelo nome os arquivos PKLZ da pasta `database` e completa os créditos que faltavam nos arquivos de resultados que já estão em `logs`, em qualquer idioma em que tenham sido escritos. Os nomes que já estão lá nunca são mudados.

`-- --save <arquivo>` guarda uma cópia da planilha, e `-- --logs <pasta>` ou `-- --database <pasta>` usam outras pastas (com os arquivos de créditos desse banco de dados).

Para corrigir ou adicionar um crédito em um computador só, criar **`credits-overrides.tsv`** na pasta do WerZatSong, com uma linha por arquivo PKLZ: o nome dele, depois quem fez as impressões digitais, quem o reservou e quem o sugeriu, separados por tabulações (vários nomes separados por `, `).

Para adicionar créditos para todo mundo, preencher a planilha: as colunas claimed by, suggested by e PKLZ filename são tudo de que o WerZatSong precisa.

### Quando a planilha muda

| Mudança | O que acontece |
|---|---|
| Uma linha nova | É adicionada. |
| Uma linha editada | O que ela diz agora substitui o que dizia antes. Uma célula esvaziada mantém o nome que tinha. |
| Uma linha apagada | Continua conhecida. Todas as linhas que a planilha já teve ficam guardadas no arquivo de créditos, então uma linha tirada da planilha não leva nenhum crédito junto. |
| Linhas, abas ou colunas mudadas de lugar | Nada muda. Uma linha é reconhecida pelo assunto dela (o ID do canal do YouTube, senão a URL, o título, o intervalo de IDs ou a tag, e o tipo de aba em que está), não pela posição, e as colunas são encontradas pelos cabeçalhos. |
| A planilha esvaziada ou apagada | Nada se perde, pelo mesmo motivo. |
| A planilha de repente citando outra pessoa para muitas fontes de uma vez (mais de 5% das linhas, ou mais de 200 quando isso for mais), como faria uma planilha danificada ou vandalizada | Nada é mudado, e a atualização explica o porquê. Se as mudanças estiverem certas, digitá-la de novo com `--force` (`npm run credits:update -- --force`). |

<details>
<summary><b>Mantendo os créditos atualizados (para quem cuida do WerZatSong)</b></summary>

<br>

Estes comandos também funcionam com `--language`.

- **`.github/workflows/update-credits.yml`** → a cada hora, o GitHub lê a planilha, roda `npm run credits:build` e faz o commit de `resources/credits/pklz-credits.tsv` quando algo mudou. Se a planilha citar outra pessoa para muitas fontes de uma vez, o workflow falha. Quando essas mudanças estiverem certas, iniciar o workflow à mão pela aba **Actions** com *force* marcado.

- **`npm run credits:build`** → o mesmo, à mão. Procura de novo cada arquivo PKLZ do arquivo de créditos e nunca tira nada. `-- --sheet <arquivo ou link>` lê uma cópia baixada da planilha (`.xlsx`, a exportação em HTML ou arquivos `.csv`) ou outro link. `-- --fresh --list <arquivo> --list <arquivo>` reconstrói o arquivo a partir de listas de arquivos PKLZ (árvores de pastas do banco de dados ou um caminho por linha, da mais nova para a mais antiga), que precisam incluir o conteúdo dos arquivos compactados em que alguns arquivos vêm, como os lotes do ReverbNation. `--report <arquivo>` também escreve de onde veio cada crédito. Termina com o código de saída 3 quando não é possível baixar a planilha.

- **`npm run credits:report -- --database <pasta>`** → lista os créditos que cada arquivo PKLZ de uma pasta receberia, incluindo os arquivos de créditos que ela tem, e como cada um foi encontrado. `--tree <arquivo>` lê os nomes de uma lista em vez disso, e `--logs <pasta>` percorre os arquivos de resultados que já existem.

O link da planilha é `CREDITS_SHEET`, no começo de `utils/credits.js`. A planilha só é lida, então ela precisa continuar compartilhada com "Qualquer pessoa com o link" como leitor. As regras para os nomes ficam em `utils/creditsRules.js`:

- `PEOPLE`: o nome que os créditos mostram para cada apelido.
- `FAMILIES`: os pacotes cujos autores são conhecidos (adicionar um pacote ali quando alguém disser que é dele).
- `SHEET_MAKERS`: os nomes da planilha cujos arquivos PKLZ são todos feitos pelas mesmas pessoas, seja quem for que reservou as linhas deles.
- `NAMING_STYLES`: os estilos de nome de arquivo que só uma pessoa usa.
- `NAMED_MAKERS`: os jeitos de nomear arquivos PKLZ que dizem quem os fez.
- `PATH_MAKERS`: os caminhos de músicas guardados que dizem quem fez um arquivo PKLZ.
- `OWN_FOLDERS`: as pastas cujos arquivos PKLZ são todos feitos por uma pessoa só.
- `FOLDER_FAMILIES`: as pastas que guardam os arquivos PKLZ de uma pessoa, que só dão *talvez.*

</details>

---

## Todas as opções

As opções vão depois de `node werzatsong.js`.

- `--help` (ou `-h`) lista todas. Com nomes de opções depois, com ou sem os hífens, lista só essas: `--help webhook-name audfprint`.
- `--version` (ou `-v`) mostra a versão.
- `--help`, `--version`, `--update`, `--check` e `--folders` fazem o trabalho deles e param, seja o que for que o comando tenha além disso, então nenhuma busca começa. Quando um comando tem mais de uma delas, só a primeira conta.

| Opção | O que faz | Padrão |
|---|---|---|
| `--audfprint` | Busca com o modo Audfprint. Uma busca precisa de pelo menos um dos quatro modos. | `AUDFPRINT` no `.env`, senão não é usado |
| `--audiotag` | Busca com o modo Audiotag. | `AUDIOTAG` no `.env`, senão não é usado |
| `--musicbrainz` | Busca com o modo MusicBrainz. | `MUSICBRAINZ` no `.env`, senão não é usado |
| `--shazam` | Busca com o modo Shazam. | `SHAZAM` no `.env`, senão não é usado |
| `--trim <segundos>` | Usa só o começo de cada música, por exemplo `--trim 60`, cortado do arquivo sem codificá-lo de novo. Gravações longas são buscadas mais rápido. `--trim 0` usa a música inteira. | `TRIM` no `.env`, senão a música inteira |
| `--input <pasta>` | Busca as músicas de outra pasta, por exemplo `--input "D:/gravacoes"` ou `--input ~/Musicas/desconhecidas`. Um caminho relativo parte da pasta em que o comando é digitado. | `INPUT_FOLDER` no `.env`, senão `input` |
| `--move-searched [palavras] [pasta]` | Quando a busca termina, move os arquivos que receberam uma resposta dos modos escolhidos com `all`, `with-audfprint`, `with-audiotag`, `with-musicbrainz` ou `with-shazam`, para essa pasta ou para uma pasta nova dentro de `searched` na pasta de entrada (ver [Mover os arquivos buscados](#mover-os-arquivos-buscados)). | `MOVE_SEARCHED` no `.env`, senão nenhum arquivo é movido |
| `--language <idioma>`, `-l` | O idioma de tudo o que o WerZatSong mostra e escreve (ver [Idiomas](#idiomas)). | `LANGUAGE` no `.env`, senão inglês |
| `--no-prompt` | Nunca para para perguntar nada, em uma busca ou em uma atualização (ver [Rodar sem webhook ou sem uma chave de API](#rodar-sem-webhook-ou-sem-uma-chave-de-api)). | `NO_PROMPT` no `.env`, senão pergunta o que falta |
| `--check` | Verifica a configuração (ver [Primeiro uso](#4-primeiro-uso)). | |
| `--update [palavra]`, `-u` | Atualiza o WerZatSong. `from-fork`, `force` e `from-fork-force` mudam a origem e o que conta, e as duas palavras do fork aceitam outro fork depois delas (ver [Atualizar o WerZatSong](#atualizar-o-werzatsong)). | a versão mais nova |
| **Discord** | | |
| `--no-discord [all \| keep-match \| keep-nomatch]` | Não publica nada no Discord, ou, se indicado, só algumas mensagens (ver [Rodar sem webhook ou sem uma chave de API](#rodar-sem-webhook-ou-sem-uma-chave-de-api)). | `NO_DISCORD` no `.env`, senão todas as mensagens são publicadas |
| `--webhook-link <link>` | Publica as mensagens do Discord deste comando neste webhook, que não é salvo (ver [Webhook, nome e imagem](#webhook-nome-e-imagem)). | `WEBHOOK_URL` no `.env` |
| `--webhook-name <nome>` | O nome com que as mensagens do Discord deste comando são publicadas, de 1 a 80 caracteres. | `WEBHOOK_NAME` no `.env`, senão WerZatSong |
| `--webhook-avatar <link>` | A imagem ao lado das mensagens do Discord deste comando, como link para uma imagem nos servidores do Discord. | `WEBHOOK_AVATAR` no `.env`, senão a do WerZatSong |
| `--webhook-style <estilo>` | Como os resultados do Audfprint chegam ao Discord: `songs` ou `summary` (ver [O Audfprint no Discord](#o-audfprint-no-discord)). | `WEBHOOK_STYLE` no `.env`, senão `songs` até 30 arquivos e `summary` acima disso |
| **Audfprint** | | |
| `--folders` | Lista as pastas do banco de dados aceitas por `--folder`, cada uma com o número de arquivos PKLZ que a busca dela percorre. | |
| `--folder <pasta>` | Busca só em uma pasta dentro de `database`, por exemplo `--folder "indie-rock"`. O caminho dela é escrito a partir da pasta `database` (`--folder "generos/indie-rock"`, com `/` ou `\`), ou só o nome quando apenas uma pasta tem esse nome. Maiúsculas e minúsculas não importam. | `FOLDER` no `.env`, senão o banco de dados inteiro |
| `--threads <número>` | Quantos arquivos do banco de dados são buscados ao mesmo tempo, de 1 até o número de threads do processador do computador. Menos são usados quando falta memória (ver `MEMORY_KEPT_FREE_GB`). | `THREADS` no `.env`, senão as threads do processador menos as que os outros programas ocupam no início da busca, deixando para eles pelo menos 2 |
| `--shifts <1-8>` | O cuidado com que as impressões digitais das músicas são feitas. Mais alto encontra mais, mas é mais lento, e `--shifts 2` busca mais rápido. | `SHIFTS` no `.env`, senão 4 |
| `--shard-timeout <minutos>` | Quanto tempo um arquivo do banco de dados pode levar antes de ser parado e informado como falho. | `SHARD_TIMEOUT` no `.env`, senão 15, ou sem limite em uma busca de mais de 30 arquivos ou só de arquivos `.afpt` e `.afpk` |
| `--no-song-limit` | Deixa uma busca só com o Audfprint aceitar qualquer quantidade de músicas e de arquivos `.afpt` e `.afpk` (ver [Buscar músicas](#buscar-músicas)). | `NO_SONG_LIMIT` no `.env`, senão no máximo 30 arquivos |
| `--log <formato>` | O formato de cada correspondência do Audfprint: `verbose` ou `compact` (ver [Como ler uma entrada do Audfprint](#como-ler-uma-entrada-do-audfprint)). | `LOG_STYLE` no `.env`, senão `verbose` |
| `--summary-order <ordem>` | A ordem das correspondências do Audfprint no `!summary`: `song` ou `strongest` (ver [Os arquivos da busca inteira](#os-arquivos-da-busca-inteira)). | `SUMMARY_ORDER` no `.env`, senão `song` |
| `--ladder <escadas>` | As escadas que dão os rótulos do Audfprint: `all`, ou uma ou mais entre `share`, `chance`, `separation` e `legacy` (ver [Os rótulos do Audfprint](#os-rótulos-do-audfprint)). | `LADDER` no `.env`, senão `all` |
| `--resume` | Retoma uma busca interrompida (ver abaixo). | |
| `--analyze-only` | Escreve de novo os relatórios da última busca do Audfprint, sem buscar (ver abaixo). | |
| `--merge <pasta>` | Manutenção do banco de dados (ver abaixo). | |
| **MusicBrainz** | | |
| `--musicbrainz-key <chaves>` | Acrescenta estas chaves do AcoustID, uma ou várias separadas por vírgulas, antes das do `ACOUSTID_KEY`, neste comando (ver [Chaves de API para um só comando](#chaves-de-api-para-um-só-comando)). | |
| `--duration <min:max>` | As durações de música, em segundos, que o MusicBrainz procura (de 30 a 600). Para uma música curta, tentar `"30:200"`, para uma longa `"300:600"`. | `DURATION` no `.env`, senão `"140:360"` |
| `--extension <segundos>` | Ajuda quando o começo da música precisa se alinhar melhor, por exemplo quando a gravação começa atrasada: tentar `--extension 15` se o começo parecer uns 15 segundos fora (no máximo 25). | `EXTENSION` no `.env`, senão 10 |
| **Audiotag** | | |
| `--audiotag-key <chaves>` | Acrescenta estas chaves do Audiotag, uma ou várias separadas por vírgulas, antes das do `AUDIOTAG_KEY`, neste comando (ver [Chaves de API para um só comando](#chaves-de-api-para-um-só-comando)). | |
| `--audiotag-seconds <15-180>` | Quantos segundos de cada música, desde o começo, vão para o Audiotag (ver [O modo Audiotag](#o-modo-audiotag)). | `AUDIOTAG_SECONDS` no `.env`, senão 180 |
| `--audiotag-min-seconds <5-60>` | Uma música mais curta que esse número de segundos é repetida até durar isso. | `AUDIOTAG_MIN_SECONDS` no `.env`, senão 15 |
| `--audiotag-cooldown-min <0-300>` | A espera mais curta, em segundos, antes de cada música depois da primeira. | `AUDIOTAG_COOLDOWN_MIN` no `.env`, senão 10 |
| `--audiotag-cooldown-max <0-300>` | A espera mais longa, em segundos, antes de cada música depois da primeira. Cada espera é um número aleatório de segundos entre as duas. | `AUDIOTAG_COOLDOWN_MAX` no `.env`, senão 30 |
| `--audiotag-pause-after <0-1000>` | Uma pausa cada vez que esse número de músicas foi buscado com a mesma chave, 0 para nenhuma pausa. | `AUDIOTAG_PAUSE_AFTER` no `.env`, senão 100 |
| `--audiotag-pause-seconds <60-3600>` | Quantos segundos essa pausa dura. | `AUDIOTAG_PAUSE_SECONDS` no `.env`, senão 300 |
| **Shazam** | | |
| `--shazam-max-windows <1-100>` | Quantas partes de 12 segundos de cada música vão no máximo para o Shazam (ver [O modo Shazam](#o-modo-shazam)). | `SHAZAM_MAX_WINDOWS` no `.env`, senão quantas forem necessárias para cobrir a música, no máximo 30 |
| `--shazam-give-up-after <1-100>` | Depois de quantas partes sem nenhuma correspondência a música é tomada como uma que o Shazam não conhece. | `SHAZAM_GIVE_UP_AFTER` no `.env`, senão metade das partes que cobrem a música, arredondada para cima, no mínimo 5 e no máximo 15 |

### Escrever as opções

- As opções começam com `--`, exceto `-h`, `-v`, `-u` e `-l`. Nos nomes delas, maiúsculas e minúsculas não importam, nem os hifens ou sublinhados entre as palavras: `--AUDFPRINT`, `--Move-Searched`, `--moveSearched`, `--move_searched` e `-L` funcionam todos. O mesmo vale para as opções dos comandos de créditos, do `update-werzatsong.cmd` e do `update-werzatsong.sh`.
- Nas palavras de `--no-discord`, `--language`, `--move-searched`, `--log`, `--summary-order`, `--webhook-style`, `--ladder` e `--update` as maiúsculas também não importam, como `KEEP-MATCH`, `With-Shazam` ou `From-Fork`, e o mesmo vale para `true` e `false`. Pastas, nomes, links e chaves são usados como estão escritos.
- `false` depois de uma opção desliga a configuração dela no `.env` para um só comando: `--shazam false` deixa o Shazam de fora quando o `.env` tem `SHAZAM=true`, e o mesmo vale para os outros modos, `--no-prompt`, `--no-song-limit`, `--no-discord` e `--move-searched`. Entre as opções com valor, `--trim 0` busca a música inteira, e `--folder` sem nada depois o banco de dados inteiro.
- Um valor com espaços, como um nome, uma pasta ou uma lista de chaves de API ou de escadas, pode ser escrito com ou sem aspas: depois de `--webhook-name`, `--input`, `--folder`, `--move-searched`, `--merge`, `--language`, `--audiotag-key`, `--musicbrainz-key` e `--ladder`, as palavras até a próxima opção formam o valor, com um espaço entre elas.
- As aspas ainda são necessárias para os caracteres que o terminal lê por conta própria, como `&` ou `|`. No Windows, um caminho entre aspas é escrito sem a barra invertida no final: `"D:\minhas músicas"`, e não `"D:\minhas músicas\"`.

### Retomar uma busca interrompida: `--resume`

Se uma busca com o Audfprint parar no meio (a janela foi fechada, o computador reiniciou, ela travou), digitar:

```
node werzatsong.js --audfprint --resume
```

Só os arquivos do banco de dados que ela não tinha terminado são buscados, e depois tudo é informado como de costume. Só funciona se nenhuma outra busca tiver sido iniciada no meio-tempo, porque uma busca nova substitui o que o `--resume` precisa. Ele também lista as músicas a que os outros modos ainda não tinham chegado, para uma busca nova.

Quando a busca interrompida movia arquivos, com `--move-searched` ou `MOVE_SEARCHED`, os arquivos dela são movidos no fim como ela dizia, para a pasta dela: as respostas que os outros modos deram antes da parada contam, e os arquivos que ainda esperam uma ficam. Um `--move-searched` digitado com o `--resume` toma o lugar dele, com as próprias palavras e a própria pasta, enquanto o `MOVE_SEARCHED` não conta para o `--resume`.

### Escrever de novo os relatórios: `--analyze-only`

O `--analyze-only` escreve de novo os relatórios da última busca do Audfprint a partir do que ela encontrou, sem buscar nada:

```
node werzatsong.js --analyze-only --log compact
```

Os relatórios vão para uma pasta nova dentro de `logs`, no formato do `--log`, na ordem do `--summary-order` e com as escadas do `--ladder` (ou das configurações deles), e para o Discord como de costume, no estilo do `--webhook-style`. Isso ajuda quando o WerZatSong foi fechado enquanto escrevia os relatórios, para tê-los em outro formato, outra ordem ou com outras escadas, ou depois de apagar os arquivos das músicas. Uma busca que parou no meio é relatada até onde chegou, e o `--resume` ainda pode concluí-la depois. Como o `--resume`, só funciona se nenhuma outra busca tiver sido iniciada no meio-tempo, e não roda nenhum outro modo.

### Juntar os arquivos do banco de dados: `--merge`

`--merge <pasta>` junta os arquivos PKLZ de uma pasta dentro de `database` em poucos shards grandes, e depois para. A pasta é indicada como no `--folder`, ou `""` para a pasta `database` inteira, e os shards vão para uma pasta nova `<pasta>__merged` ao lado dela.

`--shard-files <número>` (padrão 64) define quantos arquivos PKLZ vão em cada shard, e `--max-dropped <porcentagem>` (padrão 3) descarta um shard que perderia mais do que essa parte dos hashes dele. Cada shard ganha ao lado um pequeno arquivo `.sources.json` que lembra de qual arquivo PKLZ veio cada música, para que as correspondências do shard mantenham os [créditos.](#créditos-dos-pklz)

### Acelerar o Audfprint

- **isal:** instalado junto com os outros pacotes do Python (`pip install -r requirements.txt`), ele deixa o carregamento dos arquivos do banco de dados cerca de três vezes mais rápido.
- **`--no-song-limit`:** o Audfprint lê cada arquivo do banco de dados uma vez por busca, então só com o Audfprint uma busca de todas as músicas leva menos tempo do que várias buscas de 30.
- **Junto com os modos online:** quando o `--audfprint` está no comando com `--musicbrainz`, `--audiotag` ou `--shazam`, esses buscam enquanto o Audfprint lê o banco de dados, então a busca toda leva mais ou menos o tempo da mais lenta das duas. Para cada música, os modos online vêm um depois do outro: primeiro o MusicBrainz, depois o Audiotag, depois o Shazam.
- **`--webhook-style summary`:** uma só mensagem no Discord toma o lugar de uma mensagem por música, e o WerZatSong espera 2 segundos antes de cada mensagem. É o padrão em uma busca de mais de 30 arquivos.
- **`--folder`** e **`--shifts 2`** deixam o Audfprint mais rápido (ver [Todas as opções](#todas-as-opções)), e o [arquivo de configurações](#o-arquivo-de-configurações-env) tem as outras configurações que mudam a velocidade dele.

---

## O arquivo de configurações (.env)

O WerZatSong guarda as configurações no arquivo `.env` da pasta dele. Ele abre com qualquer editor de texto (o Bloco de Notas no Windows, o TextEdit no macOS, o gedit, o Kate ou o nano no Linux). A primeira busca cria o `.env` como cópia do `.env.example`, que lista cada configuração abaixo com uma nota sobre o que ela aceita. No macOS e no Linux o `.env` fica oculto, como todo arquivo cujo nome começa com um ponto: **Cmd+Shift+.** o mostra no Finder, e **Ctrl+H** na maioria dos gerenciadores de arquivos do Linux.

Cada linha é `NOME=valor`, e uma linha que começa com `#` é uma nota, que o WerZatSong ignora. Um valor vazio quer dizer o padrão, assim como uma configuração sem linha no `.env`, cuja linha pode ser copiada do `.env.example`. Um valor pode ser escrito com ou sem aspas, inclusive um caminho com espaços, barras invertidas ou `#`, e um `#` depois de um espaço começa uma nota no fim da linha.

A maioria das configurações é uma opção definida para toda busca, como `SHIFTS=2` para `--shifts 2`, e a opção digitada em um comando toma o lugar delas nesse comando. As opções que fazem uma só tarefa e param, como `--resume` ou `--check`, não têm configuração. Uma pasta que não pode ser usada, ou uma palavra de `NO_DISCORD` que o WerZatSong não tem, para o WerZatSong antes da busca.

| Configuração | O que é |
|---|---|
| `WEBHOOK_URL` | O webhook do Discord em que os resultados são publicados. |
| `WEBHOOK_NAME`, `WEBHOOK_AVATAR` | *Opcionais:* o nome com que as mensagens são publicadas e o link da imagem delas, os do WerZatSong quando vazios (ver [Webhook, nome e imagem](#webhook-nome-e-imagem)). |
| `NO_DISCORD` | *Opcional:* `true` não publica nada no Discord, como o `--no-discord`, e `keep-match` ou `keep-nomatch` publicam só parte das mensagens (ver [Rodar sem webhook ou sem uma chave de API](#rodar-sem-webhook-ou-sem-uma-chave-de-api)). Vazio, todas as mensagens são publicadas. |
| `AUDIOTAG_KEY` | A chave do Audiotag, ou várias separadas por vírgulas, usadas uma por vez (ver [Várias chaves de API](#várias-chaves-de-api)). `--audiotag-key` acrescenta chaves para um só comando. |
| `ACOUSTID_KEY` | A chave do AcoustID, ou várias separadas por vírgulas, usadas uma por vez (ver [Várias chaves de API](#várias-chaves-de-api)). `--musicbrainz-key` acrescenta chaves para um só comando. |
| `LANGUAGE` | *Opcional:* o idioma de cada comando sem `--language`, por exemplo `LANGUAGE=Português` ou `LANGUAGE=pt` (ver [Idiomas](#idiomas)). |
| `AUDFPRINT`, `AUDIOTAG`, `MUSICBRAINZ`, `SHAZAM` | *Opcionais:* `true` usa o modo em toda busca, como a opção dele (ver [Buscar músicas](#buscar-músicas)). |
| `NO_PROMPT` | *Opcional:* `true` nunca para para perguntar nada, em uma busca ou em uma atualização, como o `--no-prompt`. |
| `TRIM` | *Opcional:* quantos segundos de cada música são buscados, a partir do começo, como com `--trim`. A música inteira quando vazio ou `0`. |
| `MOVE_SEARCHED` | *Opcional:* move os arquivos de toda busca, como o `--move-searched`: `true`, ou as palavras e a pasta dele (ver [Mover os arquivos buscados](#mover-os-arquivos-buscados)). Vazio, nada é movido. |
| `INPUT_FOLDER` | *Opcional:* a pasta das músicas a buscar em vez de `input`, para toda busca sem `--input`. Um caminho relativo parte da pasta do WerZatSong, e `~` é a pasta pessoal. Uma pasta indicada aqui nunca é criada: se ela faltar, não for uma pasta ou estiver em uma das pastas que o WerZatSong esvazia (`temp`, `processed` e `precomputed`), a busca para e avisa. |
| `DATABASE_FOLDER` | *Opcional:* a pasta dos arquivos PKLZ em vez de `database`, por exemplo em outro disco (ver [Adicionar o banco de dados de impressões digitais](#5-adicionar-o-banco-de-dados-de-impressões-digitais)), escrita como `INPUT_FOLDER`. Se ela faltar, o modo Audfprint para e avisa. |
| `NODE_COMMAND`, `PYTHON_COMMAND`, `FFMPEG_COMMAND` | Como o Node.js, o Python e o FFmpeg são iniciados (normalmente `node`, `python` e `ffmpeg`). Para um programa que não está no PATH, escrever o caminho completo dele, por exemplo `C:\ffmpeg\bin\ffmpeg.exe` ou `/opt/homebrew/bin/ffmpeg`. |
| `AUDIOTAG_SECONDS`, `AUDIOTAG_MIN_SECONDS`, `AUDIOTAG_COOLDOWN_MIN`, `AUDIOTAG_COOLDOWN_MAX`, `AUDIOTAG_PAUSE_AFTER`, `AUDIOTAG_PAUSE_SECONDS` | *Opcionais:* quanto de cada música vai para o Audiotag, e quanto tempo o WerZatSong espera entre uma música e outra (ver [O modo Audiotag](#o-modo-audiotag)). |
| `DURATION`, `EXTENSION` | *Opcionais:* `--duration` e `--extension` para toda busca, escritos do mesmo jeito (ver [Todas as opções](#todas-as-opções)). |
| `SHAZAM_MAX_WINDOWS`, `SHAZAM_GIVE_UP_AFTER` | *Opcionais:* quantas partes de cada música vão no máximo para o Shazam, e depois de quantas partes sem nenhuma correspondência a música é tomada como uma que o Shazam não conhece (ver [O modo Shazam](#o-modo-shazam)). |
| `FOLDER`, `SHIFTS`, `SHARD_TIMEOUT` | *Opcionais:* `--folder`, `--shifts` e `--shard-timeout` para toda busca, escritos do mesmo jeito (ver [Todas as opções](#todas-as-opções)). |
| `THREADS` | *Opcional:* quantos arquivos do banco de dados são buscados ao mesmo tempo, para toda busca sem `--threads`: de 1 até o número de threads do processador do computador. Quando vazio, as threads do processador menos as que os outros programas ocupam no início da busca, deixando para eles pelo menos 2, e uma linha no início da busca mostra os números. Menos são usados quando falta memória (ver `MEMORY_KEPT_FREE_GB`). |
| `MEMORY_KEPT_FREE_GB` | *Opcional:* quanta memória, em GB, fica livre para os outros programas além da que eles já usam (de 0 a 64, 4 quando vazio). O WerZatSong conta para cada arquivo do banco de dados buscado ao mesmo tempo 0,5 GB, mais o tamanho do maior arquivo do banco de dados da busca, mais o mesmo para o próximo arquivo lido antecipadamente (no máximo 96 MB), mais 64 MB para os fingerprints das músicas. Então, quando falta memória, menos arquivos são buscados de uma vez, nunca menos de um, e um aviso informa isso. |
| `NO_SONG_LIMIT` | *Opcional:* `true` deixa toda busca só com o Audfprint aceitar qualquer quantidade de músicas e de arquivos `.afpt` e `.afpk`, como o `--no-song-limit` faz para um só comando. Vazio ou `false`, mantém o limite de 30 arquivos. |
| `LOG_STYLE` | *Opcional:* o formato de cada correspondência do Audfprint, `verbose` ou `compact`, e `verbose` quando vazio (ver [Como ler uma entrada do Audfprint](#como-ler-uma-entrada-do-audfprint)). |
| `SUMMARY_ORDER` | *Opcional:* a ordem das correspondências do Audfprint no `!summary`, `song` ou `strongest`, e `song` quando vazio (ver [Os arquivos da busca inteira](#os-arquivos-da-busca-inteira)). |
| `LADDER` | *Opcional:* as escadas que dão os rótulos do Audfprint, escritas como com o `--ladder`, e `all` quando vazio (ver [Os rótulos do Audfprint](#os-rótulos-do-audfprint)). |
| `WEBHOOK_STYLE` | *Opcional:* como os resultados do Audfprint chegam ao Discord, `songs` ou `summary`. Quando vazio, `songs` até 30 arquivos e `summary` acima disso (ver [O Audfprint no Discord](#o-audfprint-no-discord)). |
| `SEQUENTIAL_MODES=on` | *Opcional:* roda primeiro os modos online e depois o Audfprint, em vez de tudo ao mesmo tempo. |
| `FAST_INFLATE=off` | *Opcional:* não usa o isal mesmo quando ele está instalado. |
| `VERIFY_CHECKSUMS=always` | *Opcional:* confere em toda busca se cada arquivo do banco de dados não está danificado. Sem essa configuração (e sem o isal), cada arquivo é conferido na primeira vez em que é lido e depois mais ou menos uma vez por mês, enquanto não mudar. Com o isal, cada arquivo é conferido toda vez de qualquer jeito. |
| `DISK_PRIORITY=normal` | *Opcional, só no Windows:* lê o banco de dados com prioridade normal mesmo quando o WerZatSong herda uma prioridade de disco baixa do programa que o iniciou, o que deixa uma busca bem mais lenta. |

> [!CAUTION]
> O arquivo `.env` guarda as chaves e o webhook. Ele nunca deve ser compartilhado: qualquer pessoa com o endereço do webhook pode publicar naquele canal.

---

## Atualizar o WerZatSong

`node werzatsong.js --update` (ou `-u`) procura uma versão mais nova, diz qual encontrou e pergunta antes de mudar qualquer coisa. Clicar duas vezes em `update-werzatsong.cmd` (Windows) ou digitar `sh update-werzatsong.sh` (macOS e Linux) faz o mesmo. O WerZatSong nunca procura atualizações sozinho, e com `--no-prompt`, ou `NO_PROMPT=true` no `.env`, a atualização segue sem perguntar.

Como os arquivos novos chegam depende de como a pasta foi baixada:

- **Uma pasta baixada como ZIP** recebe os arquivos da versão mais nova do GitHub. Só os arquivos novos ou diferentes são escritos, e o resto da pasta fica como está. A atualização nunca escreve em `.env`, `database`, `logs`, `cache`, `input` ou `credits-overrides.tsv`, e um `DATABASE_FOLDER` definido em `utils/consts.js` é mantido. Se a atualização parar no meio, iniciá-la de novo a termina.
- **Uma pasta clonada com o Git** é atualizada com o Git (`git fetch`, depois `git merge --ff-only`), a partir do branch que ela segue. Se a atualização muda um arquivo editado na pasta, o Git para antes de mudar qualquer coisa e diz qual é o arquivo.

Só conta uma versão mais nova do que a da pasta. Quando a atualização muda o `package.json`, `package-lock.json` ou o `requirements.txt`, o `npm install` ou o `pip install -r requirements.txt` começa sozinho. Cada atualização também traz os [créditos](#atualizar-os-créditos) mais recentes.

![O --update sem encontrar uma versão mais nova](../images/update.jpg)

**Escolher para o que atualizar**

Uma palavra depois de `--update`, `update-werzatsong.cmd` ou `update-werzatsong.sh` muda de onde vêm os arquivos novos, ou quais contam:

| Palavra | Atualiza para |
|---|---|
| nenhuma | A versão mais nova do WerZatSong, da página dele no GitHub, ou do branch que uma pasta do Git segue |
| `from-fork` | A versão mais nova de um fork do WerZatSong: [LostwaveItalia/WerZatSong](https://github.com/LostwaveItalia/WerZatSong), ou outro escrito depois da palavra |
| `force` | Os arquivos mais recentes do WerZatSong, seja qual for o número de versão deles |
| `from-fork-force` | Os arquivos mais recentes desse fork, seja qual for o número de versão deles |

```
node werzatsong.js --update from-fork
update-werzatsong.cmd force
```

- Depois de `from-fork` ou `from-fork-force` pode vir outro fork, escrito como `conta/nome` ou como o link dele no GitHub, como em `--update from-fork conta/WerZatSong`. Sem um fork indicado, vale o definido como `UPDATE_FORK_REPOSITORY` em `utils/consts.js`. Os arquivos de um fork vêm do branch `main` dele.
- Mudanças podem chegar ao GitHub antes de um número de versão novo. Sem `force` ou `from-fork-force`, elas esperam a próxima versão. Quando o que está online tem o mesmo número de versão da pasta, mas é diferente dela, a atualização avisa e indica a palavra que o traz.
- Em uma pasta baixada como ZIP, as duas palavras `force` escrevem cada arquivo que for diferente. Quando a origem tem uma versão mais antiga que a da pasta, elas voltam para ela, mas nunca para uma versão anterior à v3.1.1.
- Em uma pasta clonada com o Git, as duas palavras `force` trazem cada commit novo. O Git só anda para a frente, então uma pasta com commits que a origem não tem fica como está, e a atualização avisa.

Para atualizar à mão em vez disso:

1. Baixar a versão nova como ZIP.
2. Na pasta do WerZatSong, **manter** `.env`, `database`, `logs`, `cache` e `credits-overrides.tsv` (se existir), e **substituir todo o resto** pelos arquivos novos. Substituir só alguns arquivos mistura código antigo e novo, o que leva a erros que parecem bugs.
3. Digitar de novo `npm install` e `pip install -r requirements.txt`.

Com o Git, os passos 1 e 2 se resumem a `git pull` na pasta do WerZatSong.

---

## Quando algo dá errado

<details>
<summary><b>"... não é reconhecido como um comando interno ou externo" ou "command not found"</b></summary>

<br>

O sistema não encontra esse programa. Ver o [passo 1 da instalação,](#1-instalar-os-programas-de-que-o-werzatsong-precisa) e depois abrir uma janela nova do terminal.

</details>

<details>
<summary><b>"Muitos arquivos de áudio!" ou "Arquivos em excesso!", com um limite de 30 arquivos por busca</b></summary>

<br>

Buscar o resto em um segundo lote: o `--move-searched` tira do caminho os que já foram buscados. Uma busca só de arquivos `.afpt` e `.afpk` não tem limite, e uma busca só com o Audfprint aceita qualquer quantidade de arquivos com o `--no-song-limit` (ver [Buscar músicas](#buscar-músicas)).

</details>

<details>
<summary><b>"Falha ao ler o áudio de ..."</b></summary>

<br>

O FFmpeg não conseguiu ler esse arquivo: ele pode estar danificado, não ter áudio, ou estar em um formato para o qual esse FFmpeg não foi compilado. Os outros arquivos continuam sendo buscados. Converter o arquivo à mão com outro programa e depois colocar o arquivo convertido na pasta de entrada também funciona.

</details>

<details>
<summary><b>"... já está usando esta instalação do WerZatSong"</b></summary>

<br>

Outra busca ainda está em andamento a partir da mesma pasta, talvez em outra janela. Esperar que ela termine.

</details>

<details>
<summary><b>A URL do webhook ou uma chave de API "não é válida"</b></summary>

<br>

Copiar de novo do Discord ou do site, sem espaços. Uma URL de webhook sempre começa com `https://discord.com/api/webhooks/` seguido do código dela. As chaves já salvas podem ser corrigidas no [arquivo de configurações.](#o-arquivo-de-configurações-env)

</details>

<details>
<summary><b>Nada chega no Discord</b></summary>

<br>

Conferir o `WEBHOOK_URL` no [arquivo de configurações](#o-arquivo-de-configurações-env), ou o link depois de `--webhook-link`, e se nem o comando tem `--no-discord` nem o `.env` um `NO_DISCORD`. Se o webhook foi apagado no Discord, criar um novo. Com `--webhook-style summary`, e em uma busca de mais de 30 arquivos, o Audfprint só publica no fim da busca.

</details>

<details>
<summary><b>Um arquivo "é muito curto ou silencioso para ser pré-calculado" e é ignorado</b></summary>

<br>

A gravação é curta demais ou quase silenciosa para uma impressão digital. Os outros arquivos continuam sendo buscados.

</details>

<details>
<summary><b>"Nada para retomar"</b></summary>

<br>

Não há nenhuma busca interrompida para retomar (ver [`--resume`](#retomar-uma-busca-interrompida---resume)). Iniciar uma busca normal.

</details>

<details>
<summary><b>"Nada para analisar"</b></summary>

<br>

`temp` não contém nenhuma busca do Audfprint cujos relatórios possam ser escritos de novo (ver [`--analyze-only`](#escrever-de-novo-os-relatórios---analyze-only)), ou a última foi iniciada por uma versão anterior do WerZatSong. Iniciar uma busca normal.

</details>

<details>
<summary><b>"Um caminho entre aspas termina com uma barra invertida"</b></summary>

<br>

No Windows, com `"D:\minhas músicas\"`, o Prompt de Comando e o Windows PowerShell 5.1 juntam o caminho às opções que vêm depois. O WerZatSong corrige isso quando consegue e, senão, para antes de buscar qualquer coisa. Escrever o caminho sem a barra invertida no final, `"D:\minhas músicas"`, ou com `/` (`"D:/minhas músicas/"`).

</details>

<details>
<summary><b>No PowerShell, um comando <code>npm run</code> não recebe as opções dele</b></summary>

<br>

O PowerShell tira o `--` que passa as opções para o comando, e os comandos de créditos avisam. Escrevê-lo duas vezes (`npm run credits:file -- -- <pasta> --fingerprinted-by <nome>`), ou digitar o comando no Prompt de Comando.

</details>

<details>
<summary><b>Um crédito parece errado ou está faltando</b></summary>

<br>

Conferir a linha do arquivo PKLZ na [planilha Lostwave Fingerprints](https://docs.google.com/spreadsheets/d/1JtbAJhd78Ji18LMKVmKrRbGEq_Q1zB7SrnIbCXrihxc/edit?usp=sharing) e corrigi-la lá, ou adicionar uma linha ao `credits-overrides.tsv` só para este computador (ver [Atualizar os créditos](#atualizar-os-créditos)).

</details>

<details>
<summary><b>No macOS, o modo Shazam sempre falha com "CERTIFICATE_VERIFY_FAILED"</b></summary>

<br>

O Python do python.org não consegue verificar conexões seguras até o **Install Certificates.command** ter sido aberto uma vez: clicar duas vezes nele na pasta do Python em **Aplicativos** (por exemplo **Python 3.14**) e buscar de novo. O Python do Homebrew não precisa disso.

</details>

<details>
<summary><b>No macOS, o modo MusicBrainz sempre falha, ou "fpcalc_macos" não pode ser aberto</b></summary>

<br>

O modo MusicBrainz cria as impressões digitais com o `libs/fpcalc/fpcalc_macos`, e o macOS bloqueia na primeira vez que é aberto um programa de um desenvolvedor não identificado que veio num arquivo ZIP baixado. Permitir em **Ajustes do Sistema** → **Privacidade e Segurança** e buscar de novo. Uma cópia feita com `git clone` não é bloqueada.

</details>

**Qualquer outra coisa:** [relatar](https://github.com/Nel80s/WerZatSong/issues/new/choose) com o formulário de bug, junto com tudo o que o terminal mostrou e o que o `node werzatsong.js --check` diz. O terminal pode cortar o começo de uma saída longa: adicionar `> output.txt 2>&1` ao fim do comando guarda tudo em `output.txt`, pronto para anexar.

---

## Créditos de desenvolvimento

Desenvolvido por **Nel** com contribuições de **Numerophobe,** **AzureBlast** e **Mystic65.**

Reformulado por **some random account,** **EierkuchenHD** e **Mystic65.**

Tradução para o português brasileiro: **(W.I.P.)**

---

## Licença

O WerZatSong é distribuído sob a [licença MIT.](../LICENSE) Os programas incluídos em `libs` mantêm as próprias licenças: o [audfprint](https://github.com/dpwe/audfprint) (`libs/audfprint`), de Dan Ellis, sob a licença MIT, e o fpcalc (`libs/fpcalc`), do projeto [Chromaprint](https://github.com/acoustid/chromaprint), sob a licença LGPL 2.1.
