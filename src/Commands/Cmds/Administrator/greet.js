const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const { ChannelType } = require("discord-api-types/v10");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "greet",
      description: "Configure the Welcome Channel/Msg, Leave Channe/Msg",
      category: "Administrator",
      userPermissions: ["ManageGuild"],
      type: "slash"
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommandGroup(opt => opt.setName("welcome").setDescription("Configure the Welcome Channel/Message")
        .addSubcommand(opt => opt.setName("channel").setDescription("Welcome Channel").addChannelOption(opt => opt.setName("channel").setDescription("Channel for Welcome").setRequired(true).addChannelTypes(...[ChannelType.GuildText])))
        .addSubcommand(opt => opt.setName("message").setDescription("Welcome Message").addStringOption(opt => opt.setName("message").setDescription("Message for Welcome").setRequired(true)))
        .addSubcommand(opt => opt.setName("welcome-image").setDescription("Whether to enable welcome images on the greet message.").addBooleanOption(opt => opt.setName("boolean").setDescription("value").setRequired(true)))
        .addSubcommand(opt => opt.setName("auto-delete").setDescription("Whether to enable auto-delete for greet messages").addIntegerOption(opt => opt.setName("integer").setDescription("How many seconds should pass to delete greet messages (or type 0 to disable auto delete)").setRequired(true)))
        .addSubcommand(opt => opt.setName("reset").setDescription("Reset the welcome configuration"))
      )
      .addSubcommandGroup(opt => opt.setName("leave").setDescription("Configure the Leave Channel/Message")
        .addSubcommand(opt => opt.setName("channel").setDescription("Leave Channel").addChannelOption(opt => opt.setName("channel").setDescription("Channel for Leave").setRequired(true).addChannelTypes(...[ChannelType.GuildText])))
        .addSubcommand(opt => opt.setName("message").setDescription("Leave Message").addStringOption(opt => opt.setName("message").setDescription("Message for Leave").setRequired(true)))
        .addSubcommand(opt => opt.setName("auto-delete").setDescription("Whether to enable auto-delete for leave messages").addIntegerOption(opt => opt.setName("integer").setDescription("How many seconds should pass to delete leave messages (or type 0 to disable auto delete)").setRequired(true)))
        .addSubcommand(opt => opt.setName("reset").setDescription("Reset the leave configuration"))
      )
      .addSubcommandGroup(opt => opt.setName("autorole").setDescription("Auto Role for new users joining")
        .addSubcommand(opt => opt.setName("add").setDescription("Add a role to the Auto Role Configuration").addRoleOption(opt => opt.setName("role").setDescription("Role to add").setRequired(true)))
        .addSubcommand(opt => opt.setName("remove").setDescription("Remove a role from the Auto Role Configuration").addRoleOption(opt => opt.setName("role").setDescription("Role to remove").setRequired(true)))
        .addSubcommand(opt => opt.setName("reset").setDescription("Reset the autorole configuration"))
      )
      .addSubcommandGroup(opt => opt.setName("misc").setDescription("Display variables for Welcome and Goodbye Message or Settings")
        .addSubcommand(opt => opt.setName("variables").setDescription("Display the variables"))
        .addSubcommand(opt => opt.setName("settings").setDescription("Greet System Settings"))
      );

    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();

    const subGroup = interaction.options.getSubcommandGroup();
    const group = interaction.options.getSubcommand();
    const channel = interaction.options.getChannel("channel");
    const msg = interaction.options.getString("message");
    const role = interaction.options.getRole("role");
    const boolean = interaction.options.getBoolean("boolean");
    let integer = interaction.options.getInteger("integer");

    let text = "";

    if (subGroup === "welcome") {
      if (group === "channel") {
        res.welcomeleave.welcomeLog = channel.id;

        text = t("commands:admin.greet.data.setwelcomeChan", { channel: channel.toString() });
      } else if (group === "message") {
        res.welcomeleave.welcomeMessage = msg;

        text = t("commands:admin.greet.data.setwelcomeMsg", { msg });
      } else if (group === "reset") {
        res.welcomeleave.welcomeLog = null;
        res.welcomeleave.welcomeMessage = null;
        res.welcomeleave.greetImg = false;
        res.welcomeleave.autoDelete = { welcome: null };

        text = t("commands:admin.greet.data.resetWelcome");
      } else if (group === "welcome-image") {
        res.welcomeleave.greetImg = boolean;

        text = t("commands:admin.greet.data.greetImg", { status: boolean.toString() });
      } else if (group === "auto-delete") {
        if (integer > 20) integer = 20;

        res.welcomeleave.autoDelete.welcome = integer === 0 ? null : integer;

        text = t("commands:admin.greet.data.welcomeAutoDelete", { seconds: integer === 0 ? t("general:dis") : `${integer}s` });
      }
    } else if (subGroup === "leave") {
      if (group === "channel") {
        res.welcomeleave.leaveLog = channel.id;
        text = t("commands:admin.greet.data.setleaveChan", { channel: channel.toString() });
      } else if (group === "message") {
        res.welcomeleave.leaveMessage = msg;
        text = t("commands:admin.greet.data.setleaveMsg", { msg });
      } else if (group === "reset") {
        res.welcomeleave.leaveLog = null;
        res.welcomeleave.leaveMessage = null;
        res.welcomeleave.autoDelete = { leave: null };

        text = t("commands:admin.greet.data.resetLeave");
      } else if (group === "auto-delete") {
        if (integer > 20) integer = 20;

        res.welcomeleave.autoDelete.leave = integer === 0 ? null : integer;

        text = t("commands:admin.greet.data.leaveAutoDelete", { seconds: integer === 0 ? t("general:dis") : `${integer}s` });
      }
    } else if (subGroup === "autorole") {
      if (group === "add") {
        if (res.welcomeleave.autoRole.find(obj => role.id === obj)) return this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.greet.data.arrExist"), t)]
        });
        if (res.welcomeleave.autoRole.length >= 5) return this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.greet.data.arrMax"), t)]
        });

        res.welcomeleave.autoRole.push(role.id);
        text = t("commands:admin.greet.data.arrAdd", { role: role.toString() });
      } else if (group === "remove") {
        let index = res.welcomeleave.autoRole.findIndex(obj => obj === role.id);
        if (index === -1) return this.client.util.safeReply(interaction, {
          embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.greet.data.arrNotFound"), t)]
        });

        res.welcomeleave.autoRole.splice(index, 1);
        text = t("commands:admin.greet.data.arrRemove", { role: role.toString() });
      } else if (group === "reset") {
        res.welcomeleave.autoRole = [];
        text = t("commands:admin.greet.data.arrReset");
      }
    } else if (subGroup === "misc") {
      if (group === "variables") {
        const embed = this.client.managers.embed.embed(interaction)
          .setTitle(t("commands:admin.greet.data.variables"))
          .addFields([
            {
              name: "Example",
              value: "This guild is called {guildName}!\nHey {authorMention}! Welcome to {guildName}!"
            },
            {
              name: "List or Variables",
              value: [
                "{guildName}",
                "{guildId}",
                "{guildBoostCount}",
                "{guildBoostLevel}",
                "{authorName}",
                "{authorTag}",
                "{authorMention}",
                "{authorId}",
                "{authorDisplayName}",
                "{authorCreatedDate}",
                "{authorCreatedDuration}",
                "{authorCreatedSince}",
                "{authorJoinedDate}"
              ].map(str => `**• \`${str}\`**`).join("\n")
            }
          ]);

        interaction.editReply({
          embeds: [embed]
        });
      } else if (subGroup === 'settings') {
        const e = this.client.channels.cache.get(res.welcomeleave.welcomeLog)
        const c = this.client.channels.cache.get(res.welcomeleave.leaveLog)

        const array = [];
        for (const obj of res.welcomeleave.autoRole) {
          const role = interaction.guild.roles.cache.get(obj) || await interaction.guild.roles.fetch(obj).catch(() => {
          })

          if (!role) {
            res.welcomeleave.autoRole.slice(res.welcomeleave.autoRole.indexOf(obj), 1)
            await interaction.guild.updateConfig({ welcomeleave: res.welcomeleave })
          } else {
            array.push(role.toString())
          }
        }

        const greet = this.client.managers.embed.custom()
          .setAuthor({
            name: this.getLocal("greSett"),
            iconURL: interaction.guild.iconURL({dynamic: true})
          })
          .setThumbnail(interaction.guild.iconURL({dynamic: true}))
          .setColor(this.client.config.colors.default)
          .setTimestamp()
          .addFields([
            {
              name: this.getLocal("arList"),
              value: `${array.join(', ') || this.getLocal("nAr")}`,
            },
            {
              name: this.getLocal("welChan"),
              value: `${e ? e.toString() : this.getLocal("nWelChan")}`,
              inline: true
            },
            {
              name: this.getLocal("leaChan"),
              value: `${c ? c.toString() : this.getLocal("nLeaChan")}`,
              inline: true
            },
            {
              name: this.getLocal("greetImgTitle"),
              value: `${!res.welcomeleave.greetImg ? t('general:dis') : t('general:ena')}`,
              inline: true
            },
            {
              name: this.getLocal("welcomeAutoDeleteTitle"),
              value: `${!res.welcomeleave.autoDelete?.welcome ? t('general:dis') : res.welcomeleave.autoDelete.welcome}`,
              inline: true
            },
            {
              name: this.getLocal("leaveAutoDeleteTitle"),
              value: `${!res.welcomeleave.autoDelete?.leave ? t('general:dis') : res.welcomeleave.autoDelete.leave}`,
              inline: true
            },
            {
              name: this.getLocal("welMsg"),
              value: `${res.welcomeleave.welcomeMessage || this.getLocal("nWelMsg")}`
            },
            {
              name: this.getLocal("leaMsg"),
              value: `${res.welcomeleave.leaveMessage || this.getLocal("nLeaMsg")}`
            }
          ])
          .setFooter({text: `Requested by: ${interaction.user.tag}`, iconURL: interaction.user.avatarURL({dynamic: true})});

        interaction.editReply({
          embeds: [greet]
        })
      }
      return;
    }

    await interaction.guild.updateConfig({ welcomeleave: res.welcomeleave });

    interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).setDescription(text)]
    });
  }
};
