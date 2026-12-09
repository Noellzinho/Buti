// Carrega as configurações do arquivo .env, se ele existir
// (é lá que fica o número do bot, PHONE_NUMBER). Se não houver .env,
// não acontece nada — o bot usa o QR code.
require('dotenv').config();

// Bot de utilidades para WhatsApp — segundo número, aparelho vinculado.
// Biblioteca: Baileys (@whiskeysockets/baileys).
// Como conectar (sem precisar de outra tela para escanear QR):
//   1. Defina o número do SEGUNDO número na variável PHONE_NUMBER,
//      só os dígitos, com código do país. Exemplo: PHONE_NUMBER=5511999999999
//   2. Rode `npm start`. O bot vai mostrar um código de 8 letras/números.
//   3. No WhatsApp do SEGUNDO número, vá em
//      Aparelhos conectados > Conectar aparelho > Conectar com número de telefone
//      e digite o código.
// Se PHONE_NUMBER não for definido, o bot mostra o QR code como antes.
// A sessão fica salva na pasta auth_info/ — não apague nem compartilhe ela.

const pino = require('pino');
const qrcode = require('qrcode-terminal');
const http = require('http');

// Servidorzinho só para o Render (Web Service grátis) saber que o
// bot está vivo: responde "ok" na porta que o Render dá (PORT).
// No Termux não atrapalha nada.
if (process.env.PORT) {
  http.createServer((req, res) => { res.writeHead(200); res.end('ok'); })
    .listen(process.env.PORT, () => console.log('🌐 Servidor na porta ' + process.env.PORT));
}
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');
const games = require('./src/games');
// Figurinha removida na versão 1.2.0: a biblioteca sharp não carrega
// no Termux/Android e derrubava o bot na inicialização.
// !figurinha agora responde que está desativado (ver handleFigurinha).

const state = games.createGameState();

// ---------------------------------------------------------------------------
// Código de pareamento (para conectar sem escanear QR code)
// ---------------------------------------------------------------------------
// O número vem da variável de ambiente PHONE_NUMBER, só com dígitos e com
// o código do país. Exemplo para um número brasileiro: 5511999999999
// (55 = Brasil, 11 = DDD, 999999999 = número).
// Retorna { ok: true, digits } ou { ok: false, reason }.
function parsePhoneNumber(raw) {
  if (!raw || !String(raw).trim()) return { ok: false, reason: 'missing' };
  const digits = String(raw).replace(/\D/g, '');
  // Um número de telefone com código do país tem de 10 a 15 dígitos.
  // Ex.: Brasil com DDD tem 13 (55 + 11 + 9 dígitos).
  if (digits.length < 10 || digits.length > 15) {
    return { ok: false, reason: 'invalid', digits };
  }
  return { ok: true, digits };
}

// O código do Baileys vem com 8 caracteres, ex.: "ABCD1234".
// Mostramos como "ABCD-1234" porque fica mais fácil de ler e de digitar,
// mas no WhatsApp pode digitar com ou sem o traço.
function formatPairingCode(code) {
  const clean = String(code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length !== 8) return clean;
  return clean.slice(0, 4) + '-' + clean.slice(4);
}

function getText(message) {
  if (!message) return '';
  return (
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.imageMessage?.caption ||
    message.videoMessage?.caption ||
    ''
  ).trim();
}

function hasImage(message) {
  return Boolean(message?.imageMessage);
}

function getQuotedImage(message) {
  // Mensagem respondida (quando a pessoa responde uma foto com !figurinha)
  const quoted = message?.extendedTextMessage?.contextInfo?.quotedMessage;
  return quoted?.imageMessage ? quoted : null;
}

async function handleFigurinha(sock, msg, jid) {
  // Figurinha desativada: sharp não funciona no Termux/Android.
  await sock.sendMessage(jid, { text: 'A figurinha está desativada nessa versão, porque ela não funciona no celular. Mas os jogos funcionam! Digite !menu para ver.' }, { quoted: msg });
}

async function reply(sock, jid, msg, text) {
  if (!text) return;
  await sock.sendMessage(jid, { text }, { quoted: msg });
}

async function onMessage(sock, msg) {
  const jid = msg.key.remoteJid;
  if (!jid || jid === 'status@broadcast') return;
  if (msg.key.fromMe) return; // ignora as próprias mensagens do bot
  const message = msg.message;
  if (!message) return;

  const text = getText(message);
  const sender = msg.key.participant || msg.key.remoteJid;
  const senderName = msg.pushName || 'você';

  // !figurinha com foto (legenda ou resposta)
  if (text.toLowerCase().startsWith('!figurinha') || (hasImage(message) && text.toLowerCase() === '!figurinha')) {
    await handleFigurinha(sock, msg, jid);
    return;
  }
  // Resposta a uma foto só com !figurinha
  if (text.toLowerCase() === '!figurinha' && getQuotedImage(message)) {
    await handleFigurinha(sock, msg, jid);
    return;
  }

  // Comandos com "!"
  if (text.startsWith('!')) {
    const [cmdRaw, ...rest] = text.slice(1).split(/\s+/);
    const cmd = (cmdRaw || '').toLowerCase();
    const arg = rest.join(' ');
    switch (cmd) {
      case 'menu':
      case 'ajuda':
      case 'help':
        await reply(sock, jid, msg, games.MENU_TEXT);
        return;
      case 'figurinha':
        await handleFigurinha(sock, msg, jid);
        return;
      case 'velha':
        await reply(sock, jid, msg, games.handleVelha(state, jid, sender, arg));
        return;
      case 'forca':
        await reply(sock, jid, msg, games.handleForca(state, jid, arg));
        return;
      case 'quiz':
        await reply(sock, jid, msg, games.handleQuiz(state, jid, arg));
        return;
      case 'adivinha':
        await reply(sock, jid, msg, games.handleAdivinha(state, jid, arg));
        return;
      case 'ppt':
        await reply(sock, jid, msg, games.handlePPT(arg));
        return;
      case 'adedonha':
        // !adedonha sozinho sorteia a letra; com texto, envia as respostas
        await reply(sock, jid, msg, games.handleAdedonha(state, jid, arg || text.slice(1)));
        return;
      case 'bandeira':
        await reply(sock, jid, msg, games.handleBandeira(state, jid, arg));
        return;
      case 'anagrama':
        await reply(sock, jid, msg, games.handleAnagrama(state, jid, arg));
        return;
      default:
        await reply(sock, jid, msg, `Não conheço esse comando. Digite !menu para ver todos.`);
        return;
    }
  }

  // Mensagem sem "!" enquanto um jogo está rolando
  // (ex: só a letra no quiz, só o número no adivinha, o país na bandeira)
  const plain = games.handlePlainText(state, jid, text);
  if (plain) {
    await reply(sock, jid, msg, plain);
    return;
  }

  // Saudação simples quando alguém fala com o bot pela primeira vez
  if (/^(oi|olá|ola|bom dia|boa tarde|boa noite)$/i.test(text)) {
    await reply(sock, jid, msg, `Oi, ${senderName}! 👋 Sou o bot de utilidades.\n\nDigite !menu para ver os jogos e comandos.`);
  }
}

async function start() {
  const { version } = await fetchLatestBaileysVersion();
  const { state: authState, saveCreds } = await useMultiFileAuthState('auth_info');

  // Número do segundo número, para o código de pareamento (opcional).
  const phoneInfo = parsePhoneNumber(process.env.PHONE_NUMBER);
  if (process.env.PHONE_NUMBER && !phoneInfo.ok) {
    console.log('\n⚠️  O número em PHONE_NUMBER não parece certo: "' + process.env.PHONE_NUMBER + '"');
    console.log('   Use só os dígitos, com o código do país. Exemplo: PHONE_NUMBER=5511999999999');
    console.log('   Vou mostrar o QR code em vez do código de pareamento.\n');
  }

  // Padrão oficial do Baileys 7 (igual ao que outros bots usam):
  // navegador padrão do Ubuntu/Chrome, chaves em cache, e o código
  // de pareamento pedido direto depois de criar o socket — a
  // biblioteca espera a conexão ficar pronta sozinha.
  const sock = makeWASocket({
    version,
    auth: {
      creds: authState.creds,
      keys: makeCacheableSignalKeyStore(authState.keys, pino({ level: 'silent' }))
    },
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: Browsers.ubuntu('Chrome')
  });

  sock.ev.on('creds.update', saveCreds);

  // Pede o código de pareamento uma única vez por início do bot,
  // direto depois de criar o socket.
  let pairingRequested = false;
  async function requestPairingCode() {
    if (pairingRequested) return;
    if (authState.creds.registered) return; // já conectado, não precisa
    if (!phoneInfo.ok) return; // sem número válido, usa o QR code
    pairingRequested = true;
    try {
      const code = await sock.requestPairingCode(phoneInfo.digits);
      const pretty = formatPairingCode(code);
      console.log('\n====================================================');
      console.log('🔢  SEU CÓDIGO DE PAREAMENTO:  ' + pretty);
      console.log('====================================================');
      console.log('Como usar (no WhatsApp do SEGUNDO número, o do bot):');
      console.log('  1. Abra o WhatsApp do segundo número');
      console.log('  2. Vá em Aparelhos conectados');
      console.log('  3. Toque em "Conectar aparelho"');
      console.log('  4. Toque em "Conectar com número de telefone"');
      console.log('  5. Digite o código: ' + pretty + ' (pode ser sem o traço: ' + String(code).toUpperCase() + ')');
      console.log('O código dura pouco tempo. Se ele expirar, feche o bot');
      console.log('(Ctrl+C) e rode `npm start` de novo para gerar outro.\n');
    } catch (err) {
      // Não derruba o bot: o QR code continua aparecendo e pode ser usado.
      pairingRequested = false;
      console.log('\n⚠️  Não consegui gerar o código de pareamento agora: ' + (err?.message || err));
      console.log('   O QR code vai aparecer abaixo e você pode escanear ele.');
      console.log('   Se quiser tentar o código de novo, feche o bot (Ctrl+C),');
      console.log('   confira o número em PHONE_NUMBER e rode `npm start` de novo.\n');
    }
  }

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      if (!phoneInfo.ok) {
        console.log('\n📱 Escaneie este QR code com o WhatsApp do SEGUNDO número:');
        console.log('WhatsApp > Aparelhos conectados > Conectar aparelho\n');
        qrcode.generate(qr, { small: true });
      } else if (!pairingRequested) {
        console.log('\n📱 Aguardando o código de pareamento…\n');
      }
    }
    if (connection === 'open') {
      console.log('✅ Bot conectado no WhatsApp! Digite !menu em qualquer conversa para ver os comandos.');
    }
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;
      if (loggedOut) {
        console.log('❌ Sessão encerrada (desconectado). Apague a pasta auth_info e conecte de novo: rode `npm start` e use o código de pareamento ou o QR.');
      } else if (authState.creds.registered) {
        // Só reconecta sozinho quando já estava pareado. Antes do
        // pareamento, reconectar sozinho geraria códigos sem parar
        // e o WhatsApp passaria a recusar todos.
        console.log('⚠️ Conexão caiu. Tentando conectar de novo em 5 segundos...');
        setTimeout(start, 5000);
      } else {
        console.log('⚠️ Conexão caiu antes de parear. Pare o bot (Ctrl+C), apague a pasta auth_info com `rm -rf auth_info` e rode `npm start` de novo para gerar um código novo.');
      }
    }
  });

  // Pede o código direto depois de criar o socket, como no
  // exemplo oficial — a biblioteca espera a conexão ficar pronta.
  requestPairingCode();

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const msg of messages) {
      try {
        await onMessage(sock, msg);
      } catch (err) {
        console.error('Erro ao responder mensagem:', err);
      }
    }
  });
}

// Só inicia o bot quando este arquivo é rodado diretamente (npm start).
// Quando ele é importado por um teste, não inicia nada — só exporta
// as funções de ajuda para poder testá-las sem conectar no WhatsApp.
if (require.main === module) {
  start().catch((err) => {
    console.error('Não consegui iniciar o bot:', err);
    process.exit(1);
  });
}

module.exports = { parsePhoneNumber, formatPairingCode };

