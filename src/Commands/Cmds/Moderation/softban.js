const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const i18next = require("i18next");
const { MessageFlags } = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "softban",
      description:
        "Bans and unbans the specified user and deletes their messages",
      category: "Moderation",
      userPermissions: ["BanMembers"],
      botPermissions: ["BanMembers"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addUserOption((opt) =>
        opt.setName("target").setDescription("Select a user!").setRequired(true)
      )
      .addStringOption((opt) =>
        opt
          .setName("reason")
          .setDescription("Reason for issuing the softban")
          .setRequired(false)
      )
      .addBooleanOption((opt) =>
        opt
          .setName("silent")
          .setDescription("Whether to conduct this action silently.")
          .setRequired(false)
      )
      
    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    const user = interaction.options.getMember("target");
    const reason =
      interaction.options.getString("reason") || "No Reason Specified";
    const author = await interaction.guild.members.fetch(interaction.user.id);

    await interaction.deferReply(interaction.options.getBoolean("silent") ? { flags: MessageFlags.Ephemeral } : {});

    if (!user)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:uNotFound"), t),
        ],
      });

    if (user.id === interaction.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishSelf"),
            t
          ),
        ],
      });
    if (user.id === interaction.guild.ownerID)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishOwn"),
            t
          ),
        ],
      });
    if (author.roles.highest.position <= user.roles.highest.position)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.higherAuthority"),
            t
          ),
        ],
      });
    if (user.id === this.client.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishClient"),
            t
          ),
        ],
      });
    if (!user.bannable)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.softban.data.unable"),
            t
          ),
        ],
      });

    const victimLocale = i18next.getFixedT(
      (await user.user.fetchProfile().locales) || "en-US"
    );

    await interaction.guild.members
      .ban(user, {
        reason: `[Softban] ${interaction.user.tag}: ${reason}`,
        deleteMessageDays: 7,
      })
      .then(async (ban) => {
        await interaction.guild.members.unban(ban.user?.id ?? ban.id);
      });
    await user
      .send(
        victimLocale("commands:moderation.softban.data.dmMsg", {
          gName: interaction.user.username,
          mod: interaction.user.toString(),
          reason,
        })
      )
      .catch(() => {});

    const reply = this.client.managers.embed
      .custom()
      .setAuthor({
        name: t("commands:moderation.softban.data.embed.title"),
        iconURL: interaction.guild.iconURL({ dynamic: true }),
      })
      .setDescription(
        t("commands:moderation.softban.data.embed.description", {
          victim: user.toString(),
          reason,
        }),
        interaction.guild.iconURL({
          dynamic: true,
        })
      )
      .setColor(this.client.config.colors.failed);

    await this.client.util.safeReply(interaction, { embeds: [reply] });
  }
};
