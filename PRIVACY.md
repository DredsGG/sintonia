# Sintonia · Privacy Policy

[English](#english) · [Português (Brasil)](#português-brasil) · [Español](#español)

---

## English

Effective date: 2026-12-16 · Applies to Sintonia 1.2.4 and later.

**Short version:** Sintonia has no account, no server of its own and no analytics. What you watch and the settings you choose stay in your browser. The developer receives none of your data.

### What Sintonia stores, and where

- **Your settings** (which features are on and their values) go to `chrome.storage.sync`. If you have turned on browser sync, your browser syncs them across your devices through your browser account (for example, your Google account in Chrome). Sintonia does not send them anywhere itself.
- **Local data** goes to `chrome.storage.local` and stays on this device:
  - per-channel profiles (channel ID or handle and name);
  - the videos you marked in Em Dia (video IDs, kept for 30 days);
  - the play queue and the playlists you set to play in reverse (playlist IDs);
  - the SponsorBlock cache (up to 200 videos);
  - the IDs and handles of the channels you are subscribed to (for the "Subscribed" badge);
  - auto-like: the channels you chose and the IDs of the videos it liked (kept for 30 days);
  - the update check result (latest version number and release notes);
  - a log of the last 30 events (event type and time only, without URLs or video titles);
  - small interface states (button and mini player position, last theme, tutorial and notice status).
- **On youtube.com**, inside the page's own storage: one `localStorage` key (`sintonia.codec`, only while the codec options are on, removed when you turn them off) and a few `sessionStorage` keys for the current tab (tab ID for the queue, current speed, a flag to open Em Dia), which the browser clears when the tab closes.

Removing the extension deletes the `chrome.storage.local` data. Synced settings are handled by your browser's sync. The `sintonia.codec` key stays in YouTube's storage until you clear youtube.com site data.

### What Sintonia reads on YouTube

Sintonia runs only on `www.youtube.com`. It reads the page you are on (video, channel, player state) to apply the features you turn on. To read your subscription list (only for the "Subscribed" badge), it reads your YouTube session cookie on the YouTube page only to sign that request to YouTube, as the site itself does. The cookie is not stored and is not sent anywhere else.

### Network requests

Every web request reveals your IP address and browser user agent to the server, as with any website. Besides that, this is all Sintonia sends:

| Address | When | What is sent |
|---|---|---|
| `www.youtube.com` (the page you have open) | Em Dia, the "Subscribed" badge and other features you turn on | Requests to YouTube itself, from the YouTube page, with your YouTube session. No third party is involved. Actions you turn on, such as auto-like, are performed on YouTube with your account. |
| `i.ytimg.com`, `yt*.ggpht.com`, `yt*.googleusercontent.com` | Em Dia list | Video thumbnails and channel avatars, as YouTube loads them. |
| `sponsor.ajay.app` (SponsorBlock) | Only if you turn on "Skip segments" (off by default) | The first 4 hex characters of the SHA-256 hash of the video ID. The full video ID is never sent; the matching is done in your browser. No cookies. |
| `api.github.com` | When the browser starts, when Sintonia is installed or updated, every 30 minutes, when a YouTube tab becomes visible or gets focus (at most once every 10 minutes) and when you click "Check for updates" | A request for the latest release of `DredsGG/sintonia`, to show the update notice. No cookies and no data about you. |
| `github.com` and GitHub's download servers | Only when you click Update and the browser has no store update to apply | Download of the new version's zip file to your Downloads folder. |

### Bug reports

"Report a bug" opens a new GitHub issue in your browser with a diagnostic text already filled in, and copies the same text to your clipboard. The text has: Sintonia version, browser, install type, interface and browser language, page type and player state, which features are on or off, the number of channel profiles, the update check result, the folder version state (folder installs only) and the last 30 events (type and time). It has no URLs, video titles or account data. Nothing is sent until you press Submit on GitHub. GitHub issues are public: review the text before submitting.

### What Sintonia does not do

- No sale, transfer or sharing of data with anyone.
- No ads, no tracking, no analytics, no telemetry, no remote code.
- No use of data for anything other than the features you turn on.
- Nothing is sent to the developer.

Sintonia's use of information follows the [Chrome Web Store Developer Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies), including the User Data and Limited Use requirements.

### Permissions

- `storage`: keep your settings and the local data listed above.
- `alarms`: the update check every 30 minutes and, when installed from a folder, the check for a new version in that folder.
- `downloads`: save the frame screenshot you take, and the update zip, to your Downloads folder.
- `scripting`: start Sintonia on YouTube tabs that were already open when it was installed or updated, and when you click its icon.
- Host access to `www.youtube.com`, `sponsor.ajay.app` and `api.github.com`: the uses described above.

### Changes and contact

Changes to this policy are published in this file, with a new effective date; the history is in the repository's commits. Questions: [open an issue](https://github.com/DredsGG/sintonia/issues).

---

## Português (Brasil)

Data de vigência: 2026-12-16 · Vale para a Sintonia 1.2.4 em diante.

**Resumo:** a Sintonia não tem conta, não tem servidor próprio e não tem analytics. O que você assiste e os ajustes que escolhe ficam no seu navegador. O desenvolvedor não recebe nenhum dado seu.

### O que a Sintonia guarda, e onde

- **Seus ajustes** (quais recursos estão ligados e os valores) vão para o `chrome.storage.sync`. Se a sincronização do navegador estiver ligada, o navegador os sincroniza entre os seus aparelhos pela conta do navegador (por exemplo, a sua conta Google no Chrome). A Sintonia não os envia a lugar nenhum.
- **Dados locais** vão para o `chrome.storage.local` e ficam neste aparelho:
  - perfis por canal (ID ou @ e nome do canal);
  - os vídeos que você marcou no Em Dia (IDs dos vídeos, guardados por 30 dias);
  - a fila de reprodução e as playlists que você pôs para tocar ao contrário (IDs das playlists);
  - o cache do SponsorBlock (até 200 vídeos);
  - os IDs e @ dos canais em que você está inscrito (para o selo "Inscrito");
  - like automático: os canais que você escolheu e os IDs dos vídeos que ele curtiu (guardados por 30 dias);
  - o resultado da procura de atualização (número da última versão e notas da versão);
  - um registro dos 30 últimos eventos (só tipo e hora, sem URL nem título de vídeo);
  - pequenos estados da interface (posição do botão e do mini player, último tema, estado do tutorial e dos avisos).
- **No youtube.com**, no armazenamento da própria página: uma chave de `localStorage` (`sintonia.codec`, só enquanto as opções de codec estão ligadas, apagada quando você as desliga) e algumas chaves de `sessionStorage` da aba atual (ID da aba para a fila, velocidade atual, aviso para abrir o Em Dia), que o navegador apaga quando a aba fecha.

Remover a extensão apaga os dados do `chrome.storage.local`. Os ajustes sincronizados ficam com a sincronização do navegador. A chave `sintonia.codec` fica no armazenamento do YouTube até você limpar os dados do site youtube.com.

### O que a Sintonia lê no YouTube

A Sintonia só roda em `www.youtube.com`. Ela lê a página em que você está (vídeo, canal, estado do player) para aplicar os recursos que você ligar. Para ler a sua lista de inscrições (só para o selo "Inscrito"), ela lê o cookie de sessão do YouTube na própria página do YouTube, só para assinar esse pedido ao YouTube, como o próprio site faz. O cookie não é guardado nem enviado a nenhum outro lugar.

### Conexões de rede

Todo pedido na internet mostra ao servidor o seu endereço IP e o identificador do navegador (user agent), como em qualquer site. Fora isso, é só isto que a Sintonia envia:

| Endereço | Quando | O que vai |
|---|---|---|
| `www.youtube.com` (a página que você tem aberta) | Em Dia, o selo "Inscrito" e outros recursos que você ligar | Pedidos ao próprio YouTube, feitos da página do YouTube, com a sua sessão do YouTube. Nenhum terceiro participa. Ações que você ligar, como o like automático, são feitas no YouTube com a sua conta. |
| `i.ytimg.com`, `yt*.ggpht.com`, `yt*.googleusercontent.com` | Lista do Em Dia | Miniaturas dos vídeos e fotos dos canais, como o YouTube carrega. |
| `sponsor.ajay.app` (SponsorBlock) | Só se você ligar "Pular partes" (desligado de fábrica) | Os 4 primeiros caracteres hexadecimais do hash SHA-256 do ID do vídeo. O ID completo nunca sai; a busca do vídeo certo é feita no seu navegador. Sem cookies. |
| `api.github.com` | Quando o navegador abre, quando a Sintonia é instalada ou atualizada, a cada 30 minutos, quando uma aba do YouTube volta a ficar visível ou ganha foco (no máximo uma vez a cada 10 minutos) e quando você clica em "Procurar atualização" | Um pedido da última versão publicada de `DredsGG/sintonia`, para mostrar o aviso de atualização. Sem cookies e sem dado seu. |
| `github.com` e os servidores de download do GitHub | Só quando você clica em Atualizar e o navegador não tem atualização da loja para aplicar | Download do zip da versão nova para a pasta Downloads. |

### Relato de bug

"Relatar bug" abre uma issue nova no GitHub, no seu navegador, com um texto de diagnóstico já preenchido, e copia o mesmo texto para a área de transferência. O texto tem: versão da Sintonia, navegador, tipo de instalação, idioma da interface e do navegador, tipo de página e estado do player, quais recursos estão ligados ou desligados, a quantidade de perfis por canal, o resultado da procura de atualização, o estado da versão na pasta (só na instalação por pasta) e os 30 últimos eventos (tipo e hora). Não tem URL, título de vídeo nem dado de conta. Nada é enviado até você clicar em enviar no GitHub. As issues do GitHub são públicas: confira o texto antes de enviar.

### O que a Sintonia não faz

- Não vende, não transfere e não compartilha dados com ninguém.
- Sem anúncio, rastreamento, analytics, telemetria ou código remoto.
- Não usa dados para nada além dos recursos que você ligar.
- Nada é enviado ao desenvolvedor.

O uso de informações pela Sintonia segue as [Políticas do Programa de Desenvolvedores da Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies/policies), incluindo os requisitos de Dados do Usuário e de Uso Limitado.

### Permissões

- `storage`: guardar os seus ajustes e os dados locais listados acima.
- `alarms`: a procura de atualização a cada 30 minutos e, na instalação por pasta, a checagem de versão nova nessa pasta.
- `downloads`: salvar na pasta Downloads a foto do quadro que você tirar e o zip da atualização.
- `scripting`: ativar a Sintonia nas abas do YouTube que já estavam abertas quando ela foi instalada ou atualizada, e quando você clica no ícone dela.
- Acesso a `www.youtube.com`, `sponsor.ajay.app` e `api.github.com`: os usos descritos acima.

### Mudanças e contato

Mudanças nesta política são publicadas neste arquivo, com nova data de vigência; o histórico fica nos commits do repositório. Dúvidas: [abra uma issue](https://github.com/DredsGG/sintonia/issues).

---

## Español

Fecha de vigencia: 2026-12-16 · Se aplica a Sintonia 1.2.4 y versiones posteriores.

**Resumen:** Sintonia no tiene cuenta, ni servidor propio, ni analytics. Lo que ves y los ajustes que eliges se quedan en tu navegador. El desarrollador no recibe ningún dato tuyo.

### Qué guarda Sintonia, y dónde

- **Tus ajustes** (qué funciones están activadas y sus valores) van a `chrome.storage.sync`. Si tienes activada la sincronización del navegador, el navegador los sincroniza entre tus dispositivos mediante la cuenta del navegador (por ejemplo, tu cuenta de Google en Chrome). Sintonia no los envía a ningún sitio.
- **Datos locales** van a `chrome.storage.local` y se quedan en este dispositivo:
  - perfiles por canal (ID o @ y nombre del canal);
  - los videos que marcaste en Em Dia (IDs de los videos, guardados 30 días);
  - la cola de reproducción y las listas que pusiste a reproducir al revés (IDs de las listas);
  - la caché de SponsorBlock (hasta 200 videos);
  - los IDs y @ de los canales a los que estás suscrito (para la insignia "Suscrito");
  - like automático: los canales que elegiste y los IDs de los videos a los que dio like (guardados 30 días);
  - el resultado de la búsqueda de actualizaciones (número de la última versión y notas de la versión);
  - un registro de los últimos 30 eventos (solo tipo y hora, sin URL ni título de video);
  - pequeños estados de la interfaz (posición del botón y del mini reproductor, último tema, estado del tutorial y de los avisos).
- **En youtube.com**, en el almacenamiento de la propia página: una clave de `localStorage` (`sintonia.codec`, solo mientras las opciones de códec están activadas, borrada cuando las desactivas) y algunas claves de `sessionStorage` de la pestaña actual (ID de la pestaña para la cola, velocidad actual, aviso para abrir Em Dia), que el navegador borra al cerrar la pestaña.

Quitar la extensión borra los datos de `chrome.storage.local`. Los ajustes sincronizados quedan a cargo de la sincronización del navegador. La clave `sintonia.codec` se queda en el almacenamiento de YouTube hasta que borres los datos del sitio youtube.com.

### Qué lee Sintonia en YouTube

Sintonia solo funciona en `www.youtube.com`. Lee la página en la que estás (video, canal, estado del reproductor) para aplicar las funciones que actives. Para leer tu lista de suscripciones (solo para la insignia "Suscrito"), lee la cookie de sesión de YouTube en la propia página de YouTube, solo para firmar esa petición a YouTube, como hace el propio sitio. La cookie no se guarda ni se envía a ningún otro lugar.

### Conexiones de red

Toda petición web muestra al servidor tu dirección IP y el identificador del navegador (user agent), como en cualquier sitio. Aparte de eso, esto es todo lo que Sintonia envía:

| Dirección | Cuándo | Qué se envía |
|---|---|---|
| `www.youtube.com` (la página que tienes abierta) | Em Dia, la insignia "Suscrito" y otras funciones que actives | Peticiones al propio YouTube, desde la página de YouTube, con tu sesión de YouTube. No interviene ningún tercero. Las acciones que actives, como el like automático, se hacen en YouTube con tu cuenta. |
| `i.ytimg.com`, `yt*.ggpht.com`, `yt*.googleusercontent.com` | Lista de Em Dia | Miniaturas de videos y avatares de canales, como los carga YouTube. |
| `sponsor.ajay.app` (SponsorBlock) | Solo si activas "Saltar partes" (desactivado de fábrica) | Los primeros 4 caracteres hexadecimales del hash SHA-256 del ID del video. El ID completo nunca se envía; la búsqueda del video correcto se hace en tu navegador. Sin cookies. |
| `api.github.com` | Al abrir el navegador, al instalar o actualizar Sintonia, cada 30 minutos, cuando una pestaña de YouTube vuelve a estar visible o recibe el foco (como máximo una vez cada 10 minutos) y cuando haces clic en "Buscar actualización" | Una petición de la última versión publicada de `DredsGG/sintonia`, para mostrar el aviso de actualización. Sin cookies y sin datos tuyos. |
| `github.com` y los servidores de descarga de GitHub | Solo cuando haces clic en Actualizar y el navegador no tiene una actualización de la tienda para aplicar | Descarga del zip de la versión nueva a la carpeta Descargas. |

### Informe de errores

"Reportar error" abre una issue nueva en GitHub, en tu navegador, con un texto de diagnóstico ya rellenado, y copia el mismo texto al portapapeles. El texto incluye: versión de Sintonia, navegador, tipo de instalación, idioma de la interfaz y del navegador, tipo de página y estado del reproductor, qué funciones están activadas o desactivadas, la cantidad de perfiles por canal, el resultado de la búsqueda de actualizaciones, el estado de la versión en la carpeta (solo en la instalación desde carpeta) y los últimos 30 eventos (tipo y hora). No incluye URL, títulos de video ni datos de cuenta. No se envía nada hasta que pulses enviar en GitHub. Las issues de GitHub son públicas: revisa el texto antes de enviarlo.

### Lo que Sintonia no hace

- No vende, no transfiere y no comparte datos con nadie.
- Sin anuncios, rastreo, analytics, telemetría ni código remoto.
- No usa datos para nada más que las funciones que actives.
- No se envía nada al desarrollador.

El uso de información por parte de Sintonia sigue las [Políticas del Programa para Desarrolladores de Chrome Web Store](https://developer.chrome.com/docs/webstore/program-policies/policies), incluidos los requisitos de Datos del Usuario y de Uso Limitado.

### Permisos

- `storage`: guardar tus ajustes y los datos locales indicados arriba.
- `alarms`: la búsqueda de actualizaciones cada 30 minutos y, en la instalación desde carpeta, la comprobación de una versión nueva en esa carpeta.
- `downloads`: guardar en la carpeta Descargas la captura del fotograma que hagas y el zip de la actualización.
- `scripting`: activar Sintonia en las pestañas de YouTube que ya estaban abiertas cuando se instaló o actualizó, y cuando haces clic en su icono.
- Acceso a `www.youtube.com`, `sponsor.ajay.app` y `api.github.com`: los usos descritos arriba.

### Cambios y contacto

Los cambios en esta política se publican en este archivo, con nueva fecha de vigencia; el historial está en los commits del repositorio. Dudas: [abre una issue](https://github.com/DredsGG/sintonia/issues).
