const { EmbedBuilder } = require('discord.js');

function nowFooter() {
  const now = new Date();
  const time = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  const date = now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
  return `CheckStatsKingMC - Thiết kế bởi BinhLH • ${time} ${date}`;
}

function buildStatsEmbed({ player, stats }) {
  const lines = stats.map(s => `${s.emoji} **${s.label}** | \`${s.value}\``);
  return new EmbedBuilder()
    .setColor(0x2b2d31)
    .setAuthor({ name: `✨ Stats: ${player} ✨` })
    .setThumbnail(`https://mc-heads.net/avatar/${encodeURIComponent(player)}/100`)
    .setDescription(lines.join('\n'))
    .setFooter({ text: nowFooter() });
}

function buildBalEmbed({ player, balance }) {
  return new EmbedBuilder()
    .setColor(0x2b2d31)
    .setDescription(`✨ **Balance: ${player}** ✨\n\n💵 **SỐ DƯ:** \`${balance}\``)
    .setThumbnail(`https://mc-heads.net/avatar/${encodeURIComponent(player)}/100`)
    .setFooter({ text: nowFooter() });
}

function buildOrderEmbed({ page, totalPages, items }, query) {
  const lines = items.length
    ? items.map(it => `🧱 **${it.name}** | Giá: \`${it.price}\`\n└ Người mua: \`${it.buyer}\` | Đã giao: \`${it.progress}\``)
    : ['Không có đơn hàng nào.'];
  return new EmbedBuilder()
    .setColor(0x2b2d31)
    .setAuthor({ name: `📦 Danh sách Order: ${query} (Trang ${page}/${totalPages})` })
    .setDescription(lines.join('\n'))
    .setFooter({ text: nowFooter() });
}

function buildAHEmbed({ page, totalPages, items }, query) {
  const lines = items.length
    ? items.map(it => `🛒 **${it.name}** (x${it.amount}) | Giá: \`${it.price}\`\n└ Người bán: \`${it.seller}\``)
    : ['Không có vật phẩm nào trên AH.'];
  return new EmbedBuilder()
    .setColor(0x2b2d31)
    .setAuthor({ name: `⚖️ Chợ Đấu Giá (AH): ${query} (Trang ${page}/${totalPages})` })
    .setDescription(lines.join('\n'))
    .setFooter({ text: nowFooter() });
}

module.exports = { buildStatsEmbed, buildBalEmbed, buildOrderEmbed, buildAHEmbed };
