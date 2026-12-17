const express = require('express');
const {
  Client, GatewayIntentBits, REST, Routes,
  SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle
} = require('discord.js');
const { startMC, requestGame } = require('./mcBot');
const { buildStatsEmbed, buildBalEmbed, buildOrderEmbed, buildAHEmbed } = require('./embedBuilder');

// ---- Express giữ Render không ngủ ----
const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('KingMC Bot đang chạy!'));
app.listen(PORT, () => console.log(`[HTTP] Listening on ${PORT}`));

// ---- Discord Bot ----
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const commands = [
  new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Kiểm tra stats (chỉ số) của một người chơi trên KingMC')
    .addStringOption(o => o.setName('player').setDescription('Tên người chơi').setRequired(true)),

  new SlashCommandBuilder()
    .setName('bal')
    .setDescription('Kiểm tra số dư (balance) của một người chơi trên KingMC')
    .addStringOption(o => o.setName('player').setDescription('Tên người chơi').setRequired(true)),

  new SlashCommandBuilder()
    .setName('order')
    .setDescription('Kiểm tra danh sách đơn hàng (order) của một item trên KingMC')
    .addStringOption(o => o.setName('item').setDescription('Tên item (vd: spr, tnt)').setRequired(true)),

  new SlashCommandBuilder()
    .setName('ah')
    .setDescription('Kiểm tra giá vật phẩm trên Chợ Đấu Giá (AH) KingMC')
    .addStringOption(o => o.setName('item').setDescription('Tên item').setRequired(true))
].map(c => c.toJSON());

// Cooldown chống spam (5 giây/người)
const cooldowns = new Map();

client.once('ready', async () => {
  console.log(`[Discord] Đã đăng nhập: ${client.user.tag}`);
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  // ĐĂNG KÝ GLOBAL → dùng cho mọi server Discord bot được mời vào
  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID),
    { body: commands }
  );
  console.log('[Discord] Đã đăng ký Slash Commands toàn cầu (multi-guild)!');
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  // Cooldown
  const uid = interaction.user.id;
  const now = Date.now();
  const last = cooldowns.get(uid) || 0;
  if (now - last < 5000) {
    return interaction.reply({
      content: `⏳ Chờ ${Math.ceil((5000 - (now - last)) / 1000)} giây rồi thử lại nhé!`,
      ephemeral: true
    });
  }
  cooldowns.set(uid, now);

  await interaction.deferReply();
  const name = interaction.commandName;

  if (name === 'stats' || name === 'bal') {
    const player = interaction.options.getString('player');
    const res = await requestGame(name, player);
    if (res.error) return interaction.editReply(`❌ ${res.error}`);
    const embed = name === 'stats' ? buildStatsEmbed(res) : buildBalEmbed(res);
    return interaction.editReply({ embeds: [embed] });
  }

  if (name === 'order' || name === 'ah') {
    const item = interaction.options.getString('item');
    const res = await requestGame(name, item);
    if (res.error) return interaction.editReply(`❌ ${res.error}`);

    const embed = name === 'order'
      ? buildOrderEmbed(res, item)
      : buildAHEmbed(res, item);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('prev').setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(res.page <= 1),
      new ButtonBuilder().setCustomId('pageinfo').setLabel(`${res.page}/${res.totalPages}`).setStyle(ButtonStyle.Primary).setDisabled(true),
      new ButtonBuilder().setCustomId('next').setLabel('▶').setStyle(ButtonStyle.Secondary).setDisabled(res.page >= res.totalPages)
    );

    return interaction.editReply({ embeds: [embed], components: [row] });
  }
});

startMC();
client.login(process.env.DISCORD_TOKEN);