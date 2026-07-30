const {SlashCommandBuilder} = require('@discordjs/builders')
const {stripIndent} = require('common-tags')
const {
  SnowflakeUtil,
  AttachmentBuilder,
  MessageFlags,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  Guild,
  User,
} = require('discord.js')
const {ChannelType, GuildExplicitContentFilter, GuildVerificationLevel} = require('discord-api-types/v10')
const Command = require('@structures/Command')
const moment = require('moment')
const Constants = require('../../../Utils/Constants')
const Canvas = require('canvas')
const Color = require('color');
const searchNpmRegistry = require('../../../Utils/searchNpmRegistry')
const {avatar} = require("../../../Utils/getComponent");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "info", description: "Get info on different things", type: "slash", category: "Utility"
    })
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand(opt => opt.setName('server').setDescription('Get information on the current server'))
      .addSubcommand(opt => opt.setName('user').setDescription('Get information on a specified user')
        .addUserOption(option => option.setName('target').setDescription('Select a user!').setRequired(false)))
      .addSubcommand(opt => opt.setName('channel').setDescription('Get information on a specified channel')
        .addChannelOption(opt => opt.setName('channel').setDescription('Insert a channel').setRequired(false)))
      .addSubcommand(opt => opt.setName('role').setDescription('Get information on a specified role')
        .addRoleOption(opt => opt.setName('role').setDescription('Insert a role').setRequired(true)))
      .addSubcommand(opt => opt.setName('discordstatus').setDescription(`Display's Discord current status`))
      .addSubcommand(opt => opt.setName('worldclock').setDescription('Shows the current timing/timezone of different countries and the current year data'))
      .addSubcommand(opt => opt.setName('snowflake').setDescription('Find the difference (in seconds) between 2 message ids')
        .addStringOption(opt => opt.setName('id').setRequired(true).setDescription(`The id of a message`))
        .addStringOption(opt => opt.setName('id2').setRequired(true).setDescription(`The id of a message`)))
      .addSubcommand(opt => opt.setName('bmi').setDescription('Calculates your BMI (Body Mass Index)')
        .addStringOption(opt => opt.setName('weight').setDescription("Your weight in kilograms").setRequired(true))
        .addStringOption(opt => opt.setName('height').setDescription("Your height in meters").setRequired(true)))
      .addSubcommand(opt => opt.setName('npm').setDescription('Search NPM Packages on the NPM Registry')
        .addStringOption(opt => opt.setName('package').setDescription('Package Name').setRequired(true)))
      .addSubcommand(opt => opt.setName('color').setDescription('Generates a color or define a given color')
        .addStringOption(option => option.setName('color').setDescription('Hex Code').setRequired(false)))
      .addSubcommand(opt => opt.setName("randompassword").setDescription("Generates a random password."))
      .addSubcommand(opt => opt.setName('github-users')
        .setDescription('Finds the specified user on github')
        .addStringOption(opt => opt.setName('query').setDescription('User Query to search for').setRequired(true)))
      .addSubcommand(opt => opt.setName('github-repository')
        .setDescription('Finds the specified repository on github')
        .addStringOption(opt => opt.setName('query').setDescription('Repository Query to search for').setRequired(true)))

    this.createSlash(builder);

    this.locked = avatar.locked
    this.normal = avatar.normal
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();

    const sub = interaction.options.getSubcommand();
    const embed = this.client.managers.embed.custom()

    if (sub === 'server' || sub === 'user') {
      const infoDisplayMenu = new StringSelectMenuBuilder()
        .setCustomId("infoChange")
        .setPlaceholder("Select Info Mode")
        .addOptions(new StringSelectMenuOptionBuilder()
          .setLabel(`${sub === "server" ? "Server" : "User"} Info`)
          .setValue(`${sub === 'server' ? "serverinfo" : "userinfo"}`)
          .setEmoji("📋"), new StringSelectMenuOptionBuilder()
          .setLabel(`${sub === "server" ? "Server Icon" : "User Avatar"}`)
          .setValue(`${sub === 'server' ? "servericon" : "useravatar"}`)
          .setEmoji("🎭"))
      const modeSelectRow = new ActionRowBuilder().addComponents(infoDisplayMenu)
      let row = new ActionRowBuilder().addComponents([this.locked.png, this.normal.jpg, this.normal.webp, this.normal.delete]);

      if (sub === 'server') {
        await interaction.guild.members.fetch()

        const owner = await this.client.users.fetch(interaction.guild.ownerId)
        const icon = interaction.guild.iconURL({
          dynamic: true, size: 512
        }) || "https://i.imgur.com/AWGDmiu.png"

        const date = Math.round(interaction.guild.createdTimestamp / 1000).toFixed()
        const formatDate = `<t:${date}:D>`

        const ms = moment(interaction.guild.createdAt)
        const since = ms.from(moment())

        const txt = interaction.guild.channels.cache.filter(channel => channel.type === ChannelType.GuildText).size;
        const voice = interaction.guild.channels.cache.filter(channel => channel.type === ChannelType.GuildVoice).size;
        const category = interaction.guild.channels.cache.filter(channel => channel.type === ChannelType.GuildCategory).size;
        const news = interaction.guild.channels.cache.filter(channel => channel.type === ChannelType.GuildNews).size

        embed
          .setColor(this.client.config.colors.default)
          .setAuthor({
            name: `${interaction.guild.name} - [${interaction.guild.id}]`, iconURL: interaction.guild.iconURL({
              dynamic: true
            })
          })
          .setThumbnail(icon)
          .addFields([{
            name: `• ${t('commands:utility.info.data.server.owner')}`,
            value: `[${owner.tag}](https://discord.com/users/${owner.id})`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.ca')}`, value: `${formatDate}\n[\`${since}\`]`, inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.pl')}`,
            value: `${interaction.guild.preferredLocale}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.roles')}`,
            value: `${interaction.guild.roles.cache.size}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.emojis')}`,
            value: `${interaction.guild.emojis.cache.size}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.boost')} [${interaction.guild.premiumSubscriptionCount}]`,
            value: `${interaction.guild.premiumTier}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.vl')}`,
            value: `${this.client.util.insertSpace(GuildVerificationLevel[interaction.guild.verificationLevel])}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.cf')}`,
            value: `${this.client.util.insertSpace(GuildExplicitContentFilter[interaction.guild.explicitContentFilter])}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.afkChan')}`,
            value: interaction.guild.afkChannel ? `${interaction.guild.afkChannel.name}` : "None",
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.mem')}`,
            value: `🧍 ${interaction.guild.members.cache.filter(c => !c.user.bot).size} | 🤖 ${interaction.guild.members.cache.filter(c => c.user.bot).size}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.server.channels')} [${txt + voice + category + news}]`,
            value: `⌨️ ${txt} \| 🔈 ${voice} \| 📁 ${category} \| 📢 ${news}`,
            inline: true
          }])

        if (interaction.guild.description) {
          embed.setDescription(`${interaction.guild.description}`)
        }

        const message = await interaction.editReply({
          embeds: [embed], components: [modeSelectRow]
        })

        const ComponentsCollector = message.createMessageComponentCollector({
          time: 60000, filter: (m) => m.user.id === interaction.user.id
        });

        ComponentsCollector.on("collect", async (interact) => {
          switch (interact?.values?.[0] || interact.customId) {
            case "serverinfo":
              interact.update({
                embeds: [embed], components: [modeSelectRow]
              }).catch(() => {
              })
              break
            default:
              if (!interact.guild.iconURL()) return interact.reply({
                flags: MessageFlags.Ephemeral, content: ":x: This server does not have a custom server icon!"
              }).catch(() => {
              })

              row = new ActionRowBuilder().addComponents(interact.customId === "jpg" ? [this.normal.png, this.locked.jpg, this.normal.webp] : interact.customId === 'webp' ? [this.normal.png, this.normal.jpg, this.locked.webp] : [this.locked.png, this.normal.jpg, this.normal.webp]);

              interact.update({
                embeds: [this.getImageEmbed(interaction.guild, interact?.values?.[0] ? "png" : interact.customId, t)],
                components: [row, modeSelectRow]
              }).catch(() => {
              })
              break
          }
        })

        ComponentsCollector.on('end', async () => {
          message.edit({
            components: []
          }).catch(() => {
          })
        })
      } else if (sub === 'user') {
        const str = interaction.options.getUser('target') || interaction.user;
        const inGuild = await interaction.guild.members.fetch(str.id).catch(() => {
        })
        const globalUser = await str.fetch()

        let prof = await str.fetchProfile();
        if (!prof) prof = {
          badges: []
        }

        let userFlags;
        str.flags === null ? userFlags = [] : userFlags = str.flags.toArray().filter(l => Constants.DBadges.Emojis[l])

        const gaiusFlags = [];
        for (let i = 0; i < prof.badges.length; i++) gaiusFlags.push(Constants.EBadges[prof.badges[i]] || prof.badges[i])

        const then = moment(str.createdAt);
        const time = then.from(moment());
        const format = `<t:${Math.round(str.createdTimestamp / 1000).toFixed()}:D>`
        const imageOptions = {dynamic: true, size: 512}

        embed
          .setAuthor({
            name: `${str.tag} - [${str.id}]`,
            iconURL: inGuild ? inGuild.displayAvatarURL(imageOptions) : str.avatarURL(imageOptions)
          })
          .setThumbnail(inGuild ? inGuild.displayAvatarURL(imageOptions) : str.avatarURL(imageOptions))
          .addFields([{
            name: `• ${t('commands:utility.info.data.user.ub')} [${gaiusFlags.length + userFlags.length}]`,
            value: `**${t('commands:utility.info.data.user.eBadges')}:** ${gaiusFlags.join(' ') || "No Badges"}\n**${t('commands:utility.info.data.user.dBadges')}:** ${userFlags.length ? userFlags.map(flag => Constants.DBadges.Emojis[flag]).join(" ") : "No Badges"}`,
            inline: false
          }])

        if (globalUser.banner || inGuild?.banner) embed.setImage(inGuild ? inGuild.displayBannerURL(imageOptions) : globalUser.bannerURL({
          extension: 'png', dynamic: true, size: 2048
        }))

        if (!inGuild) {
          embed.setColor(this.client.config.colors.default).addFields([{
            name: `• ${t('commands:utility.info.data.user.uName')}`, value: `${str.tag}`, inline: true
          }, {
            name: `• ${t('commands:utility.info.data.user.dName')}`, value: `${str.displayName}`, inline: true
          }, {
            name: `• ${t('commands:utility.info.data.user.accType')}`,
            value: `${str.bot ? '🤖 Bot' : '🧍 Human'}`,
            inline: true
          }, {
            name: `• ${t('commands:utility.info.data.user.jd')}`, value: `${format}\n[\`${time}\`]`, inline: true
          }])
        } else {
          const roles = inGuild.roles.cache.sort((a, b) => b.position - a.position).map(role => role.toString()).slice(0, -1);
          const thenJoined = moment(inGuild.joinedAt);
          const timeJoined = thenJoined.from(moment());
          const formattedDate = `<t:${Math.round(inGuild.joinedTimestamp / 1000).toFixed()}:D>`

          infoDisplayMenu.addOptions(new StringSelectMenuOptionBuilder()
            .setLabel("Permissions")
            .setValue("userperms")
            .setEmoji("1286334773379334267"))

          embed
            .addFields([{
              name: `• ${t('commands:utility.info.data.user.uName')}`, value: `${str.tag}`, inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.dName')}`, value: `${inGuild.displayName}`, inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.accType')}`,
              value: `${str.bot ? t('commands:utility.info.data.user.bot') : t('commands:utility.info.data.user.human')}`,
              inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.jd')}`, value: `${format}\n[\`${time}\`]`, inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.js')}`,
              value: `${formattedDate}\n[\`${timeJoined}\`]`,
              inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.uc')}`,
              value: `${this.client.util.upperCase(inGuild.displayHexColor) || t('commands:utility.info.data.user.nc')}`,
              inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.uid')}`, value: `${str.id}`, inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.acknowledgement')} ${(await this.getPerms(interaction, inGuild, t)).num}`,
              value: `${(await this.getPerms(interaction, inGuild, t)).role}`,
              inline: true
            }, {
              name: `• ${t('commands:utility.info.data.user.roles')} [${roles.length}]`,
              value: `${roles.length > 10 ? this.client.util.trimArray(roles).join(" | ") : (roles.length === 0 ? "None" : roles.join(" | "))}`,
              inline: false
            }])
            .setColor(this.client.util.resolveColor(inGuild.displayHexColor) || this.client.config.colors.default)
        }

        const message = await interaction.editReply({
          embeds: [embed], components: [modeSelectRow]
        })

        const ComponentsCollector = message.createMessageComponentCollector({
          time: 60000, filter: (m) => m.user.id === interaction.user.id
        });

        const {success, no} = this.client.config.emotes
        const {MonitorPermissions, PermissionsRename} = Constants.Permissions;

        ComponentsCollector.on("collect", async (interact) => {
          switch (interact?.values?.[0] || interact.customId) {
            case "userinfo":
              interact.update({
                embeds: [embed], components: [modeSelectRow]
              }).catch(() => {
              })
              break
            case "userperms":
              interact.update({
                embeds: [this.client.managers.embed.custom()
                  .setColor(this.client.config.colors.default)
                  .setAuthor({name: `${str.tag}`, iconURL: inGuild.displayAvatarURL({dynamic: true})})
                  .addFields(Object.entries(inGuild.permissions.serialize()).reduce((acc, current, _, __, bitfield = MonitorPermissions) => (acc[[0, 1, 2].some(e => bitfield[current[0]] === e) ? bitfield[current[0]] : 3].sort()
                    .push(`${current[1] ? success : no} \`${PermissionsRename[current[0]] || current[0]}\``), acc), [[], [], [], []]).filter((_, c) => c !== 3).map((e, c) => [`➢ __${c === 0 ? "General" : c === 1 ? "Text" : "Voice"} Permission__`, e.join("\n")])
                    .map(field => {
                      return {
                        name: field[0], value: field[1], inline: true
                      }
                    }))], components: [modeSelectRow]
              })
              break;
            default:
              if (!str.displayAvatarURL()) return interact.reply({
                flags: MessageFlags.Ephemeral, content: ":x: This user not have a custom avatar!"
              }).catch(() => {
              })

              row = new ActionRowBuilder().addComponents(interact.customId === "jpg" ? [this.normal.png, this.locked.jpg, this.normal.webp] : interact.customId === 'webp' ? [this.normal.png, this.normal.jpg, this.locked.webp] : [this.locked.png, this.normal.jpg, this.normal.webp]);

              interact.update({
                embeds: [this.getImageEmbed(str, interact?.values?.[0] ? "png" : interact.customId, t)],
                components: [row, modeSelectRow]
              }).catch(() => {
              })
              break
          }
        })

        ComponentsCollector.on('end', async () => {
          message.edit({
            components: []
          }).catch(() => {
          })
        })
      }
    } else if (sub === 'randompassword') {
      return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:utility.info.data.randompw.title')).setDescription(`${t('commands:utility.info.data.randompw.description', {pw: this.client.util.getRandomString(20)})}`)],
        flags: MessageFlags.Ephemeral
      })
    } else if (sub === 'channel') {
      const str = interaction.options.getChannel('channel') || interaction.channel;

      const then = moment(str.createdAt);
      const time = then.from(moment());
      const date = Math.round(str.createdTimestamp / 1000);
      const format = `<t:${date}:D>`
      const msg = await str.messages
        .fetch({after: 1, limit: 1})
        .catch(() => {
        })
      const defaultField = !msg || msg.size !== 1 ? t('general:naa') : `[${t('general:cm')}](${msg.first().url})`

      embed
        .setAuthor({name: `${str.name} (${str.id})`, iconURL: interaction.guild.iconURL({dynamic: true})})
        .setColor(this.client.config.colors.default)
        .setThumbnail(interaction.guild.iconURL({dynamic: true}))
        .addFields([{
          name: `• ${t('commands:utility.info.data.channel.pos')}`,
          value: `${str.position || t('general:na')}`,
          inline: true
        }, {
          name: `• ${t('commands:utility.info.data.channel.type')}`,
          value: `${this.client.util.insertSpace(ChannelType[str.type]) || t('commands:utility.info.data.channel.ut')}`,
          inline: true
        }, {
          name: `• ${t('commands:utility.info.data.channel.ca')}`, value: `${format}\n[\`${time}\`]`, inline: true
        }, {
          name: `• ${t('commands:utility.info.data.channel.nsfw')}`,
          value: `${str.nsfw ? t('general:yes') : t('general:no')}`,
          inline: true
        }, {
          name: `• ${t('commands:utility.info.data.channel.sm')}`, // eslint-disable-next-line no-constant-binary-expression
          value: `${`${str.rateLimitPerUser} ${t('commands:utility.info.data.channel.sec')}` || t('commands:utility.info.data.channel.nsm')}`,
          inline: true
        }, {
          name: `• ${t('commands:utility.info.data.channel.fm')}`, value: defaultField, inline: true
        }, {
          name: `• ${t('commands:utility.info.data.channel.ct')}`,
          value: `${str.topic || t('commands:utility.info.data.channel.nct')}`,
        }])

      interaction.editReply({
        embeds: [embed]
      })
    } else if (sub === 'role') {
      const str = interaction.options.getRole('role');

      if (!str) return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(t('general:rNotFound'), t)]
      })

      // Moment
      const then = moment(str.createdAt);
      const time = then.from(moment());
      const format = `<t:${Math.round(str.createdTimestamp / 1000)}:D>`

      let roleIcon = str.iconURL({extension: 'png', size: 2048})
      if (!roleIcon) roleIcon = interaction.guild.iconURL({dynamic: true})

      await interaction.guild.members.fetch();
      const map = interaction.guild.members.cache
        .filter(c => c.roles.cache.has(interaction.options.getRole('role').id))

      embed
        .setAuthor({
          name: `${str.name} (${str.id})`, iconURL: interaction.guild.iconURL({
            dynamic: true
          })
        })
        .setColor(this.client.config.colors.default)
        .setThumbnail(roleIcon)
        .addFields([{
          name: `• ${t('commands:utility.info.data.role.hCode')}`, value: `${str.hexColor}`, inline: true
        }, {
          name: `• ${t('commands:utility.info.data.role.hoisted')}`,
          value: `${str.hoist ? t('general:yes') : t('general:no')}`,
          inline: true
        }, {
          name: `• ${t('commands:utility.info.data.role.mention')}`,
          value: `${str.mentionable ? t('general:yes') : t('general:no')}`,
          inline: true
        }, {
          name: `• ${t('commands:utility.info.data.role.ca')}`, value: `${format}\n[\`${time}\`]`, inline: true
        }, {
          name: `• ${t('commands:utility.info.data.role.pos')}`, value: `${str.position}`, inline: true
        }, {
          name: `• ${t('commands:utility.info.data.role.mc')}`,
          value: `👤 ${map.filter(c => !c.user.bot).size} | 🤖 ${map.filter(c => c.user.bot).size}`,
          inline: true
        }])
        .splitFields("• Permission Nodes", str.permissions.toArray().length ? str.permissions.toArray().includes("Administrator") ? "`Administrator`" : str.permissions.toArray().map(c => `\`${c}\``).join(" | ") : "No Permissions Attached")

      interaction.editReply({
        embeds: [embed]
      })
    } else if (sub === 'discordstatus') {
      const data = await this.client.util.request(`https://discordstatus.com/api/v2/summary.json`);
      const services = [];
      const regional = [];

      for (const x of data.components) {
        let b = x.status === 'operational' ? Constants.MiscEmojis.Stable : x.status === 'partial_outage' ? Constants.MiscEmojis.Average : Constants.MiscEmojis.Poor;

        if (['api', 'cloudflare', 'mediaproxy', 'taxcalculationservice', 'creatorpayouts', 'gateway', 'pushnotifications', 'search', 'voice', 'third-party', 'serverwebpages', 'payments'].includes(x.name.toLowerCase().replaceAll(" ", ""))) services.push({
          name: `${b} ${x.name}`, value: this.client.util.titleCase(x.status), inline: true
        })

        if (['brazil', 'rotterdam', 'hongkong', 'india', 'japan', 'russia', 'singapore', 'southafrica', 'southkorea', 'sydney', 'uscentral', 'useast', 'ussouth', 'uswest'].includes(x.name.toLowerCase().replaceAll(" ", ""))) regional.push({
          name: `${b} ${x.name}`, value: this.client.util.titleCase(x.status), inline: true
        })
      }

      const embeds = [this.client.managers.embed.embed(interaction).setTitle(t('commands:utility.info.data.discordstatus.services')).addFields(services), this.client.managers.embed.embed(interaction).setTitle(t('commands:utility.info.data.discordstatus.rs')).addFields(regional)];

      await this.client.util.pagination(interaction, embeds)
    } else if (sub === 'worldclock') {
      const date = interaction.createdAt;
      const cy = date.getUTCFullYear();

      const cv = Canvas.createCanvas(400, 40);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, 400, 40);
      ctx.fillStyle = "#747f8d";
      ctx.fillRect(5, 5, 390, 30);
      ctx.fillStyle = "#43b581";
      ctx.fillRect(5, 5, Math.floor((390 / 100) * this.getProgress(date, cy)), 30);

      embed
        .setAuthor({name: interaction.user.tag, iconURL: interaction.user.avatarURL({dynamic: true})})
        .setTitle(t('commands:utility.info.data.worldclock.wtz'))
        .setDescription(stripIndent(`
        **New York, US:** ${new Date().toLocaleString("en-US", {timeZone: "America/New_York"})}
        **Los Angles, US:** ${new Date().toLocaleString("en-US", {timeZone: "America/Los_Angeles"})}
        **Chicago, US:** ${new Date().toLocaleString("en-US", {timeZone: "America/Chicago"})}
        **Mexico City, Mexico:** ${new Date().toLocaleString("en-US", {timeZone: "America/Mexico_City"})}
        **London, UK:** ${new Date().toLocaleString("en-US", {timeZone: "Europe/London"})}
        **Sydney, Australia:** ${new Date().toLocaleString("en-US", {timeZone: "Australia/Sydney"})}
        **Perth, Australia:** ${new Date().toLocaleString("en-US", {timeZone: "Australia/Perth"})}
        **Seoul, Korea:** ${new Date().toLocaleString("en-US", {timeZone: "Asia/Seoul"})}
        **Kolkata, India:** ${new Date().toLocaleString("en-US", {timeZone: "Asia/Calcutta"})}

        **${t('commands:utility.info.data.worldclock.yComp', {
          year: String(cy),
          percentage: String(this.round(this.getProgress(date, cy), 13).toFixed(2)),
          remaining: String(((100).toFixed(2) - this.round(this.getProgress(date, cy), 13).toFixed(2)).toFixed(2))
        })}**
        `))
        .setColor(this.client.config.colors.default)
        .setImage('attachment://yearprogress.jpg')

      interaction.editReply({
        embeds: [embed], files: [{attachment: cv.toBuffer(), name: "yearprogress.jpg"}]
      })
    } else if (sub === "snowflake") {
      const id = interaction.options.getString('id');
      const id2 = interaction.options.getString('id2');

      if (id.length > 19 || id2.length > 19 || id.length < 19 || id2.length < 19 || !/^\d+$/.test(id) || !/^\d+$/.test(id2)) return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.info.data.snowflake.inputErr'), t)]
      })

      let time1 = SnowflakeUtil.deconstruct(id);
      let time2 = SnowflakeUtil.deconstruct(id2);

      if (time2.timestamp > time1.timestamp) {
        const temp1 = time1;

        time1 = time2;
        time2 = temp1;
      }
      const difference = (time1.timestamp - time2.timestamp) / BigInt(1000);

      interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(t('commands:utility.info.data.snowflake.diff', {diff: String(difference)}))]
      })
    } else if (sub === 'bmi') {
      const weight = parseFloat(interaction.options.getString('weight'))
      let height = parseFloat(interaction.options.getString('height'))

      if (isNaN(weight) || isNaN(height)) return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.info.data.bmi.invalidInputs'), t)]
      })
      if (weight <= 0 || height <= 0) return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.info.data.bmi.lessThan0'), t)]
      });

      const bmi = (weight / Math.pow(height, 2)).toFixed(1);
      let level = bmi < 18.5 ? t('commands:utility.info.data.bmi.uw') : bmi >= 18.5 && bmi <= 24.9 ? t('commands:utility.info.data.bmi.nor') : bmi >= 25 && bmi <= 29.9 ? t('commands:utility.info.data.bmi.ow') : t('commands:utility.info.data.bmi.ob')

      interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setTitle(t('commands:utility.info.data.bmi.bmiCalc'))
          .setDescription(`**${t('commands:utility.info.data.bmi.height')}:** ${height.toFixed(2)}m\n**${t('commands:utility.info.data.bmi.weight')}:** ${weight.toFixed(1)}kg\n**BMI:** ${bmi} (${level})
                    \n${t('commands:utility.info.data.bmi.disclaimer')}`)]
      })
    } else if (sub === 'npm') {
      const string = interaction.options.getString('package');

      const results = await searchNpmRegistry().text(string).size(5).search();
      if (!results || results.length < 1) return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.info.data.npm.nthFound'), t)]
      })

      const result = results[0];
      const maintainers = [];
      for (let i = 0; i < results[0].maintainers.length; i++) {
        maintainers.push(results[0].maintainers[i].username);
      }

      embed
        .setAuthor({name: `${result.name}`, iconURL: 'https://i.imgur.com/24yrZxG.png', url: 'https://www.npmjs.com'})
        .setColor(this.client.config.colors.default)
        .setDescription(`${result.description ? result.description : t('commands:utility.info.data.npm.nDesc')}`)
        .addFields([{
          name: "Details", value: stripIndent(`
                        🆙 | ${t('commands:utility.info.data.npm.version')}: ${result.version}
                        👤 | ${t('commands:utility.info.data.npm.author')}: ${result.publisher.username}
                        ⏰ | ${t('commands:utility.info.data.npm.modified')}: ${require('moment')(result.date).fromNow()}
                        👥 | ${t('commands:utility.info.data.npm.maintain')}: ${maintainers.join(', ')}
                        🔽 | ${t('commands:utility.info.data.npm.download')}: [${result.name}](${result.links.npm})
                        `)
        }, {
          name: `${t('commands:utility.info.data.npm.keywords')}`,
          value: result.keywords && result.keywords.length > 0 ? result.keywords.map(k => `\`${k}\``).join(', ') : t('general:none')
        }])

      interaction.editReply({embeds: [embed]})
    } else if (sub === 'color') {
      const hexRegex = new RegExp("(^(#|0x)?([a-fA-F0-9]){6}$)|(^(#|0x)?([a-fA-F0-9]){3}$)");
      const gen = this.client.util.randomHex()
      let string = interaction.options.getString('color');
      let embed = this.client.managers.embed.embed(interaction);
      let color;

      if (hexRegex.test(string)) {
        string = string.toUpperCase();
        if (string.charAt() === "#") {
          string = string.substr(1);
        } else if (string.charAt() === "0" && string.charAt(1) === "X") {
          string = string.substr(2);
        }

        if (string.length === "3") {
          string = string.slice();
          const pos1 = string[0];
          const pos2 = string[1];
          const pos3 = string[2];
          string = pos1 + pos1 + pos2 + pos2 + pos3 + pos3;
        }
        color = string;
      } else {
        embed.setTitle(t('commands:utility.info.data.color.rcg'));

        color = gen
      }
      if (!embed.toJSON().title) embed.setTitle(t('commands:utility.info.data.color.ci'))

      color = JSON.stringify(color)
        .slice(1, -1)
        .toUpperCase()

      const meta = await this.getColor(color);
      if (!meta) return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.info.data.color.err'), t)]
      })

      const {rgb, hsl, cmyk, hex, name} = meta.colour.seed;
      const attachment = new AttachmentBuilder(meta.canvasx.toBuffer(), {name: 'color.jpg'})

      embed
        .setColor(this.client.util.resolveColor(color))
        .addFields([{
          name: t('commands:utility.info.data.color.name'), value: name.value.toString(), inline: true,
        }, {
          name: t('commands:utility.info.data.color.hex'),
          value: `[${hex.value}](https://www.color-hex.com/color/${hex.clean})`,
          inline: true,
        }, {
          name: t('commands:utility.info.data.color.rgb'), value: rgb.value.toString(), inline: true
        }, {
          name: t('commands:utility.info.data.color.hsl'), value: hsl.value.toString(), inline: true,
        }, {
          name: "CMYK", value: cmyk.value.toString(), inline: true,
        }])
        .setThumbnail('attachment://wea.jpg')
        .setImage('attachment://color.jpg')

      interaction.editReply({
        embeds: [embed], files: [meta.rightpic, attachment]
      }).catch(this.client.logger.error)
    } else if (sub.includes("github")) {
      const str = interaction.options.getString('query');

      embed
        .setAuthor({
          name: "Github",
          iconURL: 'https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png'
        })
        .setColor(this.client.config.colors.default)

      if (sub === 'github-users') {
        const res = await this.client.util.request(`https://api.github.com/users/${str}`);
        if (!res.id) return this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.github.data.uError'), t)]
        })

        embed
          .setTitle(`${res.login}`)
          .setURL(`https://github.com/${res.login}`)
          .setDescription(`${res.bio || t('commands:utility.github.data.nBio')}`)
          .addFields([
            {
              name: t('commands:utility.github.data.uname'),
              value: `${res.name} (${res.login})`,
              inline: true
            },
            {
              name: t('commands:utility.github.data.hireable'),
              value: `${res.hireable ? t('general:yes') : t('general:no')}`,
              inline: true
            },
            {
              name: t('commands:utility.github.data.twt'),
              value: `${res.twitter_username ? res.twitter_username : t('commands:utility.github.data.nTwt')}`,
              inline: true
            },
            {
              name: t('commands:utility.github.data.pr'),
              value: `${res.public_repos.toLocaleString()}`,
              inline: true
            },
            {
              name: t('commands:utility.github.data.pg'),
              value: `${res.public_gists.toLocaleString()}`,
              inline: true
            },
            {
              name: t('commands:utility.github.data.followers'),
              value: `${res.followers.toLocaleString()}`,
              inline: true
            }
          ])
          .setThumbnail(`${res.avatar_url}`)

        return interaction.editReply({
          embeds: [embed]
        })
      } else if (sub === "github-repository") {
        const [username, repository] = str.trim().split('/');
        if (!username || !repository) return this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.github.data.formatErr'), t)]
        })

        let body = await this.client.util.request(`https://api.github.com/repos/${username}/${repository}`)
        if (!body.id) return this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.cmdError(t('commands:utility.github.data.invalidRepo'), t)]
        })

        const size = this.client.util.formatBytes(body.size);
        const license = body.license && body.license.name && body.license.url ? `[${body.license.name}](${body.license.url})` : body.license && body.license.name || "None";
        const footer = [];

        if (body.fork) {
          footer.push(`${t('commands:utility.github.data.forked')} [${body.parent.full_name}](${body.parent.html_url})`)
        } else {
          footer.push(t('commands:utility.github.data.noi'))
        }

        embed
          .setTitle(`${body.full_name}`)
          .setURL(body.html_url)
          .setThumbnail(body.owner.avatar_url)
          .setDescription(`${body.description || t('commands:utility.github.data.nDesc')}`)
          .addFields([
            {
              name: `• ${t('commands:utility.github.data.lang')}`,
              value: `${body.language || t('commands:utility.github.data.nLang')}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.fc')}`,
              value: `${body.forks_count.toLocaleString()}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.license')}`,
              value: `${license}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.oi')}`,
              value: `${body.open_issues.toLocaleString()}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.wc')}`,
              value: `${body.subscribers_count.toLocaleString()}`,
              inline: true,
            },
            {
              name: `• ${t('commands:utility.github.data.sc')}`,
              value: `${body.stargazers_count.toLocaleString()}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.size')}`,
              value: `${size}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.ia')}`,
              value: `${body.archived ? t('general:yes') : t('general:no')}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.id')}`,
              value: `${body.disabled ? t('general:yes') : t('general:no')}`,
              inline: true
            },
            {
              name: `• ${t('commands:utility.github.data.oin')}`,
              value: `${footer}`
            }
          ])

        return interaction.editReply({
          embeds: [embed]
        })
      }
    }
  }

  async getPerms(interaction, user, t) {
    let perms = {
      moderator: ["ManageMessages"], admin: ["Administrator"]
    }
    let role = this.client.config.owners.includes(user.user.id) ? t('commands:utility.info.data.user.dev') : user.user.id === interaction.guild.ownerId ? t('commands:utility.info.data.user.owner') : user.permissions.toArray().includes(perms.admin[0]) ? t('commands:utility.info.data.user.admin') : perms.moderator.every(x => user.permissions.has(x)) === true ? t('commands:utility.info.data.user.mod') : t('commands:utility.info.data.user.mem')
    let num = this.client.config.owners.includes(user.user.id) ? "[10]" : user.user.id === interaction.guild.ownerId ? "[4]" : user.permissions.toArray().includes(perms.admin[0]) ? "[3]" : perms.moderator.every(x => user.permissions.has(x)) === true ? "[2]" : "[0]"

    return {
      role, num
    }
  }

  getProgress(d, cy) {
    let notLeap = cy % 4;

    const currentYear = new Date().getFullYear();
    const isLeapYear = (year) => year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0);

    let full = 31536000;
    let total = 0;
    if (!notLeap) {
      full += 86400;
      if (d.getUTCMonth() >= 2) total += 86400;
    }
    let monthDays = [31, isLeapYear(currentYear) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,];
    total += monthDays.slice(0, d.getUTCMonth()).reduce((a, b) => a + b, 0) * 86400;
    total += (d.getUTCDate() - 1) * 86400;
    total += d.getUTCHours() * 3600;
    total += d.getUTCMinutes() * 60;
    total += d.getUTCSeconds();
    return (total * 100) / full;
  }

  /**
   *
   * @param {number} n n
   * @param {number} k k
   */
  round(n, k) {
    let factor = 10 ** k;
    return Math.round(n * factor) / factor;
  }

  async getColor(hexCode) {
    try {
      const colour = await this.client.util.request(`https://www.thecolorapi.com/scheme?hex=${hexCode}`)
      const canvas = Canvas.createCanvas(200, 200);
      const ctx = canvas.getContext('2d');
      ctx.beginPath();
      ctx.rect(0, 0, 200, 200);
      ctx.fillStyle = `${colour.seed.hex.value}`;
      ctx.fill();
      const rightpic = new AttachmentBuilder(canvas.toBuffer(), {name: 'wea.jpg'})
      const canvasx = Canvas.createCanvas(500, 100);
      const ctxt = canvasx.getContext('2d');
      let y = canvasx.height / 2;
      ctxt.font = "16px Clear-Sans";
      ctxt.textAlign = 'center';
      let addup = 0;
      for (let i = 0; i < 5; i++) {
        ctxt.beginPath();
        ctxt.rect(addup, 0, 100, 100);
        ctxt.fillStyle = `${colour.colors[i].hex.value}`;
        ctxt.fill();
        addup = addup + 100;
        ctxt.beginPath();
        ctxt.rect(addup - 80, y - 10, 60, 15);
        ctxt.fill();
        const se = Color(colour.colors[i].rgb.value);
        ctxt.fillStyle = se.isLight() ? `black` : `white`
        ctxt.fillText(`${colour.colors[i].hex.value}`, addup - 50.5, y + 3.3);
      }

      return {
        colour, canvasx, rightpic
      }
    } catch (e) {
      this.client.logger.error(e.stack);
      return null;
    }
  }

  getImageEmbed(data, type, t) {
    if (!["jpg", "png", "webp"].includes(type)) return null

    const fetchType = data instanceof Guild ? "guild" : data instanceof User ? "user" : null
    if (!fetchType) return null;

    const {MiscEmojis} = Constants
    const DefaultConfigurations = {extension: type, dynamic: true, size: 2048}

    const img2048 = (ref, config) => fetchType === 'guild' ? ref.iconURL(config) : ref.displayAvatarURL(config)

    return this.client.managers.embed.custom()
      .setDescription(`${MiscEmojis.Attachment} | **${fetchType === "guild" ? "[Guild Icon]" : "[User Avatar]"}(${img2048(data, DefaultConfigurations)})**`)
      .addFields([{
        name: `• ${t("commands:utility.servericon.data.linkAs")}`,
        value: `${type.toUpperCase()}: [x128](${img2048(data, DefaultConfigurations)}) | [x256](${img2048(data, {
          dynamic: true, extension: type, size: 256
        })}) | [x512](${img2048(data, {
          dynamic: true, extension: type, size: 512
        })}) | [x1024](${img2048(data, {
          dynamic: true, extension: type, size: 1024
        })}) | [x2048](${img2048(data, DefaultConfigurations)}) | [x4096](${img2048(data, {
          dynamic: true, extension: type, size: 4096
        })})`
      }])
      .setImage(img2048(data, DefaultConfigurations))
      .setColor(this.client.config.colors.default);
  }
}