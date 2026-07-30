/* eslint-disable no-undef */
const {
  PermissionsBitField,
  ChannelType,
  CommandInteraction,
} = require("discord.js");
const Event = require("../../Structures/Event");
const {
  RESTJSONErrorCodes,
  InteractionType,
} = require("discord-api-types/v10");
const i18next = require("i18next");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "interactionCreate",
      disabled: false,
      trigger: "on",
      type: "client",
    });
  }

  async callback(interaction) {
    const {member, user} = interaction;
    const channel =
      interaction.channel ??
      (await this.client.channels.fetch(interaction.channelId).catch(() => {
      }));
    const guild =
      interaction.guild ??
      (await this.client.guilds.fetch(interaction.guildId).catch(() => {
      }));

    if ([ChannelType.DM, ChannelType.GuildForum].includes(channel.type)) return;
    if (!channel || !guild) return;

    const gData = await this.client.managers.database.models.guilds.fetch(guild.id);
    const glb = await this.client.managers.database.models.global.fetch("global")
    const uData = await this.client.managers.database.models.profiles.fetch(user.id)
    const locale = (global.t = i18next.getFixedT(uData?.locales || "en-US"));

    if (interaction.isChatInputCommand() || interaction.isMessageContextMenuCommand()) {
      const cmd = this.client.commands.get(interaction.commandName);

      if (!cmd) return;

      if (this.client.util.getCurrentOffenseLevel(uData) === 4 && !user.owner)
        return interaction.reply({
          embeds: [this.blacklisted(uData, interaction, locale)],
        });

      if (this.client.util.getCurrentOffenseLevel(gData) === 4 && !user.owner)
        return interaction.reply({
          embeds: [this.guildBlacklisted(gData, interaction, locale)],
        });

      if (cmd.devOnly) {
        if (!user.owner) return interaction.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              locale("events:ownerOnly"),
              locale,
            ),
          ],
        });

        const missing = [];
        if (!uData.tags.includes("*")) {
          for (const tags of cmd.requiredDevTags) {
            if (!uData.tags.includes(tags)) missing.push(tags);
          }

          if (missing.length) return interaction.reply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                `You are missing the following Developer Tags to execute this command!\nMissing Tags: ${missing.join(" | ")}`,
                locale()
              ),
            ],
          });

        }
      }

      if (
        glb.disabledcategories.includes(cmd.category.toLowerCase()) &&
        !user?.owner &&
        !glb.bypass.find(u => (u.userId === interaction.user.id && (u.bypasses.find(b => (b.where === '*' || b.where === interaction.guild.id) && (b.bypassTypes.includes("category_bypass") || b.bypassTypes.includes("*"))))))
      )
        return interaction.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              locale("events:catDisabledGlob"),
              locale,
            ),
          ],
        });
      if (
        glb.disabledcmds.includes(cmd.name) &&
        !user?.owner &&
        !glb.bypass.find(u => (u.userId === interaction.user.id && (u.bypasses.find(b => (b.where === '*' || b.where === interaction.guild.id) && (b.bypassTypes.includes("command_bypass") || b.bypassTypes.includes("*"))))))
      )
        return interaction.reply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              locale("events:cmdDisabledGlob"),
              locale,
            ),
          ],
        });

      try {
        const search = await gData.disabled.commands.find(
          (str) => cmd.name.toLowerCase() === str,
        );
        if (
          search &&
          !user?.owner &&
          !glb.bypass.find(u => (u.userId === interaction.user.id && (u.bypasses.find(b => (b.where === '*' || b.where === interaction.guild.id) && (b.bypassTypes.includes("command_bypass") || b.bypassTypes.includes("*"))))))
        )
          return interaction.reply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                locale("events:cmdDisabledGui"),
                locale,
              ),
            ],
          });

        if (
          gData.disabled.categories.includes(cmd.category.toLowerCase()) &&
          !user?.owner &&
          !glb.bypass.find(u => (u.userId === interaction.user.id && (u.bypasses.find(b => (b.where === '*' || b.where === interaction.guild.id) && (b.bypassTypes.includes("category_bypass") || b.bypassTypes.includes("*"))))))
        )
          return interaction.reply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                locale("events:catDisabledGui"),
                locale,
              ),
            ],
          });

        if (cmd.nsfw && !channel.nsfw)
          return interaction.reply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                locale("events:nsfwOnly"),
                locale,
              ),
            ],
          });

        const userperms = cmd.userPermissions;
        const botPerms = cmd.botPermissions;

        if (userperms) {
          const missing = [];
          const permissions = channel.permissionsFor(member);
          for (const perm of userperms) {
            if (
              !permissions.has(PermissionsBitField.Flags[perm]) &&
              !glb.bypass.find(u => (u.userId === interaction.user.id && (u.bypasses.find(b => (b.where === '*' || b.where === interaction.guild.id) && (b.bypassTypes.includes("permission_bypass") || b.bypassTypes.includes("*"))))))
            ) {
              missing.push(perm);
            }
          }
          if (missing.length)
            return interaction.reply({
              embeds: [
                this.client.managers.embed.error.missingPerms(
                  missing.join(", "),
                  locale,
                ),
              ],
            });
        }

        if (botPerms) {
          const missing = [];
          const permissions = channel.permissionsFor(guild.members.me);

          for (const perm of botPerms) {
            if (!permissions.has(PermissionsBitField.Flags[perm])) {
              missing.push(perm);
            }
          }
          if (missing.length)
            return interaction.reply({
              embeds: [
                this.client.managers.embed.error.clientMissingPerms(
                  missing.join(","),
                  locale,
                ),
              ],
            });
        }

        await cmd.execute(interaction, gData, locale);

        const string = `Received (Slash Command) ${interaction.commandName}, U${user.id}, G${guild.id}`;

        this.client.logger.log(`CommandProcessor ${interaction.id}`, string);
        this.client.managers.webhook.sendWebhook(
          this.client.config.webhook.cmd,
          {
            content: `[Process ${process.pid}] [CommandProcessor ${interaction.id}] » ${string}`,
          },
        );
      } catch (e) {
        if ([RESTJSONErrorCodes.UnknownInteraction].includes(e.code)) return;
        this.client.logger.error(e.stack);

        this.client.managers.webhook.sendWebhook(
          this.client.config.webhook.cmd,
          {
            content: `[Process ${process.pid}] [CommandProcessor ${interaction.id}] [Error Encountered] » ${interaction.commandName}, U${user.id}, G${guild.id}`,
          },
        );

        await this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.faultyError(e, locale)],
        });

        this.client.managers.webhook.sendWebhook(
          this.client.config.webhook.error,
          {
            embeds: [
              this.client.managers.embed
                .custom()
                .setColor(this.client.config.colors.failed)
                .setDescription(`**Command Error:**\n\n${e.stack || e}`),
            ],
          },
        );
      }
    } else if (interaction.isModalSubmit()) {
      const modal = this.client.modals.get(interaction.customId.split(":")[0]);

      if (!modal)
        return interaction.reply({
          content: `${this.client.config.emotes.error} Oops! Looks like you found a Modal that has not been programmed!\nPlease report this to the Developers at ${this.client.config.clientInfo.supportserver}`,
        });

      if (interaction.type !== InteractionType.ModalSubmit) return;

      if (modal.disabled && !user.owner) return;
      if (modal.devOnly && !user.owner) return;

      await modal.run(interaction, locale);
    }
  }

  blacklisted(prof, int, t) {
    return this.client.managers.embed
      .custom()
      .setAuthor({
        name: int instanceof CommandInteraction ? int.user.tag : int.author.tag,
        iconURL:
          int instanceof CommandInteraction
            ? int.user.avatarURL({dynamic: true})
            : int.author.avatarURL({dynamic: true}),
      })
      .setDescription(t("events:uBlacklist"))
      .setColor(this.client.config.colors.failed);
  }

  guildBlacklisted(prof, int, t) {
    return this.client.managers.embed
      .custom()
      .setAuthor({
        name: int instanceof CommandInteraction ? int.user.tag : int.author.tag,
        iconURL:
          int instanceof CommandInteraction
            ? int.user.avatarURL({dynamic: true})
            : int.author.avatarURL({dynamic: true}),
      })
      .setDescription(t("events:gBlacklist"))
      .setColor(this.client.config.colors.failed);
  }
};
