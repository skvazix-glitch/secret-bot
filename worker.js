const TOKEN =
  '9014437477:AAHemgTY0VfzsOiwbd4I2rl64-QClMroMmw';
const API =
  'https://api.telegram.org/bot' + TOKEN;

const APPS = [
  {
    id: 'heart',
    label: '❤️ Сердце',
    title: 'Я тебя люблю ♥',
    url: 'https://mylove-lovemy.neocities.org/'
  },
  {
    id: 'tree',
    label: '🎄 Ёлка',
    title: 'С Новым годом ❄',
    url: 'https://skvazix-glitch.github.io/'
  }
];

async function tg(method, payload) {
  const res = await fetch(
    API + '/' + method,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );
  return res.json();
}

function menuKeys() {
  const rows = [];
  for (const a of APPS) {
    rows.push([
      { text: a.label, callback_data: 'app:' + a.id }
    ]);
  }
  rows.push([
    { text: '🎲 Случайное', callback_data: 'rand' }
  ]);
  return { inline_keyboard: rows };
}

async function sendMenu(chatId) {
  await tg('sendMessage', {
    chat_id: chatId,
    text: 'Выбери секретное сообщение:',
    reply_markup: menuKeys()
  });
}

async function sendApp(chatId, app) {
  if (!app || !app.url) {
    await tg('sendMessage', {
      chat_id: chatId,
      text: 'Ссылка не настроена'
    });
    return;
  }
  const txt =
    app.title +
    '\n\nЖми «Открыть» — оживёт внутри Telegram.' +
    '\nИли ссылка: ' + app.url;
  await tg('sendMessage', {
    chat_id: chatId,
    text: txt,
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '🔓 Открыть',
            web_app: { url: app.url }
          }
        ],
        [
          {
            text: '↩️ Меню',
            callback_data: 'menu'
          }
        ]
      ]
    }
  });
}

function pickApp(data) {
  for (const a of APPS) {
    if (data === 'app:' + a.id) return a;
  }
  return null;
}

async function handle(u) {
  if (u.callback_query) {
    const cb = u.callback_query;
    await tg('answerCallbackQuery', {
      callback_query_id: cb.id
    });
    if (!cb.message) return;
    const chatId = cb.message.chat.id;
    if (cb.data === 'menu') {
      await sendMenu(chatId);
      return;
    }
    if (cb.data === 'rand') {
      const i = Math.floor(
        Math.random() * APPS.length
      );
      await sendApp(chatId, APPS[i]);
      return;
    }
    const app = pickApp(cb.data);
    if (app) await sendApp(chatId, app);
    return;
  }
  const m = u.message;
  if (!m || !m.text) return;
  await sendMenu(m.chat.id);
}

export default {
  async fetch(req, env, ctx) {
    if (req.method !== 'POST') {
      return new Response('alive');
    }
    let u = null;
    try {
      u = await req.json();
    } catch (e) {
      u = null;
    }
    if (u) ctx.waitUntil(handle(u));
    return new Response('ok');
  }
};
