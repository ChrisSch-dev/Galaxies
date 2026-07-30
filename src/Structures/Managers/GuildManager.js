const fetchReactedUsers = require("@utils/fetchReactedUser");
const {
  ActionRowBuilder, PermissionsBitField, ButtonStyle, ButtonBuilder, EmbedBuilder,
} = require("discord.js");
const moment = require("moment");
require('moment-duration-format')(moment);
const i18next = require("i18next");
const list = ['ReadMessageHistory', 'SendMessages', 'ViewChannel', 'ManageMessages']
const EntitlementManager = require('./EntitlementManager');

module.exports = class GuildManager {
  /**
   * Client
   * @param {import('../Client')} client client
   */
  constructor(client) {
    this.client = client;

    this.entitlements = new EntitlementManager(client);
  }

  /**
   *
   * @param {Object} config
   */
  async handleReminder(config) {
    if (!config || !Object.keys(config).length) return false;

    const guild = this.client.guilds.cache.get(config.guildid);
    if (!guild) return false;

    const channel = guild.channels.cache.get(config.channelid) || (await guild.channels.fetch(config.channelid).catch(() => {
    }));

    if (!channel) return await this.client.managers.database.models.reminder.model.destroy({
      where: {
        channelid: config.channelid, guildid: config.guildid
      }, force: true
    })

    const member = guild.members.cache.get(config.userid) || (await guild.members.fetch(config.userid));

    if (!member) return await this.client.managers.database.models.reminder.model.destroy({
      where: {
        userid: config.userid, guildid: config.guildid
      }, force: true
    })

    const relativeTime = `<t:${Math.round(config.durations.date / 1000)}:R>`;
    const UserConfig = await member.user.fetchProfile(true);
    const locale = i18next.getFixedT(UserConfig?.locales || "en-US");

    await Promise.all([channel
      .send({
        content: locale("commands:utility.reminder.data.reminderNotify", {
          user: member.toString(), relativeTime, reason: config.reason,
        }),
      })
      .catch(() => {
      }), this.client.managers.database.models.reminder.model.destroy({
      where: {
        id: config.id
      }, force: true
    })]);
  }

  /**
   *
   * @param {Object} config
   * @returns {Promise<boolean>}
   */
  async removePremium(config) {
    if (!config.premium.status) return false;

    /**
     * Only search the guild in that Cluster.
     * If it is not found, returning false as the operation was not completed.
     */
    const guild = await this.client.guilds.cache.get(config.guildid);
    if (!guild) return false;

    await this.client.managers.database.models.guilds.update(config.guildid, {
      premium: {
        status: false, durations: {
          date: null, time: null
        }
      }
    }).catch((err2) => {
      console.error(err2);

      return false;
    });

    this.client.logger.log("PremiumManager - Auto", `Type: Removed | Guild: ${guild ? `${guild.name} (${guild.id})` : "UNKNOWN"}`,);
    await this.client.managers.webhook.sendWebhook(this.client.config.webhook.premium, {
      content: `[GMT +8 ${new Date().toLocaleString("en-US", {timeZone: "Australia/Perth"})}] [PremiumManager - Auto] Type: Removed | Guild: ${guild ? `${guild.name} (${guild.id})` : "UNKNOWN"}`,
    },);

    return true;
  }

  /**
   *
   * @param {Object} result
   * @returns {Promise<*|boolean>}
   */
  async endMuteDuration(result) {
    const guild = this.client.guilds.cache.get(result.guildid);

    if (!guild) return false;

    const member = await guild.members.fetch(result.userid).catch(() => {
    });

    const guildConfig = (await guild.fetchConfig()) || (await guild.createConfig());
    const muterole = guild.roles.cache.get(guildConfig.muterole);

    /**
     * The following checks are being made here: (in order)
     *
     * check if the member exists or not;
     * check if the determined muterole exists or not;
     * check if the member does not have the muterole;
     * check if the mute role position is higher than that of the bot's highest role position
     */
    if (!member || !muterole || !guildConfig.muterole || !member.roles.cache.has(guildConfig.muterole) || muterole.position > guild.members.me.roles.highest.position) return await this.updateInfractionActivity(result.caseid, result.guildid, result.userid, false,);

    await member.roles.remove(guildConfig.muterole).catch(async (e) => {
      console.log(e);

      await this.updateInfractionActivity(result.caseid, result.guildid, result.userid, false,);

      return false;
    });

    member
      .send({
        content: `You have been unmuted in **${guild.name}** by the Moderator **${this.client.user.tag}** (Auto-Unmute).`,
      })
      .catch(() => {
      });

    await this.updateInfractionActivity(result.caseid, result.guildid, result.userid, false,);

    return true;
  }

  /**
   *
   * @param {Object} result result
   */
  async newMemberMuteCheck(result) {
    const now = Date.now();

    const guild = await this.client.guilds.cache.get(result.guildid);

    if (!guild) return;

    const member = await guild.members.fetch(result.userid).catch(() => {
    });

    if (!member) return;

    const guildConfig = (await guild.fetchConfig()) || (await guild.createConfig());

    if (!guildConfig || !guildConfig.muterole) return;

    const muterole = guild.roles.cache.get(guildConfig.muterole);

    if (!muterole || member.roles.cache.has(guildConfig.muterole) || muterole.position > guild.members.me.roles.highest.position) return;

    const time = result.durations.time === null ? Infinity : result.durations.date + result.durations.time;

    if (time > now) await member.roles.add(guildConfig.muterole).catch(() => {
    });
  }

  /**
   *
   * @param {import('discord.js').Snowflake} caseid
   * @param {import('discord.js').Snowflake} guildid
   * @param {import('discord.js').Snowflake} userid
   * @param {Boolean} infractionactive
   * @returns {Promise<Model>}
   */
  async updateInfractionActivity(caseid, guildid, userid, infractionactive) {
    return await this.client.managers.database.models.infractions.update(caseid, guildid, {
      infractionactive: infractionactive
    })
  }

  /**
   *
   * @param {import('discord.js').TextChannel} channel
   * @param {Number} winners
   * @param {import('discord.js').Snowflake} host
   * @param {String} prize
   * @param {BigInt} time
   * @param {Array} roleReq
   * @param {import('discord.js').Snowflake} giveawayLog
   * @returns {Promise<string>}
   */
  async createGiveaway(channel, winners, host, prize, time, roleReq = [], giveawayLog,) {
    const date = Date.now();
    const {guild} = channel;

    if (!channel
      .permissionsFor(guild.members.me)
      .has(["AddReactions", "SendMessages", "EmbedLinks"])) return "incorrectPermissions";
    const emoji = "🎉";

    const embed = this.fetchEmbed(null, prize, winners, `<@${host}>`, time, date, roleReq,);

    const msg = await channel.send({embeds: [embed]}).catch(() => {
      //.
    });

    if (!msg) {
      return "giveawayMessageFailed";
    }

    let err = null;

    await msg.react(emoji).catch((error) => {
      err = error;
    });

    if (err) {
      return "failedToAddGiveawayEmoji";
    }

    await Promise.all([this.client.managers.database.models.giveaway.create(msg.id, guild.id, channel.id, time, winners, prize, host, date).catch((error) => {
      err = error;
    }),])

    if (err) {
      console.log(err);
      return "failedToCreateGiveaway";
    }

    if (giveawayLog) {
      const channel = this.client.channels.cache.get(giveawayLog);

      if (channel) {
        channel.send({
          content: "[Giveaway - Create]", embeds: [this.client.managers.embed
            .customs()
            .setTitle(`Giveaway ID: ${msg.id}`)
            .addFields([{
              name: "Channel ID", value: `${channel.id}`, inline: true,
            }, {
              name: "Time", value: `${time}`, inline: true,
            }, {
              name: "End Date", value: `${date + time}`, inline: true,
            }, {
              name: "Prize", value: `${prize}`, inline: true,
            }, {
              name: "Winners Amount", value: `${winners}`, inline: true,
            }, {
              name: "Role Requirement",
              value: !roleReq.length ? "No Role Requirement" : roleReq.map((c) => `<@&${c}>`).join(" | "),
            },]),],
        });
      }
    }

    return "giveawayCreationSuccess";
  }

  /**
   *
   * @param {import('discord.js').User[]} list The array to choose a random user from
   * @returns {import('discord.js').User} random chosen one
   */
  draw(list) {
    const shuffled = this.client.util.shuffleArray(list);
    return shuffled[Math.floor(Math.random() * shuffled.length)];
  }

  /**
   *
   * @param {Object} result Result
   */
  async endGiveaway(result) {
    const now = Date.now();

    const channel = this.client.channels.cache.get(result.channelid);

    let err = null;

    if (!channel) return;

    if (!this.client.guilds.cache.get(result.guildid)) return;

    const {guild} = channel;

    const gData = await guild.fetchConfig();
    if (gData.blacklist.status) {
      const getAll = await this.client.managers.database.models.giveaway.model.findAll({
        where: {
          guildid: guild.id
        }
      })

      if (!getAll.length) return;

      for (const x of getAll) {
        await Promise.all([this.client.managers.database.models.giveaway.model.destroy({
          where: {
            guildid: guild.id, id: x.id
          }, force: true
        }),])

      }
      return;
    }

    if (!channel
      .permissionsFor(guild.members.me)
      .has(["EmbedLinks", "SendMessages"]) && result.active) {
      await this.client.managers.database.models.giveaway.update(result.id, {
        active: false
      })
        .catch((error) => {
          err = error;
        });

      if (err) {
        this.client.logger.error(err);
      }
      return;
    }
    /**
     * @type {import('discord.js').Message} msg
     */
    const msg = await channel.messages.fetch(result.id).catch(() => {
      //.
    });

    if (!msg) {
      await this.client.managers.database.models.giveaway.model.destroy({
        where: {
          id: result.id, guildid: result.guildid
        }, force: true
      }).catch((error) => {
        err = error;
      });

      if (err) {
        this.client.logger.error(err);
      }

      return;
    }

    const embed = this.fetchEmbed(now, result.reward, result.winners, `<@${result.host}>`, result.time, result.date, result.roles,);

    const config = await this.client.managers.database.models.guilds.get(guild.id);

    if (!config) return;

    const reaction = msg.reactions.cache.get("🎉");

    let users = reaction ? await fetchReactedUsers(reaction) : [];

    users = users.filter((user) => user.bot !== true);

    const {blacklistedRoles, bypassRoles, bonusRole} = this.getConfigRoles(config);

    const needsFilter = bonusRole.length + blacklistedRoles.length + bypassRoles.length + result.roles.length > 0;

    if (needsFilter) {
      const roles = result.roles.length ? [...guild.roles.cache
        .filter((role) => result.roles.includes(role.id))
        .values(),] : [];

      const usersClone = [...users];
      for (const user of usersClone) {
        const member = await this.client.util.resolveMember(user.id, guild);

        if (!member) continue;

        const memberBlacklistedRoles = member.roles.cache.filter((role) => blacklistedRoles.includes(role.id),);

        if (memberBlacklistedRoles.size) {
          users.splice(users.findIndex((user2) => user2.id === user.id), 1,);
          continue;
        }

        const memberBypassRoles = member.roles.cache.filter((role) => bypassRoles.includes(role.id),);

        if (!memberBypassRoles.size) {
          const requiredRoles = roles.filter((c) => guild.roles.cache.has(c.id) && !member.roles.cache.has(c.id),);

          if (requiredRoles.length) {
            users.splice(users.findIndex((user2) => user2.id === user.id), 1,);
            continue;
          }
        }

        const bonus = bonusRole
          .filter((obj) => member.roles.cache.has(obj.role))
          .reduce((prev, current) => current.bonus + prev, 0);

        for (let i = 0; i < bonus; i++) users.push(user);
      }
    }

    const winners = [];
    const array = [];

    if (!users.length || users.length < result.winners) {
      embed.addFields([{
        name: "__Giveaway Winners__", value: "<:dot:1260547963764084807> Not enough participants to select a winner.",
      },]);
    } else {
      let index = 0;
      do {
        const user = this.draw(users);

        if (winners.some((member) => member.id === user.id)) continue;

        const member = await this.validateMember(user.id, guild);

        if (!member) continue;

        winners.push(member);

        index++;
      } while (index < result.winners);

      embed.addFields([{
        name: "__Giveaway Winners__",
        value: `<:dot:1260547963764084807> Amount of Valid Participant(s): ${users.length}\n<:dot:1260547963764084807> Winner(s): ${winners.map((mem) => mem.toString())}`,
      },]);

      await channel.send({
        content: `Congratulations to the following winner(s):\n${winners.map((user) => user.toString()).join(", ")}`,
      }).catch(() => {
        //.
      })
    }

    if (result.active) {
      array.push(this.client.managers.database.models.giveaway.update(result.id, {
        active: false
      }));
    }

    array.push(...[msg
      .edit({
        content: "🎉 Giveaway Ended 🎉", embeds: [embed],
      })
      .catch(() => {
        //.
      })]);

    if (gData.giveaway.threads && channel
      .permissionsFor(guild.members.me)
      .has(require("discord.js").PermissionsBitField.Flags.ManageThreads)) array.push(channel.threads
      .create({
        name: `Giveaway Claim - ID: ${result.id}`,
        type: require("discord.js").ChannelType.PrivateThread,
        reason: "Allowing giveaway winners to claim items.",
      })
      .then((c) => c.send({
        embeds: [this.client.managers.embed
          .custom()
          .setColor(this.client.config.colors.default)
          .setTitle("🎉 Giveaway Prize Claiming")
          .setDescription(`<:dot:1260547963764084807> Giveaway Host: <@${result.host}>\n<:dot:1260547963764084807> Giveway Prize: ${result.reward}\n<:dot:1260547963764084807> Giveaway Winners: ${winners.map((user) => user.toString()).join(", ")}\n\n🎉 Congratulations to the above winners! Please use this threads channel to discuss about the prize claiming!`,)
          .setImage("https://media.discordapp.net/attachments/1260494153515536484/1260499715393589360/Galaxies_gw_banner.png?ex=668f8b57&is=668e39d7&hm=05915f3107e393128c886d7b7bab6d11c54ea05e64165fb4edb7d866afc96f72&=&format=webp&quality=lossless",),],
        content: `<@${result.host}> ${winners.map((user) => user.toString()).join(", ")}`,
      }),),);

    await Promise.all(array);
  }

  /**
   *
   * @param {number} ended Ended
   * @param {string} prize Prize
   * @param {string} winners Winners
   * @param {string} host Host
   * @param {number} time Time
   * @param {number} date Date
   * @param {Array} roleReq Role Requirement
   */
  fetchEmbed(ended, prize, winners, host, time, date, roleReq) {
    const _type = ended ? "Ended" : "End Time";

    const text = "React with 🎉 to participate in this giveaway!";
    const humanize = Math.round((time + date) / 1000);

    return this.client.managers.embed
      .custom()
      .setDescription(text)
      .setTitle(`<:giveaway:1260545622415642724> ${prize}`)
      .addFields([{
        name: "__Information__",
        value: `<:dot:1260547963764084807> Winner(s): **${winners}**\n<:dot:1260547963764084807> Hosted By: ${host}\n<:dot:1260547963764084807> ${_type}: ${ended ? "Ended" : `<t:${humanize}:D> <t:${humanize}:T>`}\n${roleReq.length > 0 ? `<:dot:1260547963764084807> Required Roles: ${roleReq.map((c) => `<@&${c}>`).join(" | ")}` : ""}`,
      },])
      .setColor(this.client.config.colors.default)
      .setImage("https://media.discordapp.net/attachments/1260494153515536484/1260499715393589360/Galaxies_gw_banner.png?ex=668f8b57&is=668e39d7&hm=05915f3107e393128c886d7b7bab6d11c54ea05e64165fb4edb7d866afc96f72&=&format=webp&quality=lossless",);
  }

  /**
   *
   * @param {string} userId User ID
   * @param {import('discord.js').Guild} guild Guild
   */
  async validateMember(userId, guild) {
    const member = await this.client.util.resolveMember(userId, guild);

    if (!member) return null;

    return member;
  }

  /**
   *
   * @param {import('discord.js').MessageReaction} reaction Reaction
   * @param {import('discord.js').Guild} guild Guild
   * @param {import('discord.js').TextChannel} channel Channel
   * @param {import('discord.js').Message} message Message
   * @param {import('discord.js').User} user User
   */
  async validateGiveawayReaction(reaction, guild, channel, message, user) {
    if (!message.author || message.author.id !== this.client.user.id) return;

    if (!channel.permissionsFor(guild.members.me).has(["ManageMessages"])) return;

    const result = await this.client.managers.database.models.giveaway.model.findOne({
      where: {
        id: message.id, guildid: guild.id
      }
    });

    if (!result || !result.active) return;

    if (![reaction.emoji.name, reaction.emoji.id].includes("🎉")) return;

    await user
      .send({
        embeds: [this.client.managers.embed
          .custom()
          .setTitle("<:tick:1286334773379334267> Your Entry Has Been Approved <:tick:1286334773379334267>",)
          .setColor(this.client.config.colors.default)
          .setDescription(`Your entry to this [giveaway](https://discord.com/channels/${guild.id}/${channel.id}/${message.id}) has been approved.\n\n[Vote for Us](${this.client.config.clientInfo.vote}) | [Support Server](${this.client.config.clientInfo.supportserver}) | [Galaxies's Website](${this.client.config.clientInfo.website})`,),],
      })
      .catch((err) => {
        console.log(err);
      });
  }

  /**
   *
   * @param {Object} config
   * @returns {{blacklistedRoles: *[], bypassRoles: *[], bonusRole: *[]}}
   */
  getConfigRoles(config) {
    const premium = config.premium.status;

    const blacklistedRoles = config.giveaway.giveaway_blacklist.slice(0, premium ? config.giveaway.giveaway_blacklist.length : 1,);
    const bypassRoles = config.giveaway.giveaway_bypass.slice(0, premium ? config.giveaway.giveaway_bypass.length : 1,);
    const bonusRole = config.giveaway.giveaway_bonus.slice(0, premium ? config.giveaway.giveaway_bonus.length : 10,);

    return {
      blacklistedRoles, bypassRoles, bonusRole,
    };
  }

  /**
   *
   * @param {import('discord.js').ReactionEmoji} reaction
   * @param {import('discord.js').Guild} guild
   * @param {import('discord.js').TextChannel} channel
   * @param {import('discord.js').Message} message
   * @param {import('discord.js').GuildMember} member
   * @param {Object} res
   * @returns {Promise<void>}
   */
  async handleReactionRole(reaction, guild, channel, message, member, res) {
    const hasReactionMessage = await this.client.managers.database.models.reactionrole.get(`${guild.id}_${channel.id}_${message.id}`);

    if (!hasReactionMessage) return;

    const FindEmoji = hasReactionMessage.roles.find(c => c.emojiid === (reaction.emoji.id || reaction.emoji.name));

    if (!FindEmoji) return;

    const role = guild.roles.cache.get(FindEmoji.roleid);
    if (!role || role.position >= guild.members.me.roles.highest) return;

    if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role)

      if (res.reactionreply) await member.user.send({content: `✅ I have removed the **${role.name}** Role from you in **${role.guild.name}**`}).catch(() => {
      })
    } else {
      await member.roles.add(role)

      if (res.reactionreply) await member.user.send({content: `✅ I have added the **${role.name}** Role to you in **${role.guild.name}**`}).catch(() => {
      })
    }
  }

  /**
   *
   * @param {Object} config
   * @param {import('discord.js').Message} message
   * @returns {Promise<void>|void|string}
   */
  async handleCustomCommand(config, message) {
    const {customcmd, premium} = config;

    if (!customcmd.status) return;

    let block = false;
    const newBlacklist = customcmd.custom_blacklist.slice(0, premium.status ? customcmd.custom_blacklist.length : 2,);

    for (const id of newBlacklist) {
      const role = message.guild.roles.cache.get(id);

      if (!role) continue;

      if (message.member.roles.cache.has(id)) block = true;
    }

    if (block) return;

    const newObject = customcmd.customs.slice(0, premium.status ? customcmd.customs.length : 2,);
    const object = newObject.find((obj) => obj.identifier.toLowerCase() === message.args.shift().toLowerCase(),);

    if (!object) return;

    const sendOptions = {};

    if (!object.reply.content) return message.reply({
      content: "This Custom Command is outdated and is missing the `content` property, and thus will not execute.\nPlease delete this command, and create a new one."
    }).catch(_e => "Failed")

    if (object.type === 'embed') {
      sendOptions.embeds = [new EmbedBuilder(object.reply.content).setDescription(object.reply.content.description || "\u200B")];
    } else if (object.type === 'traditional') {
      sendOptions.content = object.reply.content
    } else return;

    if (!message || !message.channel) return;

    return message.reply(sendOptions).catch(_e => "Failed");
  }

  /**
   *
   * @param {import('../Client')} client
   * @param {import('discord.js').Message} message
   * @param {Object} afk
   * @param {Object} mention
   * @returns {Promise<void>}
   */
  async handleAFK(client, message, afk, mention) {
    if (message.author.bot) return;

    const authLocale = i18next.getFixedT((await message.author.fetchProfile()?.locales) || "en-US",);

    if (afk) {
      const {guild, author, member} = message;
      const time = moment(parseInt(afk.time));
      const toReadable = time.from(moment(), true);
      const text = [];
      const channel = message.channel ?? (await client.channels.fetch(message.channelId).catch(() => {
      }));

      for (const pings of afk.pings) {
        text.push(`${pings.author.tag} | [${authLocale("events:interactionResponse.message.afk.rtm")}](https://discord.com/channels/${guild.id}/${pings.channelId}/${pings.messageId})`,);
      }
      await member.deleteAFK();

      const pagination = client.util.page(text, 5, "\n");
      let {results, page, pages} = pagination;

      const embed = client.managers.embed
        .custom()
        .setAuthor(authLocale("events:interactionResponse.message.afk.embed.title"), author.avatarURL({dynamic: true}),)
        .setDescription(`${results[page - 1] || authLocale("events:interactionResponse.message.afk.embed.nData")}`,)
        .setFooter({
          text: authLocale("events:interactionResponse.message.afk.embed.footer", {
            username: author.tag, page: String(page), pages: String(pages)
          },), iconURL: author.avatarURL({dynamic: true}),
        })
        .setColor(client.config.colors.default);

      const txt = authLocale("events:interactionResponse.message.afk.btns");
      const rb1 = new ActionRowBuilder().addComponents([new ButtonBuilder()
        .setCustomId("Del")
        .setLabel(authLocale("events:interactionResponse.message.afk.btns")[0])
        .setStyle(ButtonStyle.Danger),]);
      const rb2 = new ActionRowBuilder();

      for (const x of txt) rb2.addComponents([new ButtonBuilder()
        .setCustomId(x)
        .setLabel(x)
        .setStyle(x === "Del" ? ButtonStyle.Danger : ButtonStyle.Primary),]);

      if (!channel
        .permissionsFor(guild.members.me)
        .has(PermissionsBitField.Flags.SendMessages)) return;

      const msg = await message
        .reply({
          content: authLocale("events:interactionResponse.message.afk.remAfk", {
            time: toReadable, pTimes: afk.pings.length.toString(), plural: `time${afk.pings.length <= 1 ? "" : "s"}`,
          }), embeds: !text.length ? [] : [embed], components: !text.length ? [] : pages === 1 ? [rb1] : [rb2],
        })
        .catch(client.logger.error);

      if (!text.length) return;

      const collector = msg.createMessageComponentCollector({
        time: 60000,
      });

      collector.on("collect", async (i) => {
        await i.deferUpdate();

        if (i.user.id !== author.id) return;
        const name = i.customId.toLowerCase();

        switch (name) {
          case "del":
            await msg.edit({
              embeds: [], components: [],
            });
            collector.stop("del");

            break;
          case "first":
            page = 1;
            break;
          case "back":
            page--;
            break;
          case "next":
            page++;
            break;
          case "last":
            page = pages;
            break;
        }
        if (page <= 0) {
          page = pages;
        } else if (page > pages) {
          page = 1;
        }

        embed.setDescription(`${results[page - 1] || authLocale("events:interactionResponse.message.afk.embed.nData")}`,);

        if (name !== "del") await msg.edit({embeds: [embed]});
      });

      collector.on("end", (collected, reason) => {
        if (reason === "time") return msg
          .edit({
            components: [],
          })
          .catch(() => {
          });
      });
    } else if (mention) {
      mention.pings.push({
        channelId: message.channel.id, messageId: message.id, author: message.author,
      });
      await message.mentions.members.first()?.updateAFK(mention);

      message.reply(authLocale("events:interactionResponse.message.afk.curAfk", {
        reason: mention.reason,
      }),);
    }
  }

  /**
   *
   * @param {import('../Client')} client
   * @param {import('discord.js').Message} message
   * @param {Object} config
   * @returns {Promise<void>}
   */
  async handleLevel(client, message, config) {
    if (!config.levels.status) return;

    const {author, guild, member} = message;

    if (!author || !guild || !member) return;

    const LevelProfile = (await client.managers.database.models.levelprofile.model.findOne({
      where: {
        guildid: guild.id, userid: author.id
      }
    })) || (await client.managers.database.models.levelprofile.create(`${guild.id}_${author.id}`, guild.id, author.id));

    if (!LevelProfile) return;

    const level = Math.floor(0.1 * Math.sqrt(LevelProfile.xp));

    if (level >= 1000 || member.roles.cache.hasAny(...config.levels.ignoreRole) || config.levels.ignoreChannel.includes(message.channel.id)) return;

    const key = `${guild.id}_${author.id}`;
    const time = await client.managers.database.redis.getKey(key, true);
    const cooldown = 60000;

    if (time && time.time + cooldown > Date.now()) return;
    const base = Math.floor(Math.random() * 60) + 1;
    const random = member.roles.cache.hasAny(...config.levels.boostRole) || config.levels.boostChannel.includes(message.channel.id) ? base * config.levels.multiplier : base;

    await client.managers.database.redis.setKey(key, {time: Date.now()}, cooldown,);

    const SaveData = await client.managers.database.models.levelprofile.update(`${guild.id}_${author.id}`, {
      xp: LevelProfile.xp + random,
    });

    if (!SaveData) return this.client.logger.error(`U${author.id} @ G${guild.id}'s new XP was not saved. Please handle this promptly.`,);

    const xpAfter = LevelProfile.xp + random;
    const nextLevel = Math.floor(0.1 * Math.sqrt(xpAfter));

    if (level < nextLevel) {
      if (!config.levels.lvlmsg) return;

      const channel = config.levels.channel ? guild.channels.cache.get(config.levels.channel) : message.channel;

      if (!channel) return;

      await channel.send({
        content: `${author.toString()}, you have leveled up to ${nextLevel}. Congratulations!`,
      });
    }

    if (config.levels.rewards[String(nextLevel)]) {
      const mode = config.levels.rewardMode === "tree" ? "tree" : "refresh";

      if (mode === "refresh") {
        for (const x of Object.keys(config.levels.rewards)) {
          const role = guild.roles.cache.get(config.levels.rewards[x]);

          if (!role) continue;

          await member.roles.remove(config.levels.rewards[x]).catch(() => {
          });
        }
      }

      const grantRole = guild.roles.cache.get(config.levels.rewards[String(nextLevel)],);

      if (!grantRole) return;

      await member.roles
        .add(config.levels.rewards[String(nextLevel)])
        .catch(() => {
        });
    }
  }

  /**
   *
   * @param {import('../Client')} client
   * @param {import('discord.js').GuildMember} member
   * @param {Object} config
   * @returns {Promise<void>}
   */
  async handleMemberJoin(client, member, config) {
    const premium = config.premium.status;

    const {guild, user} = member;
    const {alt} = config;

    const requiredAge = alt.alt_age;
    const time = Date.now() - member.user.createdTimestamp;

    const age = time / (1000 * 60 * 60 * 24);
    const isYoung = age < requiredAge;
    const channel = client.channels.cache.get(alt.alt_log);

    const role = isYoung ? alt.alt_role ? `<@&${alt.alt_role}>` : '' : '';

    const ageData = moment.duration(time).format('Y [year(s), ] M [month(s), ] D [day(s), ] H [hour(s), ] m [minute(s), ] s [second(s).]');

    const embed = client.managers.embed.custom()
      .setTitle(isYoung ? "**ALT Account Detected**" : "Member Joined!")
      .setDescription(isYoung ? `**${member.user.username}** has just joined and was younger than **${requiredAge}** days!` : `${member.user.username} has just joined and was older than **${requiredAge}** days!`)
      .setColor(isYoung ? '#FB3737' : '#9AFE9A')
      .addFields([{
        name: "Member Username", value: `${member.toString()} - ${member.user.username}`, inline: true
      }, {name: "Member ID", value: member.user.id, inline: true}, {
        name: "Created On", value: `<t:${Math.round(user.createdTimestamp / 1000)}:F>`
      }, {name: "Account Age", value: ageData}, {name: "Join Position", value: member.guild.memberCount.toString()}])

    if (this.validateChannel(channel, guild)) {
      const options = {embeds: [embed]}
      if (role) options.content = role;
      await channel.send(options).catch(() => {
      })
    }

    const bypassIds = alt.alt_bypass.slice(0, premium ? alt.alt_bypass : 10);
    const banAge = alt.alt_ban_age;
    const banMsg = premium ? alt.alt_ban_message : null;
    const kickAge = alt.alt_kick_age;
    const kickMsg = alt.alt_kick_message;

    if (bypassIds.includes(user.id) && this.validateChannel(channel, guild) && (banAge || kickAge)) {
      await channel.send({
        embeds: [client.managers.embed.custom().setDescription(`${member.user.username} joined without getting punished as they're under the bypass filter list.`)]
      })

      return;
    }

    if (banAge && age < banAge && member.bannable) {
      const message = banMsg?.replace('{{guildName}}', guild.name) || `You have been banned from ${guild.name} due to being a suspicious account.`

      await member.send({embeds: [client.managers.embed.custom().setDescription(message)]}).catch(() => {
      })

      await member.ban().catch(() => {
      });

      if (this.validateChannel(channel, guild)) {
        await channel.send({
          embeds: [client.managers.embed.custom().setDescription(`I have banned ${member.user.username} as their account age was younger than ${banAge} days.`)]
        }).catch(() => {
        })
      }
    } else if (kickAge && age < kickAge && member.kickable) {
      const message = kickMsg?.replace("{{guildName}}", guild.name) || `You have been kicked from ${guild.name} due to being a suspicious account.`

      member.send({embeds: [client.managers.embed.custom().setDescription(message)]}).catch(() => {
      })

      await member.kick().catch(() => {
      })

      if (this.validateChannel(channel, guild)) {
        await channel.send({
          embeds: [client.managers.embed.custom().setDescription(`I have kicked ${member.user.username} as their account age was younger than ${kickAge} days.`)]
        }).catch(() => {
        })
      }
    }
  }

  /**
   *
   * @param {import('discord.js').TextChannel} channel
   * @param {import('discord.js').Guild} guild
   * @returns {*}
   */
  validateChannel(channel, guild) {
    return channel && (channel.isTextBased() && channel.permissionsFor(guild.members.me).has(['SendMessages', 'EmbedLinks']))
  }

  /**
   *
   * @param {import('../Client')} client
   * @param {import('discord.js').Message} message
   * @param {Object} res
   * @returns {Promise<void>}
   */
  async handleSticky(client, message, res) {
    if (!res) return;

    const channel = message.channel ?? await client.channels.fetch(message.channelId).catch(() => {
    });
    const {premium} = res;

    if (!channel) return;

    if (!res.stickymsg[channel.id]) return;
    if (!res.stickymsg[channel.id].enabled) return;

    const permissions = channel.permissionsFor(message.guild.members.me);

    if (!permissions.has(PermissionsBitField.Flags[list[0]]) || !permissions.has(PermissionsBitField.Flags[list[1]]) || !permissions.has(PermissionsBitField.Flags[list[2]]) || !permissions.has(PermissionsBitField.Flags[list[3]])) return;

    let count = await client.managers.database.redis.getKey(`sticky:${message.guild.id}:${channel.id}`) || 1;
    await client.managers.database.redis.setKey(`sticky:${message.guild.id}:${channel.id}`, count + 1);

    const textAmountLimit = premium.status ? res.stickymsg[channel.id].textAmount : 5;
    const attachAmountLimit = premium.status ? res.stickymsg[channel.id].attachAmount : 2;

    if (count >= textAmountLimit || message.attachments.size >= attachAmountLimit) {
      await client.managers.database.redis.setKey(`sticky:${message.guild.id}:${message.channel.id}`, 1);

      const previousStick = await channel.messages.fetch(res.stickymsg[channel.id].lastSticked).catch(() => false);
      if (previousStick && "delete" in previousStick) {
        try {
          previousStick.delete();
        } catch { /* do nothing here */ }
      }

      const newOriginal = await channel.send({
        content: `**__${res.stickymsg[channel.id].name || "Sticky Message"}__**\n\n${res.stickymsg[channel.id].content}`
      }).catch(() => false)

      if (!newOriginal) return;

      res.stickymsg[channel.id].lastSticked = newOriginal.id;
      await message.guild.updateConfig({
        stickymsg: res.stickymsg
      })
    }
  }

  /**
   *
   * @param {import('discord.js').MessageReaction} reaction
   * @param {Object} config
   * @returns {Promise<Awaited<unknown>[]>}
   */
  async handleStarboard(reaction, config) {
    if (!config.starboard.status || !config.starboard.channel) return;
    if (config.starboard.emoji !== (reaction.emoji.id || reaction.emoji.name)) return;

    const StarboardChannel = reaction.message.guild.channels.cache.get(config.starboard.channel);

    if (!StarboardChannel) return;

    const IsReactedMessageStarMessage = !!await this.client.managers.database.models.starboard.model.findOne({
      where: {
        starboardmessage: reaction.message.id
      }
    })

    if (IsReactedMessageStarMessage) return;

    const tempList = await reaction.users.fetch().catch(() => {
    })

    if (!tempList) return;

    const List = config.starboard.countOp ? tempList.toJSON() : tempList.toJSON().filter(c => c.id !== reaction.message.author.id)

    const StarboardProfile = await this.client.managers.database.models.starboard.get(reaction.message.id);

    if (List.length < config.starboard.amount) {
      if (!StarboardProfile) return;

      return await Promise.all([
        this.client.managers.database.models.starboard.delete(reaction.message.id),
        StarboardChannel.messages.fetch(StarboardProfile.starboardmessage).then(c => c.delete()).catch(() => {
        })
      ])
    }

    const StarboardMessage = this.client.managers.embed.custom()
      .setAuthor(reaction.message.author.tag, reaction.message.author.displayAvatarURL())
      .setColor("Yellow")
      .setDescription(`${reaction.message.content}\n\n**[JUMP TO MESSAGE](${reaction.message.url})**`)

    if (reaction.message.attachments.toJSON().filter(a => a.contentType.includes("image")).length) StarboardMessage.setImage(reaction.message.attachments.toJSON().filter(a => a.contentType.includes("image"))[0].attachment)

    if (!StarboardProfile) {
      await StarboardChannel.send({
        embeds: [StarboardMessage], content: `:star: ${List.length} | ${reaction.message.channel.toString()}`
      }).then(async m => {
        await this.client.managers.database.models.starboard.create(reaction.message.id, reaction.message.guild.id, reaction.message.channel.id, m.id, List.length, Date.now());
      })
    } else {
      const message = await StarboardChannel.messages.fetch(StarboardProfile.starboardmessage).catch(() => {
      });

      if (!message) return;

      await message.edit({
        content: `:star: ${List.length} | ${reaction.message.channel.toString()}`
      })

      await this.client.managers.database.models.starboard.update(reaction.message.id, {
        stars: List.length
      })
    }
  }
};
