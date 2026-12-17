function stripColor(str) {
  return String(str).replace(/§[0-9a-fk-or]/gi, '');
}

function extractText(component) {
  if (!component) return '';
  if (typeof component === 'string') return stripColor(component);
  if (component.text) return stripColor(component.text);
  if (Array.isArray(component)) return component.map(extractText).join('');
  if (component.extra) return component.extra.map(extractText).join('');
  if (component.value && typeof component.value === 'string') return stripColor(component.value);
  return '';
}

function getLore(item) {
  if (!item) return [];
  const rawLore =
    item.customLore ||
    item.nbt?.value?.display?.value?.Lore?.value?.value ||
    [];

  return rawLore.map(line => {
    if (typeof line === 'string') {
      try { return extractText(JSON.parse(line)).trim(); }
      catch { return stripColor(line).trim(); }
    }
    return extractText(line).trim();
  }).filter(Boolean);
}

function getItemName(item) {
  if (!item) return '';
  const nbtName = item.nbt?.value?.display?.value?.Name?.value;
  if (nbtName) {
    try { return extractText(JSON.parse(nbtName)); }
    catch { return stripColor(nbtName); }
  }
  return stripColor(item.displayName || item.name || '');
}

function parseStatsGUI(window, playerName) {
  const slots = window.slots;
  const fields = [
    { slot: 0,  emoji: '💵', label: 'MONEY' },
    { slot: 1,  emoji: '🔮', label: 'SHARDS' },
    { slot: 2,  emoji: '⚔️', label: 'KILLS' },
    { slot: 3,  emoji: '💀', label: 'DEATHS' },
    { slot: 4,  emoji: '🕒', label: 'PLAYED' },
    { slot: 5,  emoji: '🟫', label: 'BLOCKS PLACED' },
    { slot: 6,  emoji: '⛏️', label: 'BLOCKS MINED' },
    { slot: 7,  emoji: '👾', label: 'MOB KILLS' },
    { slot: 8,  emoji: '🛒', label: 'SHOP BUY TOTAL' },
    { slot: 9,  emoji: '💰', label: 'SHOP SELL TOTAL' },
    { slot: 10, emoji: '🐴', label: 'ANIMALS BREED' }
  ];

  const stats = [];
  for (const f of fields) {
    const item = slots[f.slot];
    let value = '0';
    if (item) {
      const lore = getLore(item);
      const valLine = lore.find(l => /\d/.test(l));
      if (valLine) {
        const m = valLine.match(/(?:Giá trị|Value|Số dư)?[:\s]*([\d.,]+[KMBkmb]?|\d+w\s*\d+d\s*\d+h|\d+w\s*\d+d|\d+[dh])/);
        value = m ? m[1].trim() : valLine;
      } else if (item.count && item.count > 1) {
        value = String(item.count);
      }
    }
    stats.push({ ...f, value });
  }
  return { player: playerName, stats };
}

function parseOrderGUI(window, title) {
  const slots = window.slots;
  const items = [];
  const pageMatch = title.match(/\((\d+)\/(\d+)\)/);
  const page = pageMatch ? Number(pageMatch[1]) : 1;
  const totalPages = pageMatch ? Number(pageMatch[2]) : 1;

  for (let i = 0; i < 45; i++) {
    const item = slots[i];
    if (!item) continue;
    const name = getItemName(item);
    if (!name || !name.startsWith('#')) continue;

    const lore = getLore(item).join('\n');
    const priceM = lore.match(/Giá[:\s]+([\d.,KMBkmb]+)/i);
    const buyerM = lore.match(/Người mua[:\s]+([^|\n]+)/i);
    const progressM = lore.match(/Đã giao[:\s]+([\d\/]+)/i);

    items.push({
      name: name.trim(),
      price: priceM ? priceM[1].trim() : '?',
      buyer: buyerM ? buyerM[1].trim() : '?',
      progress: progressM ? progressM[1].trim() : '?'
    });
  }
  return { page, totalPages, items };
}

function parseAHGUI(window, title) {
  const slots = window.slots;
  const items = [];
  const pageMatch = title.match(/\((\d+)\/(\d+)\)/);
  const page = pageMatch ? Number(pageMatch[1]) : 1;
  const totalPages = pageMatch ? Number(pageMatch[2]) : 1;

  for (let i = 0; i < 45; i++) {
    const item = slots[i];
    if (!item) continue;
    const name = getItemName(item);
    const lore = getLore(item);
    if (!lore.length) continue;

    const loreStr = lore.join('\n');
    const priceM = loreStr.match(/Giá[:\s]+([\d.,KMBkmb]+)/i);
    const sellerM = loreStr.match(/(?:Người bán|Bán bởi)[:\s]+([^|\n]+)/i);
    if (!priceM && !sellerM) continue;

    items.push({
      name: name.trim(),
      amount: item.count || 1,
      price: priceM ? priceM[1].trim() : '?',
      seller: sellerM ? sellerM[1].trim() : '?'
    });
  }
  return { page, totalPages, items };
}

module.exports = { parseStatsGUI, parseOrderGUI, parseAHGUI, getLore, getItemName };
