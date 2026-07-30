/* eslint-disable no-unused-vars */
const Command = require("@structures/Command");
const {
  CommandInteraction,
  ButtonStyle,
  ButtonBuilder,
  ActionRowBuilder,
  ModalBuilder,
  TextInputStyle,
  TextInputBuilder,
  MessageFlags
} = require("discord.js");
const { SlashCommandBuilder } = require("@discordjs/builders");
const { ChannelType } = require("discord-api-types/v10");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "embedcreator",
      description:
        "Creates an embed message with a custom title, color, description and channel to send to",
      category: "Utility",
      userPermissions: ["ManageChannels"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
      .addChannelOption((opt) =>
        opt
          .setName("channel")
          .setDescription("Channel the Embed should send to")
          .setRequired(true)
          .addChannelTypes(...[ChannelType.GuildText]),
      );

    this.createSlash(builder);
  }

  /**
   *
   * @param {CommandInteraction} interaction
   * @returns
   */
  async execute(interaction, res, t) {
    const channel = interaction.options.getChannel("channel");
    const embed = this.client.managers.embed.custom().setDescription("\u200B");

    const row1 = new ActionRowBuilder().addComponents([
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("title")}`)
        .setCustomId("title")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("description")}`)
        .setCustomId("description")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("color")}`)
        .setCustomId("color")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("footer")}`)
        .setCustomId("footer")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("author")}`)
        .setCustomId("author")
        .setStyle(ButtonStyle.Primary),
    ]);

    const row2 = new ActionRowBuilder().addComponents([
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("thumbnail")}`)
        .setCustomId("thumbnail")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("edit")} ${this.getLocal("image")}`)
        .setCustomId("image")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("add_field")}`)
        .setCustomId("add_field")
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("remove_field")}`)
        .setCustomId("remove_field")
        .setStyle(ButtonStyle.Primary),
    ]);

    const row3 = new ActionRowBuilder().addComponents([
      new ButtonBuilder()
        .setLabel(`${this.getLocal("cancel")}`)
        .setCustomId("cancel")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setLabel(`${this.getLocal("send")}`)
        .setCustomId("send")
        .setStyle(ButtonStyle.Success),
    ]);

    const msg = await interaction.reply({
      content: t("commands:utility.embedcreator.data.beingSent", {
        channel: channel.toString(),
      }),
      embeds: [embed],
      components: [row1, row2, row3],
    });

    const collector = await msg.createMessageComponentCollector();

    collector.on("collect", async (btn) => {
      if (btn.user.id !== interaction.user.id) return btn.deferUpdate();

      const Modal = new ModalBuilder()
        .setCustomId(`embedcreator:${btn.customId}`)
        .setTitle(
          `${this.getLocal("modify", { item: t(`commands:utility.embedcreator.data.${btn.customId.replace("add_field", "fields").replace("remove_field", "fields")}`) })}`,
        );

      if (btn.customId === "add_field") {
        if (btn.message.embeds[0].fields.length >= 25)
          return btn.reply({
            content: t("commands:utility.embedcreator.data.exceed"),
            flags: MessageFlags.Ephemeral,
          });

        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("field_title")
              .setLabel(this.getLocal("fieldTitle"))
              .setMaxLength(100)
              .setStyle(TextInputStyle.Short)
              .setRequired(true),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("field_description")
              .setLabel(this.getLocal("fieldDescription"))
              .setMaxLength(1024)
              .setStyle(TextInputStyle.Paragraph)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "remove_field") {
        if (!btn.message.embeds[0].fields.length)
          return btn.reply({
            content: t("commands:utility.embedcreator.data.noField"),
            flags: MessageFlags.Ephemeral,
          });

        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("field_number")
              .setLabel(this.getLocal("fieldNum"))
              .setPlaceholder(this.getLocal("placeholder"))
              .setStyle(TextInputStyle.Paragraph)
              .setMaxLength(1)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "image") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("image")
              .setLabel(this.getLocal("imageURL"))
              .setStyle(TextInputStyle.Short)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "thumbnail") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("thumbnail")
              .setLabel(this.getLocal("thumbnailURL"))
              .setStyle(TextInputStyle.Short)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "title") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("title")
              .setLabel(this.getLocal("embedTitle"))
              .setStyle(TextInputStyle.Short)
              .setMaxLength(100)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "description") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("description")
              .setLabel(this.getLocal("embedDescription"))
              .setStyle(TextInputStyle.Paragraph)
              .setMaxLength(2048)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "color") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("color")
              .setLabel(this.getLocal("embedColor"))
              .setStyle(TextInputStyle.Short)
              .setMaxLength(7)
              .setRequired(true),
          ),
        );
      } else if (btn.customId === "footer") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("footer_name")
              .setLabel(this.getLocal("footerName"))
              .setStyle(TextInputStyle.Short)
              .setRequired(true),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("footer_img")
              .setLabel(this.getLocal("footerImage"))
              .setStyle(TextInputStyle.Short)
              .setRequired(false),
          ),
        );
      } else if (btn.customId === "author") {
        Modal.addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("author_name")
              .setLabel(this.getLocal("authorName"))
              .setStyle(TextInputStyle.Short)
              .setRequired(true),
          ),
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId("author_img")
              .setLabel(this.getLocal("authorImage"))
              .setStyle(TextInputStyle.Short)
              .setRequired(false),
          ),
        );
      }

      if (
        [
          "author",
          "footer",
          "description",
          "color",
          "title",
          "image",
          "thumbnail",
          "add_field",
          "remove_field",
        ].includes(btn.customId)
      )
        return btn.showModal(Modal);

      if (btn.customId === "send") {
        await channel.send({ embeds: btn.message.embeds });

        await Promise.all([
          collector.stop(),
          btn.message.edit({
            components: [],
            embeds: [
              this.client.managers.embed
                .embed(interaction)
                .setDescription(
                  t("commands:utility.embedcreator.data.success"),
                ),
            ],
            content: null,
          }),
        ]);
      } else if (btn.customId === "cancel") {
        await Promise.all([
          collector.stop(),
          btn.message.edit({
            components: [],
            content: null,
            embeds: [
              this.client.managers.embed
                .embed(interaction)
                .setDescription(
                  t("commands:utility.embedcreator.data.canceled"),
                ),
            ],
          }),
        ]);
      }
    });
  }
};