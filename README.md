# Music Tracker (app)

Aplicativo que registra as músicas que você ouve e mostra as suas favoritas. Ele usa a [Music Tracker API](https://github.com/cofeezz/MusicTrackerApi), que já está no ar, então não precisa de servidor próprio.

Feito com React Native e Expo, em JavaScript (`.js` e `.jsx`).

## O que o app faz

- **Criar conta e entrar.** Ao entrar, o app pega uma chave de acesso na API e usa nas próximas chamadas. Ao sair, a chave é revogada.
- **Escutar.** Você busca uma música pelo nome ou cadastra uma nova (artista, música e gênero) e registra quanto tempo ouviu.
- **Ranking.** Mostra as suas faixas mais ouvidas, de sempre ou do mês, com posição, número de vezes e minutos.
- **Playlists.** Todo mundo vê as playlists; só o dono cria, adiciona e remove faixas e apaga.
- **Comunidade (Social).** Compara o seu ranking com o da comunidade, só com porcentagens anônimas.
- **Perfil.** Mostra a sua conta (e-mail só para você), edita bio e avatar, sai e apaga a conta.

## Como rodar

Você precisa do [Node.js](https://nodejs.org) (versão 20 ou mais nova).

```bash
npm install
npx expo start
```

Depois, escolha como abrir:

- **No celular:** instale o app **Expo Go** (Android ou iPhone), deixe o celular na mesma rede Wi-Fi do computador e leia o QR code que aparece no terminal.
- **No navegador:** pressione `w` no terminal, ou rode `npm run web`.

## Servidor da API

O endereço da API fica em `src/config.js`:

```js
export const API_URL = 'https://musictrackerapi-hgj1.onrender.com';
```

Para usar uma API local, troque pelo endereço dela. No celular, use o IP do computador na rede (por exemplo `http://192.168.0.10:8080`), e não `localhost`.

Duas coisas para saber sobre o servidor gratuito:

- Ele dorme depois de 15 minutos sem uso. A primeira ação depois disso pode levar cerca de 1 minuto.
- Os dados ficam em memória. Se o servidor reiniciar, as contas somem. O app avisa e pede para entrar de novo.

## Como o projeto está organizado

```
App.js                  provedores (SafeArea e sessão) e as rotas
jsconfig.json           aliases: @screens, @components, @routes, @context, @utils, @theme, @api
src/config.js           endereço da API
src/api.js              todas as chamadas à API em um só lugar
src/theme.js            cores, gradientes, espaçamentos e bordas (visual Aero)
src/context/            SessionContext: sessão, login, cadastro e saída
src/routes/             React Navigation: pilha nativa + abas inferiores
src/screens/            uma tela por arquivo
  LoginScreen, HomeScreen, ListenScreen, PlaylistsScreen,
  PlaylistDetailsScreen, CommunityScreen, ProfileScreen, ArtistsScreen
src/components/         peças de tela, que recebem o conteúdo por props
  BottomDock (abas inferiores), Screen, AeroBackground, Section, Button,
  TabBar, TextField, Message, PercentBar, PlaylistItem, TrackItem,
  RankingItem, AuthSection, RankingSection, PlayerSection, QueueCard,
  AutoCaptureCard, GenrePicker, TrackMetaForm
src/utils/              fila de escutas, leitura de tags, contagem de tempo, gêneros
modules/music-capture/  módulo nativo Android (leitura do que toca em outros apps)
```

### Navegação

- **Sem sessão:** só a tela `Login`.
- **Com sessão:** a pilha `Main` (abas inferiores: Início, Playlists, Escutar, Social e Perfil) e a tela `PlaylistDetails`.
- `navigation.navigate('PlaylistDetails', { playlistId, name })` abre os detalhes de uma playlist com `route.params`, e o botão de voltar chama `navigation.goBack()`.
- Os botões principais ficam nas abas inferiores, ao alcance do polegar. Escutar é o botão central.

### Visual

Estilo dos anos 2000 (Frutiger Aero): céu em degradê, bolhas translúcidas, cartões de vidro e botões de gel. A barra inferior e os botões redondos se inspiram no PSP e no PS Vita.

## Limitações atuais

- A sessão fica só em memória: ao fechar o app, é preciso entrar de novo.
- A captura automática só existe no Android, no app instalado pelo APK. No Expo Go e no iPhone, o registro vem do player do app.
- O tempo escutado não é editável em nenhuma tela: ele vem só do player ou da captura.

## Captura de escutas

O app conta as escutas de quatro formas, e todas passam pela mesma fila no aparelho, que envia ao servidor quando houver conexão:

1. **Player do app (Android, iPhone e Expo Go):** em Escutar, escolha músicas baixadas no aparelho e toque por aqui. O tempo conta só enquanto está tocando, e a escuta vale a partir de 30 segundos.
2. **Captura automática (só Android, app instalado):** um serviço de acesso às notificações lê o título, o artista e o estado do player dos outros apps de música. O usuário libera o acesso uma vez em Escutar. As escutas são guardadas no aparelho e entram na fila quando o app abre. O serviço foi pensado para continuar ativo com o app fechado, mas o Android pode encerrá-lo por economia de bateria.
3. **Last.fm (iPhone e Expo Go):** quem usa Spotify ou Apple Music no iPhone pode conectar a conta do Last.fm, que registra as músicas por fora. O app consulta as escutas novas do usuário e importa sozinho. O Last.fm não informa por quanto tempo a música foi ouvida, então o tempo é estimado pela duração da faixa (180 segundos quando ela é desconhecida). Só entram as escutas das últimas 24 horas em diante. No Android com captura automática, esta opção fica escondida para não contar a mesma música duas vezes.
4. **Artistas e músicas:** são cadastrados automaticamente a partir dos dados lidos. O Catálogo (Perfil) permite corrigir os artistas que você cadastrou.

### Como gerar o APK com a captura automática

O módulo nativo não roda no Expo Go. É preciso instalar o app como APK:

```
npm install
npx eas-cli login
npx eas-cli build -p android --profile preview
```

O perfil `development` gera um APK com o cliente de desenvolvimento, que permite recarregar o código com `npx expo start --dev-client`. Também é possível compilar localmente com o Android Studio (`npx expo prebuild -p android` e `npx expo run:android`).

No Android 13 ou mais novo, apps instalados por APK podem ter o acesso às notificações bloqueado até o usuário tocar em Permitir configurações restritas, nas informações do app.

### Ativar o Last.fm

1. Crie uma conta e uma chave de API gratuitas no Last.fm.
2. Cole a chave em `LASTFM_API_KEY`, no arquivo `src/config.js`. Sem a chave, o cartão do Last.fm não aparece.
3. No app, em Escutar, informe o usuário do Last.fm. O histórico precisa estar público.
