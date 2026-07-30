const Command = require("../../../Structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");
const TimeManipulation = require("../../../Utils/TimeManipulaton");
const i18next = require("i18next");
const humanizeDuration = require("humanize-duration");
const {MessageFlags} = require('discord.js')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "mute",
      description: "Mutes the specified user",
      category: "Moderation",
      userPermissions: ["ManageMessages"],
      botPermissions: ["ManageRoles"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addUserOption((opt) =>
        opt.setName("target").setDescription("Select a user").setRequired(true),
      )
      .addStringOption((opt) =>
        opt
          .setName("reason")
          .setDescription("Reason for issuing this mute")
          .setRequired(false),
      )
      .addStringOption((opt) =>
        opt
          .setName("duration")
          .setDescription(
            "Length of this mute (Leave empty to mute permanently)",
          )
          .setRequired(false),
      )
      .addBooleanOption((opt) =>
        opt
          .setName("silent")
          .setDescription("Whether to conduct this action silently")
          .setRequired(false),
      )
      
    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    const user = interaction.options.getMember("target");
    const reason =
      interaction.options.getString("reason") || "No Reason Specified";
    const duration = interaction.options.getString("duration");

    await interaction.deferReply(interaction.options.getBoolean("silent") ? {flags: MessageFlags.Ephemeral} : {});

    const author = await interaction.guild.members.fetch(interaction.user.id);

    const rand = `mute_${this.client.util.snowflake}`;

    const isMuted = async () => {
      const db = await this.client.managers.database.models.infractions.model.findAll({
        where: {
          userid: user.id,
          guildid: interaction.guild.id,
          infractionactive: true
        }
      })

      return {
        status: !!db.length,
        infractions: db,
      };
    };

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
            t,
          ),
        ],
      });
    if (user.id === interaction.guild.ownerID)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishOwn"),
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
    if (user.id === this.client.user.id)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.punishClient"),
            t,
          ),
        ],
      });
    if (!res.muterole)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.mute.data.nMrSet"),
            t,
          ),
        ],
      });
    if (!interaction.guild.roles.cache.get(res.muterole))
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.mute.data.pMrNotFound"),
            t,
          ),
        ],
      });
    if ((await isMuted()).status)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.mute.data.alrdyMuted"),
            t,
          ),
        ],
      });
    if (
      duration &&
      (!TimeManipulation.timeStringToMS(duration) ||
        TimeManipulation.timeStringToMS(duration) < 60000)
    )
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:moderation.mute.data.invalidTimeString"),
            t,
          ),
        ],
      });

    try {
      await user.roles.add(res.muterole)
    } catch (err) {
      console.log(err);

      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError("Something went wrong while trying to give the user the Muted Role.", t)
        ]
      })
    }

    await Promise.all([
      user.createCase(
        rand,
        interaction.user.id,
        reason,
        true,
        "mute",
        Date.now(),
        duration ? TimeManipulation.timeStringToMS(duration) : null,
      ),
    ]).catch((err) => {
      console.log(err);

      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
        ],
      });
    });

    const victimLocale = i18next.getFixedT(
      (await user.user.fetchProfile(true).locales) || "en-US",
    );

    await user
      .send({
        content: victimLocale("commands:moderation.mute.data.dmMsg", {
          gName: interaction.guild.name,
          mod: interaction.user.toString(),
          reason,
          dur: duration
            ? humanizeDuration(TimeManipulation.timeStringToMS(duration))
            : t("commands:moderation.permanent"),
        }),
      })
      .catch(() => {
      });

    const reply = this.client.managers.embed
      .custom()
      .setAuthor({
        name: t("commands:moderation.mute.data.embed.title"),
        iconURL: interaction.guild.iconURL({dynamic: true}),
      })
      .setDescription(
        t("commands:moderation.mute.data.embed.description", {
          victim: user.user.toString(),
          reason,
          dur: duration
            ? humanizeDuration(TimeManipulation.timeStringToMS(duration))
            : t("commands:moderation.permanent"),
        }),
        interaction.guild.iconURL({
          dynamic: true,
        }),
      )
      .setColor(this.client.config.colors.failed);

    await this.client.util.safeReply(interaction, {embeds: [reply]});
  }
};
