const moment = require("moment");
const Command = require("@structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "customize",
      description: "Customize your Galaxies Profile/Experience",
      category: "General",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((opt) =>
        opt
          .setName("birthday")
          .setDescription("Sets the profile birthday for your profile")
          .addStringOption((opt) =>
            opt.setName("string").setDescription("Birthday").setRequired(true),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("color")
          .setDescription("Sets the Embed Color for /profile command")
          .addStringOption((opt) =>
            opt.setName("string").setDescription("Hex Code").setRequired(true),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("footer")
          .setDescription("Sets the footer for /profile command")
          .addStringOption((opt) =>
            opt
              .setName("string")
              .setDescription("Footer Text")
              .setRequired(true),
          ),
      )
      .addSubcommand((opt) =>
        opt
          .setName("timestamp")
          .setDescription("Sets the Timestamp for /profile command"),
      )
      .addSubcommand((opt) =>
        opt
          .setName("bio")
          .setDescription("Sets the Profile Bio for /profile command"),
      )
      .addSubcommand((opt) =>
        opt
          .setName("language")
          .setDescription("Change the language of the Bot for you")
          .addStringOption((opt) =>
            opt
              .setName("string")
              .setDescription("Language to change to")
              .setRequired(true)
              .addChoices(
                ...[
                  {name: "en-US", value: "en-US"},
                  {name: "zh-TW (Traditional Chinese)", value: "zh-TW"},
                  {name: "zh-Hans (Simplified Chinese)", value: "zh-Hans"},
                ],
              ),
          ),
      )
      
    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();
    const result = await interaction.user.fetchProfile();

    const opt = interaction.options.getSubcommand();
    const str = interaction.options.getString("string");

    const embed = this.client.managers.embed.embed(interaction);

    if (opt === "birthday") {
      const split = str.trim().split("/");
      let [month, day] = split;

      if (!month || !day)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.bdayInputPrompt"),
              t,
            ),
          ],
        });
      if (isNaN(day) || isNaN(month))
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.bdayNotNum"),
              t,
            ),
          ],
        });

      day = parseInt(day);
      month = parseInt(month);

      if (!day || day > 31 || day < 0)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.lessThan1MoreThan31"),
              t,
            ),
          ],
        });
      if (!month || month > 12 || month < 0)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.lessThan1MoreThan12"),
              t,
            ),
          ],
        });
      if (month === 2 && day > 29)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.febMoreThan29"),
              t,
            ),
          ],
        });

      const date = moment(new Date(str));
      if (!date.isValid())
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.invalidDate"),
              t,
            ),
          ],
        });

      result.profile.birthday = date.format("Do MMMM");
      embed.setDescription(
        t("commands:general.customize.data.successBday", {
          date: date.format("Do MMMM"),
        }),
      );
    } else if (opt === "color") {
      if (
        !str.match("(^(#|0x)?([a-fA-F0-9]){6}$)|(^(#|0x)?([a-fA-F0-9]){3}$)")
      ) {
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:general.customize.data.invalidHex"),
              t,
            ),
          ],
        });
      }

      result.profile.color = str;
      embed.setDescription(
        `${this.client.config.emotes.success} ${t("commands:general.customize.data.successHexCode")}`,
      );
    } else if (opt === "footer") {
      result.profile.footer = str;
      embed.setDescription(
        `${this.client.config.emotes.success} ${t("commands:general.customize.data.successFooter")}`,
      );
    } else if (opt === "timestamp") {
      if (result.profile.timestamp === true) {
        result.profile.timestamp = false;

        embed.setDescription(
          `${this.client.config.emotes.success} ${t("commands:general.customize.data.timestampDis")}`,
        );
      } else {
        result.profile.timestamp = true;

        embed.setDescription(
          `${this.client.config.emotes.success} ${t("commands:general.customize.data.timestampEna")}`,
        );
      }
    } else if (opt === "bio") {
      const msg = await interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(
              t("commands:general.customize.data.bioInputPrompt"),
            ),
        ],
      });
      const response = msg
        ? await this.client.util
          .awaitResponse(msg, interaction.user)
          .catch(() => {
          })
        : null;

      if (!(await this.client.util.isMessageExist(msg))) return;
      if (!response)
        return msg
          .edit({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("general:timeout"),
                t,
              ),
            ],
          })
          .catch(() => {
          });
      if (response.toLowerCase() === "cancel")
        return msg
          .edit({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:opCan"), t),
            ],
          })
          .catch(() => {
          });
      if (response.length > 600)
        return msg
          .edit({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:general.customize.data.bioExceedLimit"),
                t,
              ),
            ],
          })
          .catch(() => {
          });

      result.profile.bio = response;
      embed.setDescription(
        `${this.client.config.emotes.success} ${t("commands:general.customize.data.bioSuccess")}`,
      );
    } else if (opt === "language") {
      result.locales = str;

      embed.setDescription(
        `${this.client.config.emotes.success} ${t("commands:general.customize.data.langChange", {lang: str})}`,
      );
    }

    const updateOptions = opt === 'language' ? {
      locales: result.locales
    } : {
      profile: result.profile
    }

    await interaction.user.updateProfile(updateOptions)

    interaction.editReply({
      embeds: [embed],
    });
  }
};
