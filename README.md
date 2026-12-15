# 🎮 INSERT COIN v2 — Guia de Atualização

Site: **https://insertcoinxp.vercel.app** (o endereço antigo, insertcoin-chi.vercel.app, redireciona para cá).

## 📁 Arquivos desta versão

Substitua os arquivos abaixo no seu repositório GitHub (ou suba todos novamente para a Vercel):

| Arquivo | O que mudou |
|---|---|
| `firestore.js` | Amigos, squads, presença online, admin, localização |
| `home.html` + `home.js` | Feed real, fotos, notícias, squads, players online |
| `profile.html` + `profile.js` | Localização, links de plataformas |
| `squads.html` + `squads.js` | Página completa de squads |
| `friends.html` | Página de amigos com busca e pedidos |
| `admin.html` | Painel de administração |
| `upload.js` | Helper de upload de imagens (Cloudinary) |

Arquivos **não alterados** (não precisa substituir):
- `firebase-config.js`, `auth.js`, `style.css`, `index.html`, `signup.html`

---

## 🖼️ Configurar Upload de Imagens (Cloudinary — GRATUITO)

O Cloudinary oferece 25GB gratuitos para armazenar imagens.

1. Crie conta em **[cloudinary.com](https://cloudinary.com)** (pode usar Google)
2. No dashboard, copie o seu **Cloud name** (ex: `dxyz123abc`)
3. No menu lateral: **Settings → Upload**
4. Role até **"Upload presets"** e clique em **"Add upload preset"**
5. Configure:
   - **Signing mode**: `Unsigned`
   - **Preset name**: anote (ex: `insertcoin_posts`)
6. Clique em **Save**
7. Abra `upload.js` e substitua:
```javascript
const CLOUD_NAME    = "dxyz123abc";       // seu Cloud name
const UPLOAD_PRESET = "insertcoin_posts"; // seu preset name
```

> Sem isso, o upload de fotos não funcionará, mas o resto do app funciona normalmente.

---

## 🔐 Ativar seu perfil de Admin

Após criar sua conta na Insert Coin:

1. Acesse o **Firebase Console → Firestore**
2. Clique na coleção `users`
3. Encontre o documento com o seu UID (mesmo e-mail que você usou)
4. Clique em **Editar (lápis)**
5. Encontre o campo `isAdmin` e mude para `true`
6. Salve

Pronto — o menu Admin aparecerá na sidebar e você poderá acessar `insertcoinxp.vercel.app/admin.html`.

---

## ✅ Funcionalidades desta versão

| Feature | Status |
|---|---|
| Players online em tempo real | ✅ |
| Squads — criar, entrar, sair, deletar | ✅ |
| Sistema de amigos completo | ✅ |
| Pedidos de amizade | ✅ |
| Post com foto (Cloudinary) | ✅ |
| Deletar post | ✅ |
| Comentários nos posts | ✅ |
| Curtir / descurtir posts | ✅ |
| Notícias gamer (IGN BR, The Enemy, Voxel) | ✅ |
| Perfil com cidade / estado / país | ✅ |
| Links Discord, Steam, Epic, Xbox, PSN, Twitch, YouTube | ✅ |
| Painel Admin (banir, promover, dar XP) | ✅ |

---

## 📰 Sobre as Notícias

As notícias são carregadas via **rss2json.com** (serviço gratuito que converte RSS em JSON).
- IGN Brasil, The Enemy e Voxel são carregados automaticamente
- Se algum feed falhar, a mensagem de erro aparece sem quebrar o app

---

## 🛠️ Próximas features sugeridas

- Upload de avatar no perfil (Cloudinary já está pronto)
- Notificações em tempo real (Firestore `onSnapshot`)
- Eventos e eSports
- Matchmaking por jogos em comum
- Página de perfil público de outros usuários

## Biblioteca Steam

No projeto Vercel deste site, configure a variável privada `STEAM_WEB_API_KEY` com uma [chave Web API da Steam](https://steamcommunity.com/dev/apikey) e faça um novo deploy. Sirva as páginas e a função `api/steam.js` no mesmo domínio HTTPS. Para desenvolvimento local com a função, use Vercel Dev. O domínio também precisa estar autorizado no Firebase Authentication para o login do site.

No perfil, clique em **Conectar Steam** e confirme sua identidade na Steam. Em Privacidade do perfil Steam, deixe os detalhes de jogos públicos. O InsertCoin consulta a biblioteca ao abrir o perfil ou comparar jogos. O Firebase armazena o vínculo da conta, e os favoritos cadastrados à mão continuam separados. Se a chave Steam for substituída, os usuários devem desconectar e reconectar.

Em **Amigos**, abra **Perfil e jogos em comum**. Em **Squads**, entre em um grupo e clique em **Jogos que todos têm**. O criador pode escolher um título da lista. A comparação usa a identificação do jogo na Steam e inclui títulos solo. Cada jogo abre sua página na loja para consultar modos de jogo e limites de jogadores.

## Chamadas dos squads

A sala usa o servidor de mídia LiveKit do CommZ. Configure na Vercel as variáveis privadas `LIVEKIT_PUBLIC_URL` (endereço público wss://), `LIVEKIT_API_KEY` e `LIVEKIT_API_SECRET` do mesmo servidor ou projeto LiveKit Cloud. Após salvar, publique novamente. Para testar localmente, o servidor LiveKit pode escutar em ws://localhost:7880. A função /api/voice valida o login e a participação no squad antes de emitir a credencial temporária.
