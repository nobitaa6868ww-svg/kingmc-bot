const mineflayer = require('mineflayer');
const { parseStatsGUI, parseOrderGUI, parseAHGUI, getLore } = require('./parsers');

let bot;
let pending = null;
let inKingSMP = false;
let reconnectTimer = null;

function createBot() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  console.log('[MC] Đang kết nối tới KingMC...');

  bot = mineflayer.createBot({
    host: process.env.MC_HOST || 'play.kingmc.vn',
    port: Number(process.env.MC_PORT || 25565),
    username: process.env.MC_USERNAME,
    password: process.env.MC_PASSWORD,
    version: process.env.MC_VERSION || '1.21.1',
    auth: process.env.MC_AUTH || 'offline',
    physicsEnabled: false
  });

  bot.on('spawn', () => {
    console.log('[MC] Đã vào server, chờ 3s...');
    inKingSMP = false;

    setTimeout(() => {
      if (bot && !bot._ended) bot.physicsEnabled = true;
    }, 3000);

    setTimeout(() => {
      bot.chat(`/dn ${process.env.MC_PASSWORD}`);
      setTimeout(() => enterKingSMP(), 3000);
    }, 3000);
  });

  bot.on('kicked', (reason) => {
    console.log('[MC] Bị server kick:', typeof reason === 'string' ? reason : JSON.stringify(reason));
  });

  // Chống AFK: nhảy ngẫu nhiên, thưa hơn
  setInterval(() => {
    if (bot && bot.entity && Math.random() < 0.3) {
      bot.setControlState('jump', true);
      setTimeout(() => bot.setControlState('jump', false), 200);
    }
  }, 90000);

  bot.on('messagestr', (msg) => {
    if (/đăng nhập thành công|gửi thành công đến sảnh/i.test(msg)) {
      console.log('[MC] Đăng nhập OK → vào HubPC');
      setTimeout(() => enterKingSMP(), 1500);
    }

    if (pending && pending.type === 'bal') {
      const m = msg.match(/(\d+)\s+có\s+(\$[\d.,]+[KMB]?)/i);
      if (m) finishPending({ player: m[1], balance: m[2] });
    }
  });

  bot.on('windowOpen', (window) => {
    const title = typeof window.title === 'string' ? window.title : JSON.stringify(window.title);

    if (!inKingSMP && /menu/i.test(title)) {
      console.log('[GUI] Mở MENU Hub → tìm KingSMP...');
      setTimeout(() => clickKingSMP(window), 300);
      return;
    }

    if (!pending) return;

    setTimeout(() => {
      let res = null;
      try {
        if (pending.type === 'stats' && /\/stats/i.test(title)) {
          res = parseStatsGUI(window, pending.player);
        } else if (pending.type === 'order' && title.toLowerCase().includes('đơn hàng')) {
          res = parseOrderGUI(window, title);
        } else if (pending.type === 'ah' && /\/AH/i.test(title)) {
          res = parseAHGUI(window, title);
        }
        bot.closeWindow(window);
        if (res) finishPending(res);
      } catch (e) {
        bot.closeWindow(window);
        finishPending({ error: e.message });
      }
    }, 350);
  });

  bot.on('end', () => {
    console.log('[MC] Mất kết nối, treo lại sau 30s...');
    inKingSMP = false;
    if (pending) {
      finishPending({ error: 'Mất kết nối tới KingMC, thử lại sau.' });
    }
    reconnectTimer = setTimeout(createBot, 30000); // 30 giây
  });

  bot.on('error', (err) => {
    console.error('[MC Error]', err.code, err.message);
  });
}

function enterKingSMP() {
  if (inKingSMP) return;
  console.log('[MC] Mở menu vào KingSMP...');

  if (bot) bot.physicsEnabled = false;

  bot.setQuickBarSlot(3);
  setTimeout(() => bot.activateItem(), 500);
  setTimeout(() => { if (!inKingSMP) bot.chat('/menu'); }, 3000);

  setTimeout(() => {
    if (!inKingSMP && bot && bot.entity) {
      console.log('[MC] Chưa vào được KingSMP, thử lại lần 2...');
      enterKingSMP();
    }
  }, 8000);
}

function clickKingSMP(window) {
  const slots = window.slots;
  let target = -1;

  for (let i = 0; i < slots.length; i++) {
    const it = slots[i];
    if (!it) continue;
    const name = (it.displayName || it.name || '').toLowerCase();
    const loreStr = getLore(it).join(' ').toLowerCase();

    if (name.includes('kingsmp') || loreStr.includes('kingsmp') || loreStr.includes('bấm vào để chơi')) {
      target = i;
      break;
    }
  }

  if (target === -1) target = 12;
  console.log(`[MC] Click KingSMP slot ${target}`);

  if (bot) bot.physicsEnabled = false;
  bot.clickWindow(target, 0, 0);

  setTimeout(() => {
    inKingSMP = true;
    if (bot && !bot._ended) bot.physicsEnabled = true;
    console.log('[MC] Đã vào KingSMP!');
  }, 3000);
}

function finishPending(data) {
  if (!pending) return;
  const { resolve } = pending;
  pending = null;
  resolve(data);
}

function requestGame(type, query) {
  return new Promise((resolve) => {
    if (!bot || !bot.entity) return resolve({ error: 'Acc treo chưa sẵn sàng.' });
    if (!inKingSMP) return resolve({ error: 'Bot chưa vào KingSMP (đang ở HubPC).' });
    if (pending) return resolve({ error: 'Bot đang xử lý lệnh khác, thử lại sau.' });

    pending = { type, player: query, resolve };

    setTimeout(() => {
      if (pending) {
        if (bot.currentWindow) bot.closeWindow(bot.currentWindow);
        pending = null;
        resolve({ error: 'Hết thời gian chờ phản hồi.' });
      }
    }, 6000);

    if (type === 'stats') bot.chat(`/stats ${query}`);
    else if (type === 'bal') bot.chat(`/bal ${query}`);
    else if (type === 'order') bot.chat(`/order ${query}`);
    else if (type === 'ah') bot.chat(`/ah ${query}`);
  });
}

function startMC() { createBot(); }
module.exports = { startMC, requestGame };
