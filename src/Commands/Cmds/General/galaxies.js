const Command = require('../../../Structures/Command')
const {SlashCommandBuilder} = require('@discordjs/builders')
const {stripIndent} = require("common-tags");
const Constants = require("../../../Utils/Constants");
const {MiscEmojis} = Constants;
const os = require('os')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "galaxies",
      description: "Info about me",
      category: "General",
      type: 'slash'
    });
    const Builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(cmd => cmd.setName("about").setDescription("About Us."))
      .addSubcommand(cmd => cmd.setName("badge").setDescription("Galaxies Badge."))
      .addSubcommand(cmd => cmd.setName("upvote").setDescription("Vote for us."))
      .addSubcommand(cmd => cmd.setName("changelogs").setDescription("The latest changes on Galaxies"))
      .addSubcommand(cmd => cmd.setName("terms").setDescription("Our Terms and Conditions and Privacy Policies"))
      .addSubcommand(cmd => cmd.setName("stats").setDescription("Displays the bot statistic"))
      .addSubcommand(cmd => cmd.setName("invite").setDescription("Sends the link to invite the bot."))
      .addSubcommand(cmd => cmd.setName("guilds").setDescription("Displays the amount of guilds that Galaxies is in"))
      .addSubcommand(cmd => cmd.setName("ping").setDescription("Shows the bot's Latency & Connection"))

    this.createSlash(Builder)
  }

  async execute(interaction, res, t) {
    const sub = interaction.options.getSubcommand()
    const embed = this.client.managers.embed.custom()

    if (sub === "stats") {
      await interaction.deferReply()

      const info = await this.client.util.getInfo()
      const DiscordApi = await this.client.util.request("https://discord.com/api/v10/application-directory-static/applications/814441758037377045?locale=en-US")

      const {popular_application_commands} = DiscordApi.directory_entry;
      const items = [];

      for (const x of popular_application_commands) items.push(`</${!x.options ? x.name : x.options[0].type === 2 ? `${x.name} ${x.options[0].name} ${x.options[0].options[0].name}` : x.options[0].type === 1 ? `${x.name} ${x.options[0].name}` : x.name}:${x.id}>`)

      const statsEmbed = this.client.managers.embed.custom()
        .setTitle(t('commands:general.stats.data.title'))
        .setDescription(t('commands:general.stats.data.description'))
        .setColor(this.client.config.colors.default)
        .setThumbnail(this.client.user.avatarURL())
        .addFields([
          {
            name: t('commands:general.stats.data.general'),
            value: `${MiscEmojis.RAM} | **${t('commands:general.stats.data.memory')}:** ${this.client.util.formatBytes(process.memoryUsage().heapUsed)} / ${this.client.util.formatBytes(os.totalmem())}\n👥 | **${t('commands:general.stats.data.uc')}:** ${info.members}\n🏠 | **${t('commands:general.stats.data.gc')}:** ${info.guilds}\n${MiscEmojis.Policy} | **${t('commands:general.stats.data.cc')}:** ${this.client.commands.size}\n${this.check(this.client.ws.ping)} | **${t("commands:general.stats.data.cp")}:** ${Math.round(this.client.ws.ping)}ms`,
            inline: true
          },
          {
            name: t('commands:general.stats.data.system'),
            value: `${MiscEmojis.System} | **${t('commands:general.stats.data.pt')}:** ${process.platform}\n${MiscEmojis.Files} | **${t("commands:general.stats.data.arch")}:** \`${process.arch}\`\n${MiscEmojis.Version} | **${t('commands:general.stats.data.version')}:** v${this.client.version}\n${MiscEmojis.Terminal} | **${t('commands:general.stats.data.njs')}:** ${process.version}\n${MiscEmojis.Library} | **${t('commands:general.stats.data.djs')}:** ${require('discord.js').version}`,
            inline: true
          },
          {
            // eslint-disable-next-line no-irregular-whitespace
            name: `• __${t('commands:general.stats.data.popCmds')}__`,
            value: !items.length ? t('commands:general.stats.data.noDat') : items.join(' | ')
          }
        ])

      await interaction.editReply({
        embeds: [statsEmbed]
      })
    } else if (sub === 'about') {
      embed
        .setAuthor({
          name: t("commands:general.galaxies.data.aboutus.title"),
          iconURL: this.client.user.avatarURL(),
        })
        .setColor(this.client.config.colors.green)
        .setDescription(
          stripIndent(t("commands:general.galaxies.data.aboutus.description")),
        );

      return interaction.reply({
        embeds: [embed],
      });
    } else if (sub === 'badge') {
      embed
        .setAuthor({
          name: t("commands:general.galaxies.data.badgeinfo.title"),
          iconURL: this.client.user.avatarURL(),
        })
        .setColor(this.client.config.colors.green)
        .addFields([
          {
            name: `${Constants.EBadges.Developer} ${t("commands:general.galaxies.data.badgeinfo.dev")}`,
            value: t("commands:general.galaxies.data.badgeinfo.devExp"),
          },
          {
            name: `${Constants.EBadges.Contributor} ${t("commands:general.galaxies.data.badgeinfo.contri")}`,
            value: t("commands:general.galaxies.data.badgeinfo.contriExp"),
          },
          {
            name: `${Constants.EBadges.Staff} ${t("commands:general.galaxies.data.badgeinfo.staff")}`,
            value: t("commands:general.galaxies.data.badgeinfo.staffExp"),
          },
          {
            name: `${Constants.EBadges.Partnership} ${t("commands:general.galaxies.data.badgeinfo.partnership")}`,
            value: t("commands:general.galaxies.data.badgeinfo.partnershipExp"),
          },
          {
            name: `${Constants.EBadges.Premium} ${t("commands:general.galaxies.data.badgeinfo.premium")}`,
            value: t("commands:general.galaxies.data.badgeinfo.premiumExp"),
          },
        ]);

      return interaction.reply({
        embeds: [embed],
      });
    } else if (sub === 'upvote') {
      return interaction.reply({
        content: t("commands:general.galaxies.data.upvote.upvoteMsg"),
      });
    } else if (sub === 'changelogs') {
      embed
        .setAuthor({
          name: `${t("commands:general.galaxies.data.changelogs.title")} ${this.client.version}`,
          iconURL: this.client.user.avatarURL(),
        })
        .setColor(this.client.config.colors.green)
        .splitFields(
          stripIndent(`
            # Version 5.0.0 Changes/Fixes

            # New Features / Refactorization
            - automate Premium Service Subscription Handling;
            - reintroduce Premium Subscription Service;
            - merged \`discorddate\`, \`randompw\` into \`info\` command;
            - merged \`aboutus\`, \`badgeinfo\`, \`changelogs\`, \`tos\`, \`upvote\` into new \`galaxies\` command;
            - added "Obtain Description/Content" Button for Custom Command Edit/Creation Interactive Menu;
            - merged \`settings\` command into \`setmuterole\`, \`commands\`, \`categories\` and \`greet\` in accordance to utility
            
            # Bug Fixes
            - fixed an issue where bot commands can be used in direct message between the bot;
            - fixed an issue where Custom Commands created would be unexecutable on various occasions;
            - fixed an issue where under certain circumstances \`guildwarning\`, \`profile\` and \`profilewarning\` commands would return an error;
            - fixed an issue where Embed Custom Commands would have their descriptions emptied
            - fixed an issue where Custom Commands Structure would differ, leading to inconsistencies and errors;
            - fixed an issue where Custom Commands would incorrectly save response data
            
            # Dev Changes
            - general code optimizations
        `),
        )
        .setFooter({
          text: "Updated on: 10th May, 2025",
          iconURL: this.client.user.avatarURL(),
        })
        .setTimestamp();

      return interaction.reply({
        embeds: [embed],
      });
    } else if (sub === 'terms') {
      embed
        .setColor(this.client.config.colors.green)
        .setTitle("Galaxies Terms")
        .setDescription(stripIndent(`
        ${t("commands:general.galaxies.data.tos.tos")}
        ${t("commands:general.galaxies.data.tos.privacy")}
        `))

      return interaction.reply({
        embeds: [embed]
      })
    } else if (sub === "invite") {
      const info = await this.client.util.getInfo()

      embed
        .setAuthor(t('commands:general.invite.data.title'), this.client.user.avatarURL())
        .setDescription(t('commands:general.invite.data.description', {amount: String(info.guilds)}))
        .setColor(this.client.config.colors.default)
        .setThumbnail(this.client.user.avatarURL())
        .addFields([
          {
            name: `${Constants.CategoryEmojis.General} ${t('commands:general.invite.data.reqPerm')}`,
            value: `[${t('general:cm')}](${this.client.config.invites.normal})`,
            inline: true
          },
          {
            name: `${Constants.CategoryEmojis.Administrator} ${t('commands:general.invite.data.adminPerm')}`,
            value: `[${t('general:cm')}](${this.client.config.invites.admin})`,
            inline: true
          }
        ])

      return interaction.reply({
        embeds: [embed]
      })
    } else if (sub === "guilds") {
      await interaction.deferReply()

      const info = await this.client.util.getInfo()

      embed
        .setAuthor({name: t('commands:general.guilds.data.title'), iconURL: this.client.user.avatarURL()})
        .setThumbnail(this.client.user.avatarURL())
        .setDescription(t('commands:general.guilds.data.description', {
          guilds: String(info.guilds),
          user: String(info.members)
        }))
        .addFields([
          {
            name: t('commands:general.guilds.data.guilds'),
            value: `${info.guilds}`,
            inline: true,
          },
          {
            name: t('commands:general.guilds.data.uc'),
            value: `${info.members}`,
            inline: true
          }
        ])
        .setColor(this.client.config.colors.default)

      return interaction.editReply({
        embeds: [embed]
      })
    } else if (sub === "ping") {
      const start = Date.now();
      await interaction.reply(
        `${this.client.config.emotes.loading} **Pinging...**`,
      );
      const now = Date.now();

      const start2 = Date.now();
      await this.client.managers.database.models.global.fetch('global');
      const now2 = Date.now();

      const responseTime = now - start;
      const dbTime = now2 - start2;

      const client = this.client.ws.ping;

      await interaction.editReply({
        embeds: [
          embed
            .setAuthor({
              name: "Pong!",
              iconURL: this.client.user.avatarURL({dynamic: true}),
            })
            .setDescription(
              stripIndent(`
            **${t("commands:general.ping.data.clusterNo")}:** ${Constants.Processes.Clusters[this.client.cluster.id]} (ID: ${this.client.cluster.id})
            **${t("commands:general.ping.data.shardNo")}:** ${Constants.Processes.Shards[interaction.guild.shardId]} (ID: ${interaction.guild.shardId})
            **${t("commands:general.ping.data.clientLan")}:** ${this.check(client)} \`${Math.round(client)}ms\`
            **${t("commands:general.ping.data.apiLan")}:** ${this.check(responseTime)} \`${responseTime}ms\`
            **${t("commands:general.ping.data.tpsLan")}:** ${Constants.MiscEmojis.Stable} \`${(this.getTps())}\`
            **${t("commands:general.ping.data.dataLan")}:** ${this.check(dbTime)} \`${dbTime}ms\``),
            )
            .setColor(this.client.config.colors.default)
            .setFooter({
              text: this.client.user.tag,
              iconURL: this.client.user.avatarURL(),
            })
            .setTimestamp(),
        ],
        content: `${this.client.config.emotes.success} Pinged!`,
      });
    }
  }

  check(provider) {
    return provider <= 150 ? Constants.MiscEmojis.Stable : provider > 150 && provider <= 350 ? Constants.MiscEmojis.Average : Constants.MiscEmojis.Poor
  }

  getTps() {
    let tps = 0;
    const s = Date.now();
    while (Date.now() - s <= 1) tps++;
    return Number(tps * 1000).toLocaleString();
  }
}
