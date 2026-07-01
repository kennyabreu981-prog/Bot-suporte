const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionsBitField,
  Events
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

/* =========================
   CONFIG
========================= */
const CONFIG = {
  STAFF_ROLE_ID: "1519169498714996888",
  SUPERVISOR_ROLE_ID: "1513769139611766804",
  PAINEL_CHANNEL_ID: "1521173621496610836",
  LINK_ADM: "https://tally.so/r/ZjgKNa",
  COOLDOWN: 10000
};

/* =========================
   STORAGE
========================= */
const cooldown = new Map();
const ticketOwner = new Map();
const ticketClaim = new Map();

/* =========================
   UTILS
========================= */
function isStaff(member) {
  return member.roles.cache.has(CONFIG.STAFF_ROLE_ID);
}

function isSupervisor(member) {
  return member.roles.cache.has(CONFIG.SUPERVISOR_ROLE_ID);
}

function antiSpam(userId) {
  const last = cooldown.get(userId);
  if (last && Date.now() - last < CONFIG.COOLDOWN) return false;
  cooldown.set(userId, Date.now());
  return true;
}

/* =========================
   PAINEL PRINCIPAL
========================= */
client.once(Events.ClientReady, async (c) => {
  console.log(`🤖 Logado como ${c.user.tag}`);

  const channel = await c.channels.fetch(CONFIG.PAINEL_CHANNEL_ID);

  const embed = new EmbedBuilder()
    .setTitle("🎫 SUPORTE OFICIAL • NOVA ERA 7")
    .setDescription(
      "👋 **BEM-VINDO AO SISTEMA DE SUPORTE DA NOVA ERA 7**\n\n" +
      "📌 Selecione uma opção abaixo para abrir seu ticket.\n\n" +
      "━━━━━━━━━━━━━━━━━━━━━━\n" +
      "⚡ Atendimento rápido e organizado\n" +
      "💙 Equipe da Nova Era sempre ativa para te ajudar"
    )
    .setColor("Blue")
    .setImage("attachment://suporte.png");

  const menu = new StringSelectMenuBuilder()
    .setCustomId("ticket_select")
    .setPlaceholder("📌 Abrir ticket na Nova Era 7")
    .addOptions(
      { label: "❓ Ajuda", value: "ajuda" },
      { label: "🚨 Denúncia", value: "denuncia" },
      { label: "👑 ADM", value: "adm" }
    );

  await channel.send({
    embeds: [embed],
    files: ["./suporte.png"],
    components: [new ActionRowBuilder().addComponents(menu)]
  });
});

/* =========================
   CRIAR TICKET
========================= */
async function criarTicket(interaction, tipo) {
  const { guild, user } = interaction;

  if (!antiSpam(user.id)) {
    return interaction.reply({
      content: "⏳ Aguarde antes de abrir outro ticket na Nova Era 7.",
      ephemeral: true
    });
  }

  const channel = await guild.channels.create({
    name: `ticket-${tipo}-${user.username}`.toLowerCase(),
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
      {
        id: user.id,
        allow: [
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages
        ]
      },
      {
        id: CONFIG.STAFF_ROLE_ID,
        allow: [
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages
        ]
      }
    ]
  });

  ticketOwner.set(channel.id, user.id);

  const embed = new EmbedBuilder()
    .setTitle("🎫 TICKET ABERTO • NOVA ERA 7")
    .setDescription(
      `👤 ${user}\n\n` +
      "🟡 Status: Aguardando atendimento da equipe Nova Era 7"
    )
    .setColor("Blue");

  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("call_staff")
      .setLabel("🚨 Chamar Staff")
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId("staff_panel")
      .setLabel("📋 Painel Staff")
      .setStyle(ButtonStyle.Primary)
  );

  await channel.send({ embeds: [embed], components: [buttons] });

  return interaction.reply({
    content: `✅ Ticket criado com sucesso na Nova Era 7: ${channel}`,
    ephemeral: true
  });
}

/* =========================
   INTERAÇÕES
========================= */
client.on(Events.InteractionCreate, async (interaction) => {

  const member = interaction.member;
  const channel = interaction.channel;

  if (interaction.isStringSelectMenu()) {
    if (interaction.customId === "ticket_select") {
      return criarTicket(interaction, interaction.values[0]);
    }
  }

  if (!interaction.isButton()) return;

  /* CHAMAR STAFF */
  if (interaction.customId === "call_staff") {

    const owner = ticketOwner.get(channel.id);

    if (interaction.user.id !== owner) {
      return interaction.reply({
        content: "❌ Apenas o criador do ticket pode chamar a staff da Nova Era 7.",
        ephemeral: true
      });
    }

    return interaction.reply({
      content: `<@&${CONFIG.STAFF_ROLE_ID}>`,
      embeds: [
        new EmbedBuilder()
          .setTitle("🚨 CHAMADO DE SUPORTE • NOVA ERA 7")
          .setDescription(`${interaction.user} solicitou atendimento da equipe.`)
          .setColor("Red")
      ]
    });
  }

  /* PAINEL STAFF */
  if (interaction.customId === "staff_panel") {

    if (!isStaff(member)) {
      return interaction.reply({
        content: "❌ Apenas a equipe Nova Era 7 pode usar isso.",
        ephemeral: true
      });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("claim").setLabel("👮 Assumir").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("transfer").setLabel("🔁 Transferir").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("send_link").setLabel("🔗 Link ADM").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("delete_ticket").setLabel("🧹 Apagar Ticket").setStyle(ButtonStyle.Danger)
    );

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle("👮 PAINEL STAFF • NOVA ERA 7")
          .setDescription("Gerenciamento oficial de tickets")
          .setColor("Purple")
      ],
      components: [row],
      ephemeral: true
    });
  }

  if (!isStaff(member)) return;

  /* CLAIM */
  if (interaction.customId === "claim") {

    ticketClaim.set(channel.id, interaction.user.id);

    await channel.setName(`👮-${interaction.user.username}`);

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle("🔒 TICKET ASSUMIDO • NOVA ERA 7")
          .setDescription(`👮 ${interaction.user} assumiu o atendimento`)
          .setColor("Green")
      ]
    });
  }

  /* LINK ADM */
  if (interaction.customId === "send_link") {

    await channel.send(`🔗 Link oficial ADM Nova Era 7: ${CONFIG.LINK_ADM}`);

    return interaction.reply({
      content: "📨 Link enviado no ticket.",
      ephemeral: true
    });
  }

  /* DELETE */
  if (interaction.customId === "delete_ticket") {

    const confirm = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("confirm_delete")
        .setLabel("SIM, ENCERRAR TICKET")
        .setStyle(ButtonStyle.Danger)
    );

    return interaction.reply({
      content: "⚠️ Confirma o encerramento do ticket da Nova Era 7?",
      components: [confirm],
      ephemeral: true
    });
  }

  if (interaction.customId === "confirm_delete") {

    await interaction.reply({
      content: "🧹 Encerrando ticket da Nova Era 7...",
      ephemeral: true
    });

    setTimeout(() => {
      channel.delete().catch(() => {});
    }, 2000);
  }
});

client.login(process.env.TOKEN);
