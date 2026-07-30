/* eslint-disable no-unused-vars */
const Command = require("@structures/Command");
const { CommandInteraction, MessageFlags } = require("discord.js");
const { SlashCommandBuilder } = require("@discordjs/builders");
const { ChannelType } = require("discord-api-types/v10");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "channelaccess",
      description:
        "Revokes / Re-Grant a user's access from viewing a certain channel",
      category: "Moderation",
      userPermissions: ["KickMembers"],
      botPermissions: ["ManageChannels"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((opt) =>
        opt
          .setName("re-grant")
          .setDescription("Re-Grants the channel access to the specified user")
          .addUserOption((opt) =>
            opt
              .setName("target")
              .setDescription("Select a user!")
              .setRequired(true),
          )
          .addChannelOption((opt) =>
            opt
              .setName("channel")
              .setDescription("Select a channel!")
              .setRequired(true)
              .addChannelTypes(...[ChannelType.GuildText]),
          )
          .addBooleanOption((opt) =>
            opt
              .setName("silent")
              .setDescription("Whether to conduct this action silently")
              .setRequired(false),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("revoke")
          .setDescription("Removes the channel access from the specified user")
          .addUserOption((opt) =>
            opt
              .setName("target")
              .setDescription("Select a user!")
              .setRequired(true),
          )
          .addChannelOption((opt) =>
            opt
              .setName("channel")
              .setDescription("Select a channel!")
              .setRequired(true)
              .addChannelTypes(...[ChannelType.GuildText]),
          )
          .addBooleanOption((opt) =>
            opt
              .setName("silent")
              .setDescription("Whether to conduct this action silently")
              .setRequired(false),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("timeout")
          .setDescription("Timeout the specified user")
          .addUserOption((opt) =>
            opt
              .setName("target")
              .setDescription("Select a user!")
              .setRequired(true),
          )
          .addStringOption((opt) =>
            opt
              .setName("length")
              .setDescription("Length of Timeout")
              .setRequired(true)
              .addChoices(
                ...[
                  { name: "revoke", value: "revoke" },
                  { name: "60-seconds", value: "60-seconds" },
                  { name: "5-minutes", value: "5-minutes" },
                  { name: "10-minutes", value: "10-minutes" },
                  { name: "1-hour", value: "1-hour" },
                  { name: "1-day", value: "1-day" },
                  { name: "1-week", value: "1-week" },
                ],
              ),
          )
          .addBooleanOption((opt) =>
            opt
              .setName("silent")
              .setDescription("Whether to conduct this action silently")
              .setRequired(false),
          ),
      )
      
    this.createSlash(builder);
  }
  /**
   *
   * @param {CommandInteraction} interaction
   * @returns
   */
  async execute(interaction, res, t) {
    const opt = interaction.options.getSubcommand();
    const user = interaction.options.getMember("target");
    const chan = interaction.options.getChannel("channel");
    const length = interaction.options.getString("length");

    await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

    const reply = this.client.managers.embed
      .custom()
      .setColor(this.client.config.colors.default);
    const author = await interaction.guild.members.fetch(interaction.user.id);
    const iconURL = interaction.guild.iconURL({ dynamic: true });

    if (!user)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
        ],
      });
    if (user.id === interaction.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishSelf"),
            t,
          ),
        ],
      });
    if (user.id === interaction.guild.ownerID)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderaton.punishOwn"),
            t,
          ),
        ],
      });
    if (author.roles.highest.position <= user.roles.highest.position)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.higherAuthority"),
            t,
          ),
        ],
      });
    if (
      interaction.guild.members.me.roles.highest.position <=
      user.roles.highest.position
    )
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.clientLowerAuthority"),
            t,
          ),
        ],
      });
    if (user.id === this.client.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishClient"),
            t,
          ),
        ],
      });

    if (opt === "re-grant") {
      if (!chan)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("general:cNotFound"),
              t,
            ),
          ],
        });

      const resolve = await chan.permissionOverwrites.resolve(user.id);
      if (!resolve)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:moderation.channelaccess.data.nChanBanned"),
              t,
            ),
          ],
        });

      await resolve.delete().catch((err) => {
        this.client.logger.error(err);
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:moderation.channelaccess.data.errUnbanning"),
              t,
            ),
          ],
        });
      });

      reply
        .setAuthor({
          name: t("commands:moderation.channelaccess.data.chanUnbannedTitle"),
          iconURL,
        })
        .setDescription(
          t("commands:moderation.channelaccess.data.chanUnbannedDesc", {
            user: user.toString(),
            name: chan.toString(),
          }),
        );
    } else if (opt === "revoke") {
      if (!chan)
        return this.client.util.safeReply(interaction, user, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("general:cNotFound"),
              t,
            ),
          ],
        });

      await chan.permissionOverwrites.edit(user.id, {
        ViewChannel: false,
        SendMessages: false,
      });

      reply
        .setAuthor({
          name: t("commands:moderation.channelaccess.data.chanBanned"),
          iconURL,
        })
        .setDescription(
          t("commands:moderation.channelaccess.data.chanBannedDesc", {
            user: user.toString(),
            name: chan.toString(),
          }),
        );
    } else if (opt === "timeout") {
      if (length !== "revoke" && user.isCommunicationDisabled())
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:moderation.channelaccess.data.alrdyTimeout"),
              t,
            ),
          ],
        });

      if (length === "revoke" && !user.isCommunicationDisabled())
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:moderation.channelaccess.data.nTimeout"),
              t,
            ),
          ],
        });

      await user.timeout(
        length === "60-seconds"
          ? 60000
          : length === "5-minutes"
            ? 300000
            : length === "10-minutes"
              ? 600000
              : length === "1-hour"
                ? 3600000
                : length === "1-day"
                  ? 86400000
                  : length === "1-week"
                    ? 604800000
                    : null,
      );

      reply
        .setAuthor({
          name: `${length === "revoke" ? t("commands:moderation.channelaccess.data.timeoutRemTitle") : t("commands:moderation.channelaccess.data.timeoutIssTitle")}`,
          iconURL,
        })
        .setDescription(
          length === "revoke"
            ? t("commands:moderation.channelaccess.data.timeoutRemDesc", {
                user: user.toString(),
              })
            : t("commands:moderation.channelaccess.data.timeoutIssDesc", {
                user: user.toString(),
                length,
              }),
        );
    }

    this.client.util.safeReply(interaction, { embeds: [reply] });
  }
};
