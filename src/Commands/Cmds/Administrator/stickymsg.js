const Command = require("@structures/Command");
const {SlashCommandBuilder} = require("@discordjs/builders");
const getComponents = require("../../../Utils/getComponent");
const {
  ChannelType,
  ActionRowBuilder,
} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "stickymsg",
      description: "Configures sticky messages for this server",
      category: "Administrator",
      type: "slash",
      userPermissions: ["Administrator"],
      botPermissions: [
        "ReadMessageHistory",
        "SendMessages",
        "ViewChannel",
        "ManageMessages",
      ],
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommandGroup((opt) =>
        opt
          .setName("addremove")
          .setDescription("Adds/Removes a Sticky Message")
          .addSubcommand((opt) =>
            opt
              .setName("add")
              .setDescription("Adds a Sticky Message to a channel")
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription("Stick Message Channel")
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("remove")
              .setDescription("Removes a Sticky Message from a channel")
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription("Sticky Message Channel")
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          ),
      )
      .addSubcommandGroup((opt) =>
        opt
          .setName("edit")
          .setDescription(
            "Edits the configuration of a pre-existing Sticky Message",
          )
          .addSubcommand((opt) =>
            opt
              .setName("status")
              .setDescription("Enables/Disables a Sticky Message")
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription(
                    "The channel where the sticky message will be disabled/enabled",
                  )
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("content")
              .setDescription("Edits the message content of a Sticky Message")
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription(
                    "The channel where the sticky message content will be edited",
                  )
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("text-amount")
              .setDescription(
                "Edits the text amount required before reposting the Sticky Message",
              )
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription(
                    "The channel where text amount required will be edited",
                  )
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("number")
                  .setDescription(
                    "The number of messages required before reposting the Sticky Message",
                  )
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("attachment-amount")
              .setDescription(
                "Edits the attachment amount per message required before reposting the Sticky Message",
              )
              .addChannelOption((opt) =>
                opt
                  .setName("channel")
                  .setDescription(
                    "The channel where attachment amount per message required will be edited",
                  )
                  .setRequired(true)
                  .addChannelTypes(...[ChannelType.GuildText]),
              )
              .addIntegerOption((opt) =>
                opt
                  .setName("number")
                  .setDescription(
                    "The number of attachments per message required before reposting the Sticky Message",
                  )
                  .setRequired(true),
              ),
          ),
      )
      .addSubcommandGroup((opt) =>
        opt
          .setName("view")
          .setDescription(
            "Views the configuration of Sticky Messages in this guild",
          )
          .addSubcommand((opt) =>
            opt
              .setName("list")
              .setDescription("List all Sticky Messages in this guild"),
          ),
      )
      
    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();

    const group = interaction.options.getSubcommand();
    const subGroup = interaction.options.getSubcommandGroup();
    const embed = this.client.managers.embed.embed(interaction);
    const channel = interaction.options.getChannel("channel");
    const source = res.stickymsg[channel?.id];
    const premium = res.premium.status;

    let text = "";
    let original;

    if (subGroup === "addremove") {
      if (group === "add") {
        if (source)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.alrExist"),
                t,
              ),
            ],
          });

        if (!premium && res.stickymsg.length >= 5)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.premiumRequired"),
                t,
              ),
            ],
          });

        const msg = await interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setDescription(t("commands:admin.stickymsg.data.inputPrompt")),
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
          return msg.edit({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("general:timeout"),
                t,
              ),
            ],
          });
        if (response.toLowerCase() === "cancel")
          return msg.edit({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:opCan"), t),
            ],
          });
        if (response.length > 900)
          return msg.edit({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.lengthExceed"),
                t,
              ),
            ],
          });

        try {
          original = await channel.send({
            content: `**__Sticked Message__**\n\n${response}`,
          })


          res.stickymsg[channel.id] = {
            content: response,
            lastSticked: original.id,
            enabled: true,
            attachAmount: 2,
            textAmount: 5,
          };
        } catch (e) {
          await this.HandleErrors(interaction, e, t);
          return;
        }

        text = t("commands:admin.stickymsg.data.addStick", {
          channel: channel.toString(),
        });
      } else if (group === "remove") {
        if (!source)
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.notExist"),
                t,
              ),
            ],
          });

        delete res.stickymsg[channel.id]; // 'delete' cannot be called on an identifier in strict mode. Hence using this instead variable;

        text = t("commands:admin.stickymsg.data.removeStick", {
          channel: channel.toString(),
        });
      }
    } else if (subGroup === "edit") {
      const integer = interaction.options.getInteger("number");

      if (!source)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:admin.stickymsg.data.notExist"),
              t,
            ),
          ],
        });

      if (group === "status") {
        source.enabled = !source.enabled;

        text = t("commands:admin.stickymsg.data.status", {
          status: source.enabled === true ? t("general:ena") : t("general:dis"),
          channel: channel.toString(),
        });
      } else if (group === "content") {
        const msg = await interaction.editReply({
          embeds: [
            this.client.managers.embed
              .embed(interaction)
              .setDescription(t("commands:admin.stickymsg.data.editConPrompt")),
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
          return msg.edit({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("general:timeout"),
                t,
              ),
            ],
          });
        if (response.toLowerCase() === "cancel")
          return msg.edit({
            embeds: [
              this.client.managers.embed.error.cmdError(t("general:opCan"), t),
            ],
          });
        if (response.length > 900)
          return msg.edit({
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.lengthExceed"),
                t,
              ),
            ],
          });

        source.content = response;

        text = t("commands:admin.stickymsg.data.editContent", {
          channel: channel.toString(),
        });
      } else if (group === "text-amount") {
        if (!premium && (integer < 2 || integer > 20))
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.invalidTextAmt", {
                  min: "2",
                  max: "20",
                }),
                t,
              ),
            ],
          });

        if (premium && (integer < 1 || integer > 50))
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.invalidTextAmt", {
                  min: "1",
                  max: "50",
                }),
                t,
              ),
            ],
          });

        source.textAmount = integer;

        text = t("commands:admin.stickymsg.data.updateTxtAmt", {
          integer: String(integer),
        });
      } else if (group === "attachment-amount") {
        if (!premium && (integer < 1 || integer > 5))
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.invalidAttachAmt", {
                  min: "1",
                  max: "5",
                }),
                t,
              ),
            ],
          });

        if (premium && (integer < 1 || integer > 35))
          return this.client.util.safeReply(interaction, {
            embeds: [
              this.client.managers.embed.error.cmdError(
                t("commands:admin.stickymsg.data.invalidAttachAmt", {
                  min: "1",
                  max: "35",
                }),
                t,
              ),
            ],
          });

        source.attachAmount = integer;

        text = t("commands:admin.stickymsg.data.updateAttachAmt", {
          integer: String(integer),
        });
      }
    } else if (subGroup === "view" && group === "list") {
      const keys = Object.keys(res.stickymsg);
      const array = [];

      for (const id of keys) {
        const channel =
          interaction.guild.channels.cache.get(id) ||
          (await interaction.guild.channels.fetch(id).catch(() => {
          }));

        if (!channel) {
          delete res.stickymsg[id];

          await interaction.guild.updateConfig({stickymsg: res.stickymsg})
        } else {
          const current = res.stickymsg[id];

          array.push(
            `**${channel.name}** (${channel.id}) - [${current.enabled ? t("general:ena") : t("general:dis")}]\n${t("commands:admin.stickymsg.data.content")}: \`${current.content.length > 30 ? `${current.content.slice(0, 30)}...(${t("commands:admin.stickymsg.data.moreChar", {length: String(current.content.length - 30)})})` : current.content}\`\n${t("commands:admin.stickymsg.data.latestStick")}: [${t("commands:admin.stickymsg.data.clickMe")}](https://discord.com/channels/${interaction.guild.id}/${id}/${current.lastSticked})\n${t("commands:admin.stickymsg.data.txtBeforeRepost")}: ${current.textAmount}\n${t("commands:admin.stickymsg.data.attachBeforeRepost")}: ${current.attachAmount}`,
          );
        }
      }

      if (!array.length || !keys.length)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(
              t("commands:admin.stickymsg.data.noStick"),
              t,
            ),
          ],
        });

      const pagination = this.client.util.page(array, 5, "\n\n");
      const row = new ActionRowBuilder();
      const {page, pages, results} = pagination;

      embed
        .setTitle(
          `${interaction.guild.name}'s ${t("commands:admin.stickymsg.data.sm")}`,
        )
        .setDescription(
          `${results[page - 1] || t("commands:admin.stickymsg.data.noDataFound")}`,
        )
        .setFooter({
          text: `Requested By: ${interaction.user.tag} | Page ${page} of ${pages}`,
          iconURL: interaction.user.avatarURL({dynamic: true}),
        });

      row.addComponents(getComponents.pagination);

      const msg = await interaction.editReply({
        embeds: [embed],
        components: [row],
      });

      await this.client.util.ButtonInteraction(
        interaction,
        msg,
        embed,
        results,
        page,
        pages,
      );

      return;
    }

    await interaction.guild.updateConfig({
      stickymsg: res.stickymsg
    })

    if (group === "content" && subGroup === "edit")
      await this.client.managers.database.redis.setKey(
        `sticky:${interaction.guild.id}:${channel.id}`,
        res.stickymsg[channel.id].textAmount,
        -1,
      );

    return interaction.editReply({
      embeds: [
        this.client.managers.embed.embed(interaction).setDescription(text),
      ],
    });
  }

  HandleErrors(interaction, e, t) {
    if (e.code === 50013) {
      this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:admin.stickymsg.data.missPerm"),
            t,
          ),
        ],
      });
    } else {
      this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:admin.stickymsg.data.wrong"),
            t,
          ),
        ],
      });
    }
  }
};