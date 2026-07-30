const {SlashCommandBuilder} = require("@discordjs/builders")
const Command = require('../../../Structures/Command')
const {ActionRowBuilder} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "starboard",
      description: "Manages the Guild Starboard Configuration",
      category: "Administrator",
      userPermissions: ['ManageGuild'],
      type: 'slash',
    });
    const slash = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(sub => sub.setName("status").setDescription("Turns on/off the starboard").addBooleanOption(opt => opt.setName("status").setDescription("The status of starboard").setRequired(true)))
      .addSubcommand(sub => sub.setName("channel").setDescription("Configures the starboard channel").addChannelOption(opt => opt.setName("channel").setDescription("The channel where starred messages will go to").setRequired(true)))
      .addSubcommand(sub => sub.setName("count").setDescription("The amount of stars required for a message to be starred").addIntegerOption(opt => opt.setName("amount").setDescription("Amount of stars").setRequired(true)))
      .addSubcommand(sub => sub.setName("author").setDescription("Whether the message author's reaction should be considered.").addBooleanOption(opt => opt.setName("should").setDescription("Where the author's reaction should be considered").setRequired(true)))
      .addSubcommand(sub => sub.setName("emoji").setDescription("The starred emoji").addStringOption(opt => opt.setName("emoji").setDescription("The emoji").setRequired(true)))
      .addSubcommand(sub => sub.setName("reset").setDescription("Factory reset the starboard config"))
      .addSubcommand(sub => sub.setName("list").setDescription("List all starred messages"))
      .addSubcommand(sub => sub.setName("settings").setDescription("Display the starboard settings."))

    this.createSlash(slash);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();

    const sub = interaction.options.getSubcommand();
    let updateOption = res.starboard;

    if (sub === 'status') {
      updateOption.status = interaction.options.getBoolean("status")
    } else if (sub === 'channel') {
      updateOption.channel = interaction.options.getChannel("channel").id;
    } else if (sub === 'count') {
      updateOption.amount = interaction.options.getInteger("amount")
    } else if (sub === 'emoji') {
      const emojiInputs = interaction.options.getString("emoji");
      const valid = emojiInputs.match(/<a?:[a-zA-Z0-9_-]+:[0-9]+>/g) || [emojiInputs];

      const emoji = this.client.util.parseEmoji(valid[0]);

      if (!emoji.name || (emoji.id && !interaction.guild.emojis.cache.get(emoji.id))) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("invalidEmoji"), t)]
      });

      updateOption.emoji = emoji.id || emoji.name;
    } else if (sub === 'author') {
      updateOption.countOp = interaction.options.getBoolean("should");
    } else if (sub === 'reset') {
      updateOption = {
        status: false,
        amount: 5,
        emoji: "⭐",
        countOp: false,
        channel: null
      }
    } else if (sub === 'list') {
      const findAll = await this.client.managers.database.models.starboard.models.findAll({
        where: {
          guildid: interaction.guild.id
        }
      })

      if (!findAll.length) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noSM"), t)]
      });

      const mapping = findAll.map(s => `**${s.sourceid}**\n\n**${this.getLocal("chan")}:** <#${s.channelid}>\n**${this.getLocal("sid")}:** ${s.starboardmessage}\n**${this.getLocal("sc")}:** ${s.stars}`);
      const {results, page, pages} = this.client.util.page(mapping, 5, '\n\n');

      const embed = this.client.managers.embed.embed(interaction)
        .setTitle(this.getLocal("sm"))
        .setDescription(results[page - 1] || this.getLocal("nd"))

      const row = new ActionRowBuilder().addComponents(require('../../../Utils/getComponent').pagination);

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [row]
      });

      return await this.client.util.ButtonInteraction(interaction, msg, embed, results, page, pages)
    } else if (sub === "settings") {
      const fetchEmoji = res.starboard.emoji.length > 1 ? interaction.guild.emojis.cache.get(res.starboard.emoji)?.toString() : res.starboard.emoji;

      return interaction.editReply({
        embeds: [
          this.client.managers.embed.embed(interaction)
            .addFields([
              {
                name: this.getLocal("status"),
                value: res.starboard.status ? this.getLocal("ena") : this.getLocal("disabled"),
                inline: true
              },
              {
                name: this.getLocal("aReq"),
                value: String(res.starboard.amount),
                inline: true
              },
              {
                name: this.getLocal("emoji"),
                value: fetchEmoji,
                inline: true
              },
              {
                name: this.getLocal("cop"),
                value: res.starboard.countOp ? this.getLocal("yes") : this.getLocal("no"),
                inline: true
              },
              {
                name: this.getLocal("starChan"),
                value: `<#${res.starboard.channel}>`,
                inline: true,
              }
            ])
        ]
      })
    }

    await interaction.guild.updateConfig({
      starboard: updateOption
    });

    return interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal("success"))]
    })

  }
}