const Command = require("../../../Structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");
const {ChannelType} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "level-settings",
      description: "Manages this server's level up system configuration",
      category: "Level",
      userPermissions: ["ManageGuild"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommandGroup((grp) =>
        grp
          .setName("generic")
          .setDescription("Manage generic settings of the Leveling System")
          .addSubcommand((cmd) =>
            cmd
              .setName("status")
              .setDescription("Enable/Disable Leveling System")
              .addBooleanOption((opt) =>
                opt
                  .setName("status")
                  .setDescription("Enable/Disable")
                  .setRequired(true),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("levelup_message")
              .setDescription("Disable/Enable Levelup Message")
              .addBooleanOption((opt) =>
                opt
                  .setName("status")
                  .setDescription("Enable/Disable")
                  .setRequired(true),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("levelup_msg_channel")
              .setDescription(
                "Configure whether levelup messages should be sent into a different channel.",
              )
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription(
                    "Channel where the level up message will be sent to.",
                  )
                  .setRequired(false)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("boost_multiplier")
              .setDescription(
                "Set the custom boost multiplier for boost channels/roles",
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("multiplier")
                  .setDescription("Multiplier increase")
                  .setRequired(true)
                  .setMinValue(2)
                  .setMaxValue(10),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("reward-mode")
              .setDescription("Manages the reward mode for the leveling system")
              .addStringOption((opt) =>
                opt
                  .setName("mode")
                  .setDescription("Mode for the reward system")
                  .setRequired(true)
                  .addChoices(
                    ...[
                      {name: "Stack", value: "tree"},
                      {name: "Refresh", value: "refresh"},
                    ],
                  ),
              ),
          ),
      )
      .addSubcommandGroup((grp) =>
        grp
          .setName("ignore")
          .setDescription("Configure ignore role/channels")
          .addSubcommand((cmd) =>
            cmd
              .setName("add-role")
              .setDescription("Add a role to ignore-role for Level-up System")
              .addRoleOption((opt) =>
                opt
                  .setName("role")
                  .setDescription("Role to add to ignore")
                  .setRequired(true),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("add-channel")
              .setDescription(
                "Add a channel to ignore-channel for Level-up System",
              )
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription("Channel to add to ignore")
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("remove-role")
              .setDescription(
                "Remove a role from ignore-role for Level-up System",
              )
              .addRoleOption((opt) =>
                opt
                  .setName("role")
                  .setDescription("Role to remove from ignore")
                  .setRequired(true),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("remove-channel")
              .setDescription(
                "Remove a channel from ignore-channel for Level-up System",
              )
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription("channel to remove from ignore")
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          ),
      )
      .addSubcommandGroup((grp) =>
        grp
          .setName("boost")
          .setDescription("Configure xp-boost role/channels")
          .addSubcommand((cmd) =>
            cmd
              .setName("add-role")
              .setDescription("Add a role to xp-boost list")
              .addRoleOption((opt) =>
                opt
                  .setName("role")
                  .setDescription("Role to add")
                  .setRequired(true),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("add-channel")
              .setDescription("Add a channel to xp-boost list")
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription("Channel to add")
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("remove-role")
              .setDescription("Remove a role from xp-boost list")
              .addRoleOption((opt) =>
                opt
                  .setName("role")
                  .setDescription("Role to remove")
                  .setRequired(true),
              ),
          )
          .addSubcommand((cmd) =>
            cmd
              .setName("remove-channel")
              .setDescription("Remove a channel from xp-boost list")
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription("Channel to remove")
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          ),
      )
      .addSubcommandGroup((grp) =>
        grp
          .setName("config")
          .setDescription("Show ignore and xp-boost config")
          .addSubcommand((cmd) =>
            cmd.setName("generic").setDescription("Display generic settings."),
          )
          .addSubcommand((cmd) =>
            cmd.setName("boost").setDescription("Display xp-boost settings"),
          )
          .addSubcommand((cmd) =>
            cmd.setName("ignore").setDescription("Display ignore settings"),
          ),
      );

    this.createSlash(builder);
  }

  /**
   *
   * @param {import('discord.js').ChatInputCommandInteraction} interaction
   * @param {Object} res
   * @param {import('i18next').getFixedT} t
   */
  async execute(interaction, res, t) {
    await interaction.deferReply()
    
    const group = interaction.options.getSubcommandGroup();
    const sub = interaction.options.getSubcommand();

    const LevelConfig = res.levels;

    const role = interaction.options.getRole("role");
    const channel = interaction.options.getChannel("channel");
    const embed = this.client.managers.embed.embed(interaction);
    const check = group === "ignore";

    if (group === "config") {
      if (sub === "boost" || sub === "ignore") {
        const Item = {
          role: LevelConfig[sub === "boost" ? "boostRole" : "ignoreRole"],
          channel:
            LevelConfig[sub === "boost" ? "boostChannel" : "ignoreChannel"],
        };

        await interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setTitle(
                `${sub === "boost" ? this.getLocal("xpboostSettings") : this.getLocal("ignoreSettings")}`,
              )
              .addFields([
                {
                  name: this.getLocal("role"),
                  value:
                    Item.role.map((c) => `<@&${c}>`).join(" | ") ||
                    this.getLocal("noRoleConfigured"),
                },
                {
                  name: this.getLocal("channel"),
                  value:
                    Item.channel.map((c) => `<#${c}>}`).join(" | ") ||
                    this.getLocal("noChanConfigured"),
                },
              ]),
          ],
        });
      } else {
        await interaction.editReply({
          embeds: [
            embed.setTitle(this.getLocal("lsc")).setDescription(
              this.getLocal("lscDesc", {
                status: LevelConfig.status
                  ? t("general:ena")
                  : t("general:dis"),
                rewardMode:
                  LevelConfig.rewardMode === "tree"
                    ? t("commands:level.stack")
                    : t("commands:level.refresh"),
                status2: LevelConfig.lvlmsg
                  ? t("general:ena")
                  : t("general:dis"),
                option: LevelConfig.channel
                  ? `<#${LevelConfig.channel}>`
                  : t("commands:level.tc"),
                multiplier: String(LevelConfig.multiplier),
              }),
            ),
          ],
        });
      }
      return;
    }

    if (group === "generic") {
      if (sub === "reward-mode") {
        const mode = interaction.options.getString("mode");

        LevelConfig.rewardMode = mode;

        embed.setDescription(
          this.getLocal("rmChange", {
            status:
              mode === "tree"
                ? t("commands:level.stack")
                : t("commands:level.refresh"),
          }),
        );
      } else if (sub === "status") {
        const status = interaction.options.getBoolean("status");

        LevelConfig.status = status;

        embed.setDescription(
          this.getLocal(`statusChange`, {
            status: status ? t("general:ena") : t("general:dis"),
          }),
        );
      } else if (sub === "levelup_message") {
        const status = interaction.options.getBoolean("status");

        LevelConfig.lvlmsg = status;

        embed.setDescription(
          this.getLocal("lvlupMsg", {
            status: status ? t("general:ena") : t("general:dis"),
          }),
        );
      } else if (sub === "levelup_msg_channel") {
        const channel = interaction.options.getChannel("channel");

        LevelConfig.channel = channel ? channel.id : null;

        embed.setDescription(
          channel
            ? this.getLocal("lvlupMsgChanSet", {channel: channel.toString()})
            : this.getLocal("lvlupMsgChanReset"),
        );
      } else if (sub === "boost_multiplier") {
        const multiplier = interaction.options.getInteger("multiplier");

        LevelConfig.multiplier = multiplier;

        embed.setDescription(
          this.getLocal("multiplierSet", {integer: String(multiplier)}),
        );
      }

      await interaction.guild.updateConfig({
        levels: LevelConfig
      })

      await interaction.editReply({
        embeds: [embed],
      });

      return;
    }

    if (sub === "add-role" || sub === "remove-role") {
      const Item = LevelConfig[group === "ignore" ? "ignoreRole" : "boostRole"];

      if (sub === "add-role" ? Item.includes(role.id) : !Item.includes(role.id))
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              sub === "add-role"
                ? this.getLocal("alrdyInRoleList", {
                  role: role.toString(),
                  group: check
                    ? t("commands:level.ignore")
                    : t("commands:level.boost"),
                })
                : this.getLocal("notInRoleList", {
                  role: role.toString(),
                  group: check
                    ? t("commands:level.ignore")
                    : t("commands:level.boost"),
                }),
              t,
            ),
          ],
        });

      if (sub === "add-role" && Item.length >= 10)
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal("maxRoleSlot", {
                group: check
                  ? t("commands:level.ignore")
                  : t("commands:level.refresh"),
              }),
              t,
            ),
          ],
        });

      sub === "add-role"
        ? Item.push(role.id)
        : Item.splice(Item.findIndex((c) => c === role.id));

      await interaction.guild.updateConfig({
        levels: LevelConfig
      })

      embed.setDescription(
        sub === "add-role"
          ? this.getLocal("addRoleList", {
            role: role.toString(),
            group: check
              ? t("commands:level.ignore")
              : t("commands:level.boost"),
          })
          : this.getLocal("removeRoleList", {
            role: role.toString(),
            group: check
              ? t("commands:level.ignore")
              : t("commands:level.boost"),
          }),
      );
    } else if (sub === "add-channel" || sub === "remove-channel") {
      const Item =
        LevelConfig[group === "ignore" ? "ignoreChannel" : "boostChannel"];

      if (
        sub === "add-channel"
          ? Item.includes(channel.id)
          : !Item.includes(channel.id)
      )
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              sub === "add-channel"
                ? this.getLocal("alrdyInChanList", {
                  channel: channel.toString(),
                  group: check
                    ? t("commands:level.ignore")
                    : t("commands:level.boost"),
                })
                : this.getLocal("notInChanList", {
                  channel: channel.toString(),
                  group: check
                    ? t("commands:level.ignore")
                    : t("commands:level.boost"),
                }),
              t,
            ),
          ],
        });

      if (sub === "add-channel" && Item.length >= 10)
        return interaction.editReply({
          embeds: [
            this.client.managers.embed.error.cmdError(
              this.getLocal("maxChanSlot", {
                group: check
                  ? t("commands:level.ignore")
                  : t("commands:level.refresh"),
              }),
              t,
            ),
          ],
        });

      sub === "add-channel"
        ? Item.push(channel.id)
        : Item.splice(Item.findIndex((c) => c === channel.id));

      await interaction.guild.updateConfig({
        levels: LevelConfig
      })

      embed.setDescription(
        sub === "add-channel"
          ? this.getLocal("addChannelList", {
            channel: channel.toString(),
            group: check
              ? t("commands:level.ignore")
              : t("commands:level.boost"),
          })
          : this.getLocal("removeChannelList", {
            channel: channel.toString(),
            group: check
              ? t("commands:level.ignore")
              : t("commands:level.boost"),
          }),
      );
    }

    await interaction.editReply({embeds: [embed]});
  }
};
