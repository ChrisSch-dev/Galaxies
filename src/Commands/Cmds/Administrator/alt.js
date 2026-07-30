const {ChannelType} = require("discord.js");
const Command = require("../../../Structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "alt",
      category: "Administrator",
      description: "This command allows you to configure alt detector.",
      userPermissions: ["Administrator"],
      type: "slash",
    });

    this.createSlash(
      new SlashCommandBuilder()
        .setName(this.name)
        .setDescription(this.description)
        .addSubcommandGroup((sub) =>
          sub
            .setName("channel")
            .setDescription("This configures the log channel for alt detector.")
            .addSubcommand((cmd) =>
              cmd
                .setName("configure")
                .setDescription("This configures the log channel.")
                .addChannelOption((option) =>
                  option
                    .setName("channel")
                    .setRequired(true)
                    .setDescription("The channel to send logs in.")
                    .addChannelTypes(
                      ChannelType.GuildText,
                      ChannelType.GuildAnnouncement,
                    ),
                ),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("reset")
                .setDescription("This resets alt detector logs channel."),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("view")
                .setDescription(
                  "This shows the configuration of alt detector logs channel.",
                ),
            ),
        )
        .addSubcommandGroup((sub) =>
          sub
            .setName("role")
            .setDescription("This configures the alert role for alt detector.")
            .addSubcommand((cmd) =>
              cmd
                .setName("configure")
                .setDescription(
                  "This configures the alert role for alt detector.",
                )
                .addRoleOption((option) =>
                  option
                    .setName("role")
                    .setRequired(true)
                    .setDescription("the alert role to configure"),
                ),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("reset")
                .setDescription("This resets alt detector alert role."),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("view")
                .setDescription(
                  "This shows the configuration of alt detector alert role.",
                ),
            ),
        )
        .addSubcommandGroup((sub) =>
          sub
            .setName("age")
            .setDescription("This configures the age for alt detector.")
            .addSubcommand((cmd) =>
              cmd
                .setName("configure")
                .setDescription("This configures the age.")
                .addStringOption((option) =>
                  option
                    .setName("type")
                    .setRequired(true)
                    .setDescription("The type of age.")
                    .addChoices(
                      ...[
                        {name: "Account Log Age", value: "age"},
                        {name: "Ban age", value: "ban"},
                        {name: "Kick age", value: "kick"},
                      ],
                    ),
                )
                .addIntegerOption((option) =>
                  option
                    .setName("age")
                    .setRequired(true)
                    .setDescription("The age to configure."),
                ),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("view")
                .setDescription(
                  "This shows the configuration of alt detector age.",
                ),
            ),
        )
        .addSubcommandGroup((sub) =>
          sub
            .setName("message")
            .setDescription("This configures the message for alt detector.")
            .addSubcommand((cmd) =>
              cmd
                .setName("configure")
                .setDescription("This configures the alt detector message.")
                .addStringOption((option) =>
                  option
                    .setName("type")
                    .setRequired(true)
                    .setDescription(
                      "The type of dm message. (Pass in {{guildName}} to display Guild Name in the message.)",
                    )
                    .addChoices(
                      ...[
                        {name: "Ban message", value: "ban"},
                        {name: "Kick message", value: "kick"},
                      ],
                    ),
                )
                .addStringOption((option) =>
                  option
                    .setName("message")
                    .setRequired(true)
                    .setDescription(
                      "The custom alt detector message. Provide 'reset' to reset the dm message.",
                    ),
                ),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("view")
                .setDescription(
                  "This shows the configuration of alt detector message.",
                ),
            ),
        )
        .addSubcommandGroup((sub) =>
          sub
            .setName("bypass")
            .setDescription("This Bypasses alts from alt detector")
            .addSubcommand((cmd) =>
              cmd
                .setName("add")
                .setDescription("This adds a user to alt detector bypass list.")
                .addUserOption((option) =>
                  option
                    .setName("user")
                    .setRequired(true)
                    .setDescription("The user to bypass."),
                ),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("remove")
                .setDescription(
                  "This removes a user from alt detector bypass list.",
                )
                .addStringOption((option) =>
                  option
                    .setName("id")
                    .setRequired(true)
                    .setDescription(
                      "The id to remove. Provide 'reset' to clear bypass list.",
                    ),
                ),
            )
            .addSubcommand((cmd) =>
              cmd
                .setName("list")
                .setDescription("This lists the bypassed accounts."),
            ),
        ),
    );
  }

  async execute(interaction, gData, t) {
    await interaction.deferReply();

    const subCommandName = interaction.options.getSubcommandGroup();
    const commandName = interaction.options.getSubcommand();
    let err = null;

    const premium = gData.premium.status;

    if (commandName === "view" || commandName === "list") {
      const embed = this.client.managers.embed.embed(interaction);
      const arr = ["kick", "ban"];

      if (subCommandName === "channel") {
        embed.setDescription(
          t("commands:admin.alt.data.listOrView.channel", {
            channel: gData.alt.alt_log
              ? `<#${gData.alt.alt_log}>`
              : t("general:none"),
          }),
        );
      } else if (subCommandName === "role") {
        embed.setDescription(
          t("commands:admin.alt.data.listOrView.role", {
            role: gData.alt.alt_role ? `<@&${gData.alt.alt_role}>` : "None",
          }),
        );
      } else if (subCommandName === "age") {
        for (const str of arr) {
          embed.addFields({
            name: `${t(`commands:admin.alt.data.listOrView.age.${str}`)}`,
            value: `${gData.alt[`alt_${str}_age`]}`,
            inline: true,
          });
        }
      } else if (subCommandName === "message") {
        for (const str of arr) {
          embed.addFields({
            name: `${t(`commands:admin.alt.data.listOrView.message.${str}`)}`,
            value: `\`\`\`\n${gData.alt[`alt_${str}_message`]}\n\`\`\``,
          });
        }
      } else if (subCommandName === "bypass") {
        embed.splitFields(
          gData.alt.alt_bypass.map((id) => `<@${id}>`).join(", ") ||
          t("general:none"),
        );
      }

      await interaction
        .editReply({
          embeds: [embed],
        })
        .catch(() => {
          // .
        });

      return;
    }

    if (subCommandName === "channel") {
      if (commandName === "reset") {
        if (!gData.alt.alt_log) {
          await interaction
            .editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:admin.alt.data.notConfigured"),
                  t,
                ),
              ],
            })
            .catch(() => {
              // .
            });

          return;
        }

        gData.alt.alt_log = null;
      } else {
        const channel = interaction.options.getChannel("channel");

        if (channel.id === gData.alt.alt_log) {
          await interaction
            .editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:admin.alt.data.alreadySame"),
                  t,
                ),
              ],
            })
            .catch(() => {
              // .
            });

          return;
        }

        gData.alt.alt_log = channel.id;
      }

      await interaction.guild.updateConfig({
        alt: gData.alt
      }).catch((err2) => {
        err = err2;
      })

      if (err) {
        this.client.logger.error(err);
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
            ],
          })
          .catch(() => {
            // .
          });
        return;
      }

      await interaction
        .editReply({
          embeds: [
            this.client.managers.embed
              .custom()
              .setDescription(t("commands:admin.alt.data.success")),
          ],
        })
        .catch(() => {
          // .
        });
      return;
    } else if (subCommandName === "role") {
      if (commandName === "reset") {
        if (!gData.alt.alt_role) {
          await interaction
            .editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:admin.alt.data.notConfiguredRole"),
                  t,
                ),
              ],
            })
            .catch(() => {
              // .
            });

          return;
        }

        gData.alt.alt_role = null;
      } else {
        const role = interaction.options.getRole("role");

        if (role.id === gData.alt.alt_role) {
          await interaction
            .editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:admin.alt.data.alreadySameRole"),
                  t,
                ),
              ],
            })
            .catch(() => {
              // .
            });

          return;
        }

        gData.alt.alt_role = role.id;
      }

      await interaction.guild.updateConfig({
        alt: gData.alt
      }).catch((err2) => {
        err = err2;
      })

      if (err) {
        this.client.logger.error(err);
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
            ],
          })
          .catch(() => {
            // .
          });
        return;
      }

      await interaction
        .editReply({
          embeds: [
            this.client.managers.embed
              .custom()
              .setDescription(t("commands:admin.alt.data.success")),
          ],
        })
        .catch(() => {
          // .
        });
      return;
    } else if (subCommandName === "age") {
      const type = interaction.options.getString("type");

      const item = type === "age" ? "alt_age" : `alt_${type}_age`;

      gData.alt[item] = interaction.options.getInteger("age");

      await interaction.guild.updateConfig({
        alt: gData.alt
      }).catch((err2) => {
        err = err2;
      })

      if (err) {
        this.client.logger.error(err);
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
            ],
          })
          .catch(() => {
            // .
          });
        return;
      }

      await interaction
        .editReply({
          embeds: [
            this.client.managers.embed
              .custom()
              .setDescription(t("commands:admin.alt.data.success")),
          ],
        })
        .catch(() => {
          // .
        });
      return;
    } else if (subCommandName === "message") {
      const type = interaction.options.getString("type");

      if (!premium) {
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.alt.data.requirePremiumCustom"),
                t,
              ),
            ],
          })
          .catch(() => {
            // .
          });

        return;
      }

      const message = interaction.options.getString("message");

      if (message.length > 1000) {
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.alt.data.overLimit"),
                t,
              ),
            ],
          })
          .catch(() => {
            // .
          });

        return;
      }

      const item = `alt_${type}_message`;

      gData.alt[item] = message.toLowerCase() !== "reset" ? message : null;

      await interaction.guild.updateConfig({
        alt: gData.alt
      }).catch((err2) => {
        err = err2;
      })

      if (err) {
        this.client.logger.error(err);
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
            ],
          })
          .catch(() => {
            // .
          });
        return;
      }

      await interaction
        .editReply({
          embeds: [
            this.client.managers.embed
              .custom()
              .setDescription(t("commands:admin.alt.data.success")),
          ],
        })
        .catch(() => {
          // .
        });
      return;
    } else if (subCommandName === "bypass") {
      const item = "alt_bypass";
      let array = gData.alt[item];
      if (commandName === "add") {
        const user = interaction.options.getUser("user");

        if (array.includes(user.id)) {
          await interaction
            .editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:admin.alt.data.alreadyInclude"),
                  t,
                ),
              ],
            })
            .catch(() => {
              // .
            });

          return;
        }

        if (array.length >= 10 && !premium) {
          await interaction
            .editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:admin.alt.data.requirePremiumOver"),
                  t,
                ),
              ],
            })
            .catch(() => {
              // .
            });

          return;
        }

        array.push(user.id);
      } else if (commandName === "remove") {
        const id = interaction.options.getString("id");

        if (id.toLowerCase() === "reset") {
          if (!array.length) {
            await interaction
              .editReply({
                embeds: [
                  this.client.managers.embed.error.cmdError(
                    t("commands:admin.alt.data.emptyArray"),
                    t,
                  ),
                ],
              })
              .catch(() => {
                // .
              });

            return;
          }

          array = [];
        } else {
          const index = array.indexOf(id);

          if (index === -1) {
            await interaction
              .editReply({
                embeds: [
                  this.client.managers.embed.error.cmdError(
                    t("commands:admin.alt.data.cannotFind"),
                    t,
                  ),
                ],
              })
              .catch(() => {
                // .
              });

            return;
          }

          array.splice(index, 1);
        }
      }

      await interaction.guild.updateConfig({
        alt: gData.alt
      }).catch((err2) => {
        err = err2;
      })

      if (err) {
        this.client.logger.error(err);
        await interaction
          .editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
            ],
          })
          .catch(() => {
            // .
          });
        return;
      }

      await interaction
        .editReply({
          embeds: [
            this.client.managers.embed
              .custom()
              .setDescription(t("commands:admin.alt.data.success")),
          ],
        })
        .catch(() => {
          // .
        });
      return;
    }
  }
};
