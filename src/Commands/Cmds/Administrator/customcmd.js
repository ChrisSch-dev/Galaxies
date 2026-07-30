const Command = require("../../../Structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const {
  ButtonStyle,
  ButtonBuilder,
  ActionRowBuilder,
  ModalBuilder,
  TextInputStyle,
  TextInputBuilder,
  MessageFlags,
  EmbedBuilder
} = require("discord.js");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "customcmd",
      description: "Manage Custom Commands of this guild",
      category: "Administrator",
      userPermissions: ["ManageGuild"],
      type: "slash"
    });
    const slash = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommand((cmd) => cmd
        .setName("status")
        .setDescription("Disables/Enables the status of all Custom Commands")
        .addBooleanOption((opt) => opt.setName("boolean").setDescription("Status").setRequired(true)))
      .addSubcommand((cmd) => cmd
        .setName("create")
        .setDescription("Creates a custom command")
        .addStringOption((opt) => opt
          .setName("type")
          .setRequired(true)
          .setDescription("The type of command response")
          .addChoices(...[{ name: "traditional", value: "traditional" }, { name: "embed", value: "embed" }]))
        .addStringOption((opt) => opt
          .setName("identifier")
          .setRequired(true)
          .setDescription("The identifier of this command.")))
      .addSubcommand((cmd) => cmd
        .setName("delete")
        .setDescription("Delete a custom command")
        .addStringOption((opt) => opt
          .setName("identifier")
          .setDescription("The identifier of the custom command")
          .setRequired(true)))
      .addSubcommand((cmd) => cmd
        .setName("edit")
        .setDescription("Edit a custom command response")
        .addStringOption((opt) => opt
          .setName("identifier")
          .setDescription("The identifier of the custom command")
          .setRequired(true)))
      .addSubcommand((cmd) => cmd
        .setName("blacklist")
        .setDescription("Blacklist/Whitelist a role from being able to use Custom Commands")
        .addRoleOption((opt) => opt
          .setName("role")
          .setDescription("Select a role!")
          .setRequired(true)))
      .addSubcommand((cmd) => cmd.setName("list").setDescription("Lists all custom commands"));

    this.createSlash(slash);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();

    const premium = res.premium.status;

    const group = interaction.options.getSubcommand();

    if (group === "create") {
      if (res.customcmd.customs.length >= 2 && !premium) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.customcmd.data.premiumRequired"), t)]
      });

      const type = interaction.options.getString("type");
      const identifier = interaction.options.getString("identifier").toLowerCase();

      const FindDuplicate = res.customcmd.customs.find(c => c.identifier.toLowerCase() === identifier);
      if (FindDuplicate) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.customcmd.data.invalidType2"), t)]
      });

      if (this.client.commands.get(identifier)) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.customcmd.data.invalid"), t)]
      });

      /**
       *
       * @type {{identifier: string, type: string, reply: {content: null|string|CustomEmbed}, createdBy: import("discord.js").Snowflake}}
       */
      const CustomCommandObject = {
        identifier: identifier, // NOT NULLABLE
        type: type, // Traditional or Embed
        reply: {
          content: null // Either a string or an Embed Object (Instance of CustomEmbed)
        },
        createdBy: interaction.user.id
      };

      const sendOptions = type === "traditional" ? {
        content: `*${this.getLocal("trad")}*`, components: this.getComp(type)
      } : {
        content: `*${this.getLocal("embed")}*`,
        embeds: [this.client.managers.embed.custom().setDescription("\u200B")],
        components: this.getComp(type)
      };

      const msg = await interaction.editReply(sendOptions);

      return await this.ButtonInteraction(interaction, msg, res, CustomCommandObject, type, "create", t);
    } else if (group === "list") {
      const format = t("commands:admin.customcmd.data.embedListTitle");

      const embed = this.client.managers.embed
        .embed(interaction)
        .setDescription(`${format}\n${res.customcmd.customs.map((c) => `${this.client.config.prefix}${c.identifier} | ${c.type} | ${!c.createdBy ? t("general:unknown") : `<@${c.createdBy}>`}`).join("\n")}`)
        .addFields({
          name: t("commands:admin.customcmd.data.blRole"),
          value: `${res.customcmd.custom_blacklist.map((c) => `<@&${c}>`).join(" | ") || t("general:none")}`
        });

      return await interaction.editReply({
        embeds: [embed]
      });
    } else if (group === "status") {
      res.customcmd.status = interaction.options.getBoolean("boolean");
    } else if (group === "delete") {
      const string = interaction.options.getString("identifier");

      if (res.customcmd.customs.findIndex((obj) => obj.identifier === string) === -1) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.customcmd.data.notFound"), t)]
      });

      res.customcmd.customs.splice(res.customcmd.customs.findIndex((obj) => obj.identifier === string), 1);
    } else if (group === "blacklist") {
      const role = interaction.options.getRole("role");

      if (res.customcmd.custom_blacklist.length >= 2 && !premium) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.customcmd.data.rolePremiumRequired"), t)]
      });

      if (res.customcmd.custom_blacklist.includes(role.id)) {
        res.customcmd.custom_blacklist.splice(res.customcmd.custom_blacklist.findIndex((obj) => role.id === obj), 1);
      } else {
        res.customcmd.custom_blacklist.push(role.id);
      }
    } else if (group === "edit") {
      const identifier = interaction.options.getString("identifier");

      const CustomLocate = res.customcmd.customs.find(c => c.identifier.toLowerCase() === identifier);
      if (!CustomLocate) return interaction.editReply({
        embeds: [this.client.managers.embed.error.cmdError(t("commands:admin.customcmd.data.notFound"), t)]
      });

      const sendOptions = CustomLocate.type === "traditional" ? {
        content: `${CustomLocate.reply.content}`, components: this.getComp(CustomLocate.type)
      } : {
        embeds: [new EmbedBuilder(CustomLocate.reply.content).setDescription(CustomLocate.reply.content.description || "\u200B")],
        components: this.getComp(CustomLocate.type)
      };

      const msg = await interaction.editReply(sendOptions);

      return await this.ButtonInteraction(interaction, msg, res, CustomLocate, CustomLocate.type, "edit", t);
    }

    await interaction.guild.updateConfig({ customcmd: res.customcmd });

    return interaction.editReply({
      embeds: [this.client.managers.embed
        .embed(interaction)
        .setDescription(t("general:successUpdateConf"))]
    });
  }

  getComp(type) {
    const row1 = new ActionRowBuilder().addComponents([new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("title")}`)
      .setCustomId("title")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("description")}`)
      .setCustomId("description")
      .setStyle(ButtonStyle.Primary)
      .setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("color")}`)
      .setCustomId("color")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("footer")}`)
      .setCustomId("footer")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("author")}`)
      .setCustomId("author")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional")]);

    const row2 = new ActionRowBuilder().addComponents([new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("thumbnail")}`)
      .setCustomId("thumbnail")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("image")}`)
      .setCustomId("image")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("content")}`)
      .setCustomId("content")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "embed"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("add_field")}`)
      .setCustomId("add_field")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional"), new ButtonBuilder()
      .setLabel(`${this.getLocal("edit")} ${this.getLocal("remove_field")}`)
      .setCustomId("remove_field")
      .setStyle(ButtonStyle.Primary).setDisabled(type === "traditional")]);

    const row3 = new ActionRowBuilder().addComponents([new ButtonBuilder()
      .setLabel(`${this.getLocal("cancel")}`)
      .setCustomId("cancel")
      .setStyle(ButtonStyle.Danger), new ButtonBuilder()
      .setLabel(`${this.getLocal("comp")}`)
      .setCustomId("complete")
      .setStyle(ButtonStyle.Success), new ButtonBuilder()
      .setLabel(this.getLocal("obtain"))
      .setCustomId("obtain")
      .setStyle(ButtonStyle.Secondary)
    ]);

    return [row1, row2, row3];
  }

  async ButtonInteraction(interaction, msg, res, CustomCommand, type, Action, t) {
    const collector = await msg.createMessageComponentCollector();

    collector.on("collect", async (btn) => {
      if (btn.user.id !== interaction.user.id) return btn.deferUpdate();

      const Modal = new ModalBuilder()
        .setCustomId(`customcmd:${btn.customId}`)
        .setTitle(`${this.getLocal("modify", { item: t(`commands:admin.customcmd.data.${btn.customId.replace("add_field", "fields").replace("remove_field", "fields")}`) })}`);

      if (btn.customId === "add_field") {
        if (btn.message.embeds[0].fields.length >= 25) return btn.reply({
          content: this.getLocal("exceed"), flags: MessageFlags.Ephemeral
        });

        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("field_title")
          .setLabel(this.getLocal("fieldTitle"))
          .setMaxLength(100)
          .setStyle(TextInputStyle.Short)
          .setRequired(true)), new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("field_description")
          .setLabel(this.getLocal("fieldDescription"))
          .setMaxLength(1024)
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)));
      } else if (btn.customId === "remove_field") {
        if (!btn.message.embeds[0].fields.length) return btn.reply({
          content: t("commands:admin.customcmd.data.noField"), flags: MessageFlags.Ephemeral
        });

        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("field_number")
          .setLabel(this.getLocal("fieldNum"))
          .setPlaceholder(this.getLocal("placeholder"))
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(1)
          .setRequired(true)));
      } else if (btn.customId === "image") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("image")
          .setLabel(this.getLocal("imageURL"))
          .setStyle(TextInputStyle.Short)
          .setRequired(true)));
      } else if (btn.customId === "thumbnail") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("thumbnail")
          .setLabel(this.getLocal("thumbnailURL"))
          .setStyle(TextInputStyle.Short)
          .setRequired(true)));
      } else if (btn.customId === "title") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("title")
          .setLabel(this.getLocal("embedTitle"))
          .setStyle(TextInputStyle.Short)
          .setMaxLength(100)
          .setRequired(true)));
      } else if (btn.customId === "description") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("description")
          .setLabel(this.getLocal("embedDescription"))
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(2048)
          .setRequired(true)));
      } else if (btn.customId === "color") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("color")
          .setLabel(this.getLocal("embedColor"))
          .setStyle(TextInputStyle.Short)
          .setMaxLength(7)
          .setRequired(true)));
      } else if (btn.customId === "footer") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("footer_name")
          .setLabel(this.getLocal("footerName"))
          .setStyle(TextInputStyle.Short)
          .setRequired(true)), new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("footer_img")
          .setLabel(this.getLocal("footerImage"))
          .setStyle(TextInputStyle.Short)
          .setRequired(false)));
      } else if (btn.customId === "author") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("author_name")
          .setLabel(this.getLocal("authorName"))
          .setStyle(TextInputStyle.Short)
          .setRequired(true)), new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("author_img")
          .setLabel(this.getLocal("authorImage"))
          .setStyle(TextInputStyle.Short)
          .setRequired(false)));
      } else if (btn.customId === "content") {
        Modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder()
          .setCustomId("content")
          .setLabel(this.getLocal("content"))
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(1024)
          .setRequired(true)));
      } else if (btn.customId === "obtain") {
        return btn.reply({
          content: type === 'traditional' ? `\`\`\`\n${btn.message.content || "No Content Available"}\`\`\`` : `\`\`\`\n${btn.message.embeds[0].description || "No Content Available"}\`\`\``,
          flags: MessageFlags.Ephemeral
        })
      }

      if (["author", "footer", "description", "color", "title", "image", "thumbnail", "add_field", "remove_field", "content"].includes(btn.customId)) return btn.showModal(Modal);

      if (btn.customId === "complete") {
        CustomCommand.reply.content = type === "traditional" ? btn.message.content : btn.message.embeds[0];

        if (Action === "create") res.customcmd.customs.push(CustomCommand);
        if (Action === "edit") res.customcmd.customs.find(c => c.identifier === CustomCommand.identifier).reply.content = CustomCommand.reply.content;

        await collector.stop();

        await interaction.guild.updateConfig({ customcmd: res.customcmd });

        return await btn.message.edit({
          embeds: [this.client.managers.embed
            .embed(interaction)
            .setDescription(this.getLocal("successUpdateConf", { identifier: CustomCommand.identifier }))],
          components: [],
          content: null
        });
      } else if (btn.customId === "cancel") {
        await Promise.all([collector.stop(), btn.message.edit({
          components: [], content: null, embeds: [this.client.managers.embed
            .embed(interaction)
            .setDescription(this.getLocal("pc"))]
        })]);
      }
    });
  }
};
