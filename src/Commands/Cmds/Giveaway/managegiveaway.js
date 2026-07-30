const Commands = require("../../../Structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");
const {ChannelType} = require("discord.js");

module.exports = class extends Commands {
  constructor(...args) {
    super(...args, {
      name: "managegiveaway",
      description: "Manages giveaway settings in this guild.",
      category: "Giveaway",
      userPermissions: ["ManageGuild"],
      type: "slash",
    });
    const slash = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description);

    for (const str of ["bypass", "blacklist"]) {
      slash.addSubcommandGroup((sub) =>
        sub
          .setName(str)
          .setDescription(`This allows you to add/remove/list ${str} roles.`)
          .addSubcommand((cmd) =>
            cmd
              .setName("add")
              .setDescription(`This allows you to add ${str} role.`)
              .addRoleOption((opt) =>
                opt
                  .setName("role")
                  .setDescription("The role to add.")
                  .setRequired(true)
              )
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("remove")
              .setDescription(`This allows you to remove ${str} role.`)
              .addStringOption((opt) =>
                opt
                  .setName("id_or_all")
                  .setDescription(
                    `The role id to remove or provide 'all' to remove every ${str} roles.`
                  )
                  .setRequired(true)
              )
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("list")
              .setDescription(`This command allows you to list ${str} roles.`)
          )
      );
    }

    slash
      .addSubcommandGroup((sub) =>
        sub
          .setName("bonus")
          .setDescription("This allows you to add/remove/list bonus roles")
          .addSubcommand((cmd) =>
            cmd
              .setName("add")
              .setDescription("This allows you to add bonus role.")
              .addRoleOption((opt) =>
                opt
                  .setName("role")
                  .setDescription("The role to add.")
                  .setRequired(true)
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("entries")
                  .setDescription("The amount of extra entries to provide.")
                  .setRequired(true)
              )
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("remove")
              .setDescription("This allows you to remove bonus role.")
              .addStringOption((opt) =>
                opt
                  .setName("id_or_all")
                  .setDescription(
                    "The role id to remove or provide 'all' to remove every bonus roles."
                  )
                  .setRequired(true)
              )
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("list")
              .setDescription("This command allows you to list bonus roles.")
          )
      )
      .addSubcommandGroup((sub) =>
        sub
          .setName("log")
          .setDescription("Configure giveaway log")
          .addSubcommand((cmd) =>
            cmd
              .setName("set")
              .setDescription("This allows you to configure giveaway logs")
              .addChannelOption((option) =>
                option
                  .setName("giveaway_log")
                  .setDescription(
                    "The channel every the bot will log information whenever a giveaway is deleted/ended/rerolled/started"
                  )
                  .setRequired(true)
                  .addChannelTypes(
                    ...[ChannelType.GuildText, ChannelType.GuildAnnouncement]
                  )
              )
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("disable")
              .setDescription(
                "Disables the giveaway log after you've configured it"
              )
          )
      )
      .addSubcommandGroup((sub) =>
        sub
          .setName("threads")
          .setDescription(
            "Whether to create a thread for Giveaway Winners and Giveaway Host to communicate on Giveaway End"
          )
          .addSubcommand((opt) =>
            opt
              .setName("enable")
              .setDescription("Enable thread creation on giveaway end")
          )
          .addSubcommand((opt) =>
            opt
              .setName("disable")
              .setDescription("Disable thread creation on giveaway end")
          )
          .addSubcommand((opt) =>
            opt
              .setName("setting")
              .setDescription("Display the current setting for Threads")
          )
      )
      

    this.createSlash(slash);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply()
    
    const premium = res.premium.status;
    const {guild} = interaction;

    const gSub = interaction.options.getSubcommandGroup();

    const sub = interaction.options.getSubcommand();

    let err;
    const item = `giveaway_${gSub}`;

    if (sub === "list") {
      const roles =
        gSub === "bonus"
          ? res.giveaway[item]
            .map((obj) => {
              const role = guild.roles.cache.get(obj.role);

              return `${role ? role.toString() : t("general:unknown")} - ${obj.role} - ${obj.bonus}x`;
            })
            .join("\n")
          : res.giveaway[item]
            .map((id) => {
              const role = guild.roles.cache.get(id);

              return `${role ? role.toString() : t("general:unknown")} - ${id}`;
            })
            .join("\n");

      const format =
        gSub === "bonus"
          ? t("commands:giveaway.managegiveaway.data.listDescBonus")
          : t("commands:giveaway.managegiveaway.data.listDescNormal");

      await interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(`**${format}**\n${roles}`),
        ],
      });

      return;
    }

    if (["bypass", "blacklist"].includes(gSub)) {
      let roles = res.giveaway[item];

      if (sub === "add") {
        const role = interaction.options.getRole("role");

        if (roles.includes(role.id))
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:giveaway.managegiveaway.data.alrdyExists", {
                  group: this.client.util.titleCase(item),
                }),
                t
              ),
            ],
          });

        const limit = 1;

        if (roles.length >= limit && !premium)
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:giveaway.managegiveaway.data.premiumRequired", {
                  limit,
                  group: this.client.util.titleCase(item),
                }),
                t
              ),
            ],
          });

        roles.push(role.id);

        await interaction.guild.updateConfig({
          giveaway: res.giveaway
        }).catch((err2) => {
          err = err2;
        });

        if (err) {
          this.client.logger.error(err);

          await interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr", t)),
            ],
          });

          return;
        }

        await interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setDescription(
                t("commands:giveaway.managegiveaway.data.success")
              ),
          ],
        });
      } else {
        const idOrAll = interaction.options.getString("id_or_all");

        if (idOrAll === "all") {
          if (!roles.length)
            return interaction.editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:giveaway.managegiveaway.data.empty", {
                    group: this.client.util.titleCase(item),
                  })
                ),
              ],
            });

          roles = [];
        } else {
          const index = roles.findIndex(c => c === idOrAll);

          console.log(roles);

          if (index === -1)
            return interaction.editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:giveaway.managegiveaway.data.notInGroup", {
                    group: this.client.util.titleCase(item),
                  }),
                  t
                ),
              ],
            });

          roles.splice(index, 1);
        }

        await interaction.guild.updateConfig({
          giveaway: res.giveaway
        }).catch((err2) => {
          err = err2;
        });

        if (err) {
          this.client.logger.error(err);

          await interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr", t)),
            ],
          });

          return;
        }

        interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setDescription(
                t("commands:giveaway.managegiveaway.data.success")
              ),
          ],
        });
      }
    } else if (gSub === "bonus") {
      let roles = res.giveaway[item];

      if (sub === "add") {
        const role = interaction.options.getRole("role");
        const entries = interaction.options.getInteger("entries");

        if (roles.find((obj) => obj.role === role.id))
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:giveaway.managegiveaway.data.alrdyExists", {
                  group: this.client.util.titleCase(item),
                }),
                t
              ),
            ],
          });

        const limit = 10;

        if (roles.length >= limit && premium)
          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:giveaway.managegiveaway.data.premiumRequired", {
                  limit,
                  group: this.client.util.titleCase(item),
                }),
                t
              ),
            ],
          });

        roles.push({
          role: role.id,
          bonus: entries,
        });

        await interaction.guild.updateConfig({
          giveaway: res.giveaway
        }).catch((err2) => {
          err = err2;
        });

        if (err) {
          this.client.logger.error(err);

          await interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr", t)),
            ],
          });

          return;
        }

        await interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setDescription(
                t("commands:giveaway.managegiveaway.data.success")
              ),
          ],
        });
      } else {
        const idOrAll = interaction.options.getString("id_or_all");

        if (idOrAll === "all") {
          if (!roles.length)
            return interaction.editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:giveaway.managegiveaway.data.empty", {
                    group: this.client.util.titleCase(item),
                  })
                ),
              ],
            });

          roles = [];
        } else {
          const index = roles.findIndex((obj) => obj.role === idOrAll);

          if (index === -1)
            return interaction.editReply({
              embeds: [
                this.client.managers.embed.error.cmdError(
                  t("commands:giveaway.managegiveaway.data.notInGroup", {
                    group: this.client.util.titleCase(item),
                  }),
                  t
                ),
              ],
            });

          roles.splice(index, 1);
        }

        await interaction.guild.updateConfig({
          giveaway: res.giveaway
        }).catch((err2) => {
          err = err2;
        });

        if (err) {
          this.client.logger.error(err);

          await interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr", t)),
            ],
          });

          return;
        }

        await interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setDescription(
                t("commands:giveaway.managegiveaway.data.success")
              ),
          ],
        });
      }
    } else if (gSub === "log") {
      let log = res.giveaway[item];

      if (sub === "set") {
        const channel = interaction.options.getChannel("giveaway_log");

        log = channel.id;
      } else if (sub === "disabled") {
        // eslint-disable-next-line no-unused-vars
        log = null;
      }

      await interaction.guild
        .updateConfig(["giveaway"], [res.giveaway])
        .catch((err) => {
          console.log(err);

          return interaction.editReply({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
            ],
          });
        });

      await interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(t("commands:giveaway.managegiveaway.data.success")),
        ],
      });
    } else if (gSub === "threads") {
      const status = sub === "enable";

      if (!['enable', 'disable'].includes(sub)) return interaction.editReply({
        embeds: [this.client.managers.embed.embed(interaction).setDescription(this.getLocal('threadSetting', {threadSetting: String(res.giveaway.threads)}))]
      })

      if (res.giveaway.threads && status)
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal("threadsAlrdyEna"),
              t
            ),
          ],
        });

      if (!res.giveaway.threads && !status)
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal("threadsAlrdyDis"),
              t
            ),
          ],
        });

      res.giveaway.threads = status;


      await interaction.guild.updateConfig({
        giveaway: res.giveaway
      }).catch((err) => {
        console.error(err);

        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(t("general:dbErr"), t),
          ],
        });

      });

      await interaction.editReply({
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(t("commands:giveaway.managegiveaway.data.success")),
        ],
      });
    }
  }
};
