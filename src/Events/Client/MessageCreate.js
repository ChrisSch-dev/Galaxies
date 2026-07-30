/* eslint-disable no-undef */
const Event = require("@structures/Event");
const { ChannelType } = require("discord.js");
const i18next = require("i18next");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "messageCreate",
      trigger: "on",
      disabled: false,
      type: "client",
    });
  }

  async callback(message) {
    if (this.client.ws.status !== 0) return;
    if (
      [ChannelType.DM, ChannelType.GuildForum, ChannelType.GuildAnnouncement].includes(message.channel.type) ||
      message.system ||
      message.author.bot
    )
      return;

    const gData = await this.client.managers.database.models.guilds.fetch(message.guild.id);
    const afk = await message.member?.getAFK();
    const mention = await message.mentions.members.first()?.getAFK();

    if (!gData) return;
    if (gData.blacklist.status) return;

    await Promise.all([
      this.client.managers.guild.handleSticky(this.client, message, gData),
      this.client.managers.guild.handleAFK(this.client, message, afk, mention),
      this.client.managers.guild.handleLevel(this.client, message, gData)
    ]);

    if (message.content.match(RegExp(`^<@!?${this.client.user.id}>$`)))
      return message.channel.send({
        embeds: [await this.mention(message)],
      });

    if (
      !message.content.startsWith(this.client.config.prefix)
    )
      return;
    const args = message.args;
    const cmd = args.shift().toLowerCase();
    const get = this.client.commands.get(cmd);

    const prof = await this.client.managers.database.models.profiles.fetch(message.author.id);
    const getPreferredLocale = i18next.getFixedT(prof.locales || "en-US");

    if (get && get.type === "text" && message.author?.owner) {
      try {
        const missing = [];
        if (get.devOnly && !prof.tags.includes("*")) {
          for (const tags of get.requiredDevTags) {
            if (!prof.tags.includes(tags)) missing.push(tags);
          }
        }

        if (missing.length)
          return message.reply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                `You are missing the following Developer Tags to execute this command!\nMissing Tags: ${missing.join(" | ")}`,
                getPreferredLocale
              ),
            ],
          });

        await get.runLegacy({
          res: gData,
          args,
          message,
          t: getPreferredLocale,
        });

        const string = `Received (Text Command) ${cmd}, U${message.author.id}, G${message.guild.id}`;

        this.client.logger.log("CommandProcessor", string);
        this.client.managers.webhook.sendWebhook(
          this.client.config.webhook.cmd,
          {
            content: `[Process ${process.pid}] [CommandProcessor] » ${string}`,
          },
        );
      } catch (err) {
        this.client.logger.error(err.stack);

        message.reply({
          embeds: [
            this.client.managers.embed.error.faultyError(
              err,
              getPreferredLocale,
            ),
          ],
        });

        this.client.managers.webhook.sendWebhook(
          this.client.config.webhook.error,
          {
            embeds: [
              this.client.managers.embed
                .custom()
                .setColor(this.client.config.colors.failed)
                .setDescription(`**Command Error:**\n\n${err.stack || err}`),
            ],
          },
        );
      }
    } else {
      await this.client.managers.guild.handleCustomCommand(gData, message);
    }
  }

  async mention(message) {
    const getPreferredLocale = i18next.getFixedT(
      (await message.author.fetchProfile()?.locales) || "en-US",
    );

    return this.client.managers.embed
      .custom()
      .setAuthor({
        name: message.author.tag,
        iconURL: message.author.avatarURL({
          dynamic: true,
        }),
      })
      .setDescription(getPreferredLocale("events:mentionMsg"))
      .setThumbnail(
        message.author.avatarURL({
          dynamic: true,
        }),
      )
      .setColor(this.client.config.colors.default);
  }
};
