const Command = require('@structures/Command')
const {SlashCommandBuilder} = require("@discordjs/builders")
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: 'setratelimit',
      category: 'Moderation',
      description: "Sets the slowmode for the current channel",
      userPermissions: ['ManageChannels'],
      botPermissions: ['ManageChannels'],
      type: "slash"
    })
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addIntegerOption(opt => opt.setName('seconds').setDescription('Sets the slowmode second').setRequired(true))
      .addBooleanOption(opt => opt.setName('silent').setDescription('Whether to conduct this action silently').setRequired(false))
      
    this.createSlash(builder)
  }

  async execute(interaction, res, t) {
    const str = interaction.options.getInteger('seconds');

    await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

    const channel = interaction.guild.channels.cache.get(interaction.channelId);

    if (str < 0 || str > 21600) return this.client.util.safeReply(interaction, {
      embeds: [this.client.managers.embed.error.cmdError(t('commands:moderation.setratelimit.data.invalidInput'), t)],
    })

    await channel.setRateLimitPerUser(str)

    const reply = this.client.managers.embed.custom()
      .setAuthor({
        name: t('commands:moderation.setretelimit.data.title'),
        iconURL: interaction.guild.iconURL({dynamic: true})
      })
      .setDescription(`${str === 0 ? t('commands:moderation.setratelimit.data.smRemoved', {name: channel.name}) : t('commands:moderation.setratelimit.data.smAdded', {
        amount: String(str),
        channel: channel.name
      })}`, interaction.guild.iconURL({
        dynamic: true
      }))
      .setColor(this.client.config.colors.default)

    interaction.editReply({
      embeds: [reply]
    })
  }
}