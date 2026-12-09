# Bot de utilidades para WhatsApp 🤖

## O que é isso?

É um robozinho para o WhatsApp. Você manda uma mensagem para ele
e ele responde. Ele não é um bot de atendimento, é um bot de
diversão e coisas úteis.

O que ele faz, é só mandar uma mensagem com o comando:

- `!menu` — mostra tudo o que ele sabe fazer
- `!figurinha` — transforma uma foto em figurinha
- `!velha` — jogo da velha, contra o robô ou contra outra pessoa
- `!forca` — jogo da forca
- `!quiz` — perguntas e respostas, com placar
- `!adivinha` — ele pensa num número de 1 a 100 e você tenta adivinhar
- `!ppt pedra` — pedra, papel ou tesoura contra o robô
- `!adedonha` — adedonha: ele sorteia uma letra e você manda as respostas
- `!bandeira` — ele mostra uma bandeira e você adivinha o país

## Antes de começar: o que você precisa

1. **Um segundo número de WhatsApp.** É o número do bot.
   Pode ser um chip extra ou um eSIM no mesmo celular. Não use o
   seu número pessoal, porque o WhatsApp pode bloquear o número
   do bot. Se bloquear, você perde só o segundo número, não o seu.
2. **Só o seu celular.** Você não precisa de computador nem de
   um segundo celular.
3. **Internet no celular.**

## Como o bot entra no WhatsApp?

O bot entra como um **aparelho vinculado**, igual ao WhatsApp Web
no computador. O seu celular continua sendo o principal.

Para conectar, você não precisa escanear QR code com outra tela.
O bot mostra um **código de 8 letras e números** na tela, e você
digita esse código no WhatsApp do segundo número. Pronto, ele
conecta. Depois disso, ele lembra da conexão sozinho.

---

## Caminho A — o mais fácil: rodar no seu próprio celular

Use este caminho primeiro, para testar com os seus amigos.
O bot fica rodando **dentro do seu celular**.

### Passo 1 — Baixe o arquivo do bot

Baixe o arquivo `whatsapp-bot.zip` no seu celular. Ele vai para a
pasta Downloads.

### Passo 2 — Instale o Termux

O Termux é um aplicativo que deixa o celular rodar programas.
É ele que vai rodar o bot.

1. Baixe o aplicativo **F-Droid** (é uma loja de aplicativos,
   como a Play Store) e, por ele, instale o **Termux**.
2. Abra o Termux. Vai aparecer uma tela preta, parecida com a
   tela de um computador antigo. É normal. É ali que você vai
   digitar os comandos abaixo, um de cada vez, apertando Enter
   depois de cada um.

### Passo 3 — Instale o que o bot precisa

Digite isto no Termux e aperte Enter. Vai demorar um pouco,
é o celular baixando as coisas:

```bash
pkg update && pkg install nodejs git unzip -y
```

Depois, para ver se deu certo, digite:

```bash
node --version
```

Tem que aparecer um número, por exemplo `v24`. Se aparecer,
está certo.

### Passo 4 — Abra a pasta do bot

Ainda no Termux, digite estes comandos, um de cada vez:

```bash
termux-setup-storage
```

Vai aparecer uma pergunta pedindo permissão para o Termux ver
os seus arquivos. Toque em **Permitir**.

```bash
cd ~/storage/downloads
unzip whatsapp-bot.zip -d bot
cd bot
```

O que isso faz: entra na pasta Downloads, descompacta o arquivo
do bot numa pasta chamada `bot` e entra nela.

### Passo 5 — Instale as peças do bot

Digite:

```bash
npm install
```

Vai demorar uns 2 minutos. É o celular baixando as peças que
o bot usa para falar com o WhatsApp. Espere terminar, sem fechar
o Termux.

### Passo 6 — Diga ao bot qual é o segundo número

Digite este comando, **trocando o número pelo seu segundo número**.
Escreva só os números, com o código do país, sem `+`, sem espaço
e sem traço. Exemplo: se o segundo número é (11) 99999-9999,
o comando fica `PHONE_NUMBER=5511999999999`.

```bash
echo "PHONE_NUMBER=5511999999999" > .env
```

O que isso faz: cria um arquivinho chamado `.env` com o número
do bot. É esse número que o bot vai usar para gerar o código.

### Passo 7 — Ligue o bot

Digite:

```bash
npm start
```

Vai aparecer um código de 8 letras e números, bem grande,
escrito assim:

```
🔢  SEU CÓDIGO DE PAREAMENTO:  ABCD-1234
```

Anote esse código. Ele dura poucos minutos, então faça o
próximo passo logo.

### Passo 8 — Digite o código no WhatsApp do segundo número

1. Abra o **WhatsApp do segundo número** (não o seu pessoal).
2. Toque nos três pontinhos, ou em **Configurações**.
3. Toque em **Aparelhos conectados**.
4. Toque em **Conectar aparelho**.
5. Toque em **Conectar com número de telefone**.
6. Digite o código que apareceu no Termux. Pode digitar com
   ou sem o traço, tanto faz.

Quando conectar, no Termux vai aparecer:

```
✅ Bot conectado no WhatsApp!
```

Pronto! Agora mande uma mensagem `!menu` para o número do bot
e ele vai responder com a lista de jogos.

### O que você precisa saber no Caminho A

- O bot só funciona enquanto o **Termux estiver aberto** e o
  celular estiver ligado e com internet. Se você fechar o
  Termux ou desligar o celular, o bot para.
- Para ligar de novo, abra o Termux e digite:
  ```bash
  cd ~/storage/downloads/bot
  npm start
  ```
  Na maioria das vezes ele conecta sozinho, sem pedir código
  de novo, porque ele lembra da conexão.
- Deixe o celular carregando se for jogar por muito tempo,
  porque o bot gasta bateria.

---

## Caminho B — deixar o bot ligado 24 horas (Render)

Use este caminho depois, quando você já testou o bot e quer que
ele fique ligado o tempo todo, mesmo com o seu celular desligado.

A ideia é: você coloca o projeto num site chamado **GitHub**
(é um lugar para guardar projetos) e um site chamado **Render**
liga o bot para você, de graça, no plano gratuito.

### Passo 1 — Coloque o projeto no GitHub

1. Crie uma conta no **GitHub** (pelo navegador do celular).
2. Crie um repositório novo, com qualquer nome, por exemplo
   `bot-whatsapp`.
3. Toque em **uploading an existing file** e envie todos os
   arquivos do `whatsapp-bot.zip` descompactado
   (`index.js`, `package.json`, `README.md`, a pasta `src`).

### Passo 2 — Crie o serviço no Render

1. Crie uma conta no **Render** (pelo navegador do celular).
2. Toque em **New** e depois em **Background Worker**.
3. Escolha o repositório do GitHub que você criou.
4. Em **Build Command**, escreva: `npm install`
5. Em **Start Command**, escreva: `npm start`
6. Em **Environment Variables**, crie uma variável:
   - Nome: `PHONE_NUMBER`
   - Valor: o seu segundo número, só os dígitos.
     Exemplo: `5511999999999`
7. Toque em **Deploy** (ligar).

### Passo 3 — Digite o código

1. No Render, abra a aba **Logs** (é onde aparece o que o bot
   está fazendo).
2. Espere aparecer o código de pareamento, igual ao do Termux:
   `🔢 SEU CÓDIGO DE PAREAMENTO: ABCD-1234`
3. Digite esse código no WhatsApp do segundo número, do mesmo
   jeito do Passo 8 do Caminho A.

Pronto, o bot fica ligado no Render. Você pode fechar o celular
que ele continua respondendo.

### O que você precisa saber no Caminho B

- No plano gratuito, o Render pode desligar e ligar o bot de
  vez em quando. Quando isso acontece, às vezes ele pede o
  código de novo. É só abrir os Logs, pegar o código novo e
  digitar no WhatsApp.
- Se o Render oferecer **disco persistente** (em inglês,
  *persistent disk*), ative e aponte para a pasta `auth_info`.
  Assim ele lembra da conexão e pede o código menos vezes.

---

## Se não funcionar

**O código expirou ou não apareceu.**
Feche o bot (aperte `Ctrl+C` no Termux, ou seja, segure a tecla
de volume para baixo e aperte a letra `C`) e rode `npm start`
de novo. Vai aparecer um código novo. Confira também se o
número em `.env` está certo: só os dígitos, com o código do
país. Exemplo: `5511999999999`.

**O bot não responde.**
Veja se o Termux (Caminho A) ou o Render (Caminho B) ainda
está ligado. Veja se o celular tem internet. Se precisar,
feche e ligue o bot de novo com `npm start`.

**O WhatsApp pede para conectar de novo.**
A conexão foi perdida. Apague só a pasta da conexão e ligue
o bot de novo. No Termux, dentro da pasta do bot:
```bash
rm -rf auth_info
npm start
```
Depois digite o código novo no WhatsApp do segundo número.

**O `npm install` deu erro.**
Veja se o celular tem internet e tente de novo. Confira a
versão com `node --version`: tem que ser 20 ou mais.

**O bot respondeu, mas o jogo não começou.**
Digite `!menu` para ver os comandos certos. Cada jogo tem
o seu comando, por exemplo `!velha bot`, `!quiz`, `!bandeira`.

## ⚠️ Avisos importantes

- **Bot não oficial:** este bot usa uma biblioteca chamada
  Baileys, que conecta como WhatsApp Web. Isso **não** é a
  API oficial do WhatsApp. O WhatsApp pode bloquear o número
  do bot.
- **Use o segundo número, nunca o seu número pessoal.**
  Se o número do bot for bloqueado, você não perde o seu
  WhatsApp pessoal.
- **Não faça spam:** não mande mensagens em massa, nem para
  quem não pediu. Isso aumenta muito o risco de bloqueio.
- **Os jogos ficam só na memória:** o placar e a partida
  somem quando o bot reinicia. Não há banco de dados, de
  propósito — é simples assim.
- A pasta `auth_info/` guarda a conexão do WhatsApp. **Nunca
  compartilhe essa pasta com ninguém** — quem tiver ela pode
  usar o número do bot.
- O Muse **não** consegue deixar o bot rodando 24 horas.
  Para isso, use o Caminho B (Render).

## Arquivos do projeto

- `index.js` — ligação com o WhatsApp e recebimento das mensagens
- `src/games.js` — todos os jogos (velha, forca, quiz, adivinha,
  pedra/papel/tesoura, adedonha, bandeira)
- `src/quiz.js` — perguntas do quiz
- `src/flags.js` — bandeiras do jogo de bandeira
- `src/sticker.js` — transformação de foto em figurinha
- `package.json` — lista das peças que o bot usa
- `.env.example` — exemplo de como escrever o número do bot
