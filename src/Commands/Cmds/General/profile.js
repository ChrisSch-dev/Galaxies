/* eslint-disable no-unused-vars */
const Command = require('../../../Structures/Command')
const {CommandInteraction, ActionRowBuilder, StringSelectMenuOptionBuilder, StringSelectMenuBuilder, AttachmentBuilder} = require('discord.js');
const {DBadges, EBadges} = require('../../../Utils/Constants');
const {SlashCommandBuilder} = require("@discordjs/builders")
const CraftImage = require('../../../Utils/CraftAccountStatusImage')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: 'profile',
      category: 'General',
      description: 'Displays the specified user profile',
      type: "slash"
    })
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addUserOption(opt => opt.setName('target').setDescription('Select a target!'))

    this.createSlash(builder);
  }

  /**
   *
   * @param {CommandInteraction} interaction
   * @returns
   */
  async execute(interaction, res, t) {
    await interaction.deferReply();

    await interaction.editReply({
      content: `${this.client.config.emotes.loading} ${t('commands:general.profile.data.fetching')}`
    })

    const SelectMenu = new StringSelectMenuBuilder()
      .setCustomId("profileSelectMenu")
      .setPlaceholder("Select Display Info")
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("General Info")
          .setValue("general")
          .setEmoji("📋"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Account Restriction Info")
          .setValue("restriction")
          .setEmoji("❌")
      )
    const ActionRow = new ActionRowBuilder().addComponents([SelectMenu])

    const str = interaction.options.getUser('target') || interaction.user;
    const av = str.avatarURL({dynamic: true}) || str.displayAvatarURL({ dynamic: true })
    const supportServer = await this.client.guilds.fetch(this.client.config.clientInfo.supportserverId).catch(() => {
    })

    let prof = await str.fetchProfile()
    if (!prof) return interaction.editReply({
      embeds: [this.client.managers.embed.error.cmdError(this.getLocal("noProf"), t)]
    })

    let userFlags;
    str.flags === null ? userFlags = [] : userFlags = str.flags.toArray()

    const badges = [];
    for (let i = 0; i < prof.badges.length; i++) badges.push(EBadges[prof.badges[i]] || prof.badges[i])

    const em = this.client.managers.embed.custom()
      .setAuthor({
        name: `${t('commands:general.profile.data.profile', {user: str.tag})} - [${this.client.util.getCurrentOffenseLevel(prof) === 4 ? t('commands:general.profile.data.bl') : t('commands:general.profile.data.wl')}]`,
        iconURL: av
      })
      .setThumbnail(av)
      .setDescription(`${prof.profile.bio || t('commands:general.profile.data.nBio')}`)
      .addFields([
        {
          name: t('commands:general.profile.data.uInfo'),
          value: `${t('commands:general.profile.data.uname')}: ${str.tag} (${str.id})\n${t('commands:general.profile.data.cOn')}: <t:${Math.round(str.createdTimestamp / 1000).toFixed()}:D>\n${t('commands:general.profile.data.accType')}: ${str.bot ? t('commands:general.profile.data.bot') : t('commands:general.profile.data.human')}`
        },
        {
          name: t('commands:general.profile.data.mInfo'),
          value: `${t('commands:general.profile.data.eBadges')}: ${badges.length ? badges.join(' ') : t('general:none')}\n${t('commands:general.profile.data.dBadges')}: ${userFlags.length ? userFlags.map(flag => DBadges.Emojis[flag]).join(" ") : t('general:none')}\n${t('commands:general.profile.data.bday')}: ${prof.profile.birthday || t('commands:general.profile.data.nBday')}\n${t('commands:general.profile.data.bfs')}: ${!supportServer ? t('commands:general.profile.data.ufd') : await supportServer.bans.fetch(str.id).catch(() => {
          }) ? t('commands:general.profile.data.ban') : t('commands:general.profile.data.nban')}`
        }
      ])
      .setColor(prof.profile.color || this.client.config.colors.main)

    const map = prof.blacklist.map(c => `**${c.id}**\n${this.getLocal('isOn')}: <t:${Math.round(c.start_date / 1000)}:F>\n${this.getLocal('weight')}: ${c.level}\n${this.getLocal('reason')}: ${c.reason}`);

    const {page, results} = this.client.util.page(map, 8);

    const banner = await CraftImage(this.client.util.getCurrentOffenseLevel(prof), interaction.user.avatarURL() || interaction.user.displayAvatarURL());
    if (!banner) return interaction.editReply({
      embeds: [this.client.managers.embed.error.cmdError(this.getLocal("errorGen"), t)]
    })
    const attachment = new AttachmentBuilder(banner, {name: "status.png"})

    const embed = this.client.managers.embed.custom()
      .setTitle(this.getLocal("wh", {user: interaction.user.username}))
      .setDescription(results[page - 1] || this.getLocal('nw'))
      .setColor(prof.profile.color || this.client.config.colors.main)
      .setImage('attachment://status.png')
      .setFooter(this.getLocal('privacy'), this.client.user.avatarURL())
      .setThumbnail(interaction.user.avatarURL())

    if (prof.profile.footer) {
      em.setFooter({text: `${prof.profile.footer}`, iconURL: av})
    }

    if (prof.profile.timestamp) {
      em.setTimestamp()
    }

    const message = await interaction.editReply({
      embeds: [em],
      components: [ActionRow],
      content: null
    })

    const collector = message.createMessageComponentCollector({
      time: 60000,
      filter: (u) => u.user.id === interaction.user.id
    })

    collector.on("collect", async(interact) => {
      const opt = interact.values[0]

      switch (opt) {
        case "general":
            await interact.update({
              embeds: [em], files: []
            })
          break;
        case "restriction":
            await interact.update({
              embeds: [embed], files: [attachment]
            })
          break;
      }
    })


    collector.on('end', (_) => {
      message.edit({ components: [] })
    })
  }
}
