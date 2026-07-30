const Modal = require("../../Structures/Modal");
const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = class extends Modal {
  constructor(...args) {
    super(...args, {
      name: "customcmd",
    });
  }

  async run(interaction, t) {
    const customId = interaction.customId.split(":")[1];
    const currentEmbed = interaction.message.embeds[0];
    const newEmbed = new EmbedBuilder(currentEmbed);

    if (customId === "title") {
      interaction.message.edit({
        embeds: [
          newEmbed.setTitle(interaction.fields.getTextInputValue("title")),
        ],
      });
    } else if (customId === "description") {
      interaction.message.edit({
        embeds: [
          newEmbed.setDescription(
            interaction.fields.getTextInputValue("description"),
          ),
        ],
      });
    } else if (customId === "color") {
      const color = interaction.fields.getTextInputValue("color");

      if (
        !color.match("(^(#|0x)?([a-fA-F0-9]){6}$)|(^(#|0x)?([a-fA-F0-9]){3}$)")
      )
        return interaction.reply({
          content: t("commands:utility.embedcreator.data.invalidHex"),
          flags: MessageFlags.Ephemeral,
        });

      interaction.message.edit({
        embeds: [newEmbed.setColor(color)],
      });
    } else if (customId === "author") {
      const author_name = interaction.fields.getTextInputValue("author_name");
      const author_img = interaction.fields.getTextInputValue("author_img");

      let hasValidURL = false;

      if (author_img && this.isURL(author_img)) hasValidURL = true;

      interaction.message.edit({
        embeds: [
          newEmbed.setAuthor({
            name: author_name,
            iconURL: hasValidURL ? author_img : undefined,
          }),
        ],
      });
    } else if (customId === "footer") {
      const footer_name = interaction.fields.getTextInputValue("footer_name");
      const footer_img = interaction.fields.getTextInputValue("footer_img");

      let hasValidURL = false;

      if (footer_img && this.isURL(footer_img)) hasValidURL = true;

      interaction.message.edit({
        embeds: [
          newEmbed.setFooter({
            iconURL: hasValidURL ? footer_img : undefined,
            text: footer_name,
          }),
        ],
      });
    } else if (customId === "thumbnail") {
      const thumbnail = interaction.fields.getTextInputValue("thumbnail");

      if (!this.isURL(thumbnail))
        return interaction.reply({
          content: t("commands:utility.embedcreator.data.invalidURL"),
          flags: MessageFlags.Ephemeral,
        });

      interaction.message.edit({ embeds: [newEmbed.setThumbnail(thumbnail)] });
    } else if (customId === "image") {
      const image = interaction.fields.getTextInputValue("image");

      if (!this.isURL(image))
        return interaction.reply({
          content: t("commands:utility.embedcreator.data.invalidURL"),
          flags: MessageFlags.Ephemeral,
        });

      interaction.message.edit({ embeds: [newEmbed.setImage(image)] });
    } else if (customId === "add_field") {
      const title = interaction.fields.getTextInputValue("field_title");
      const description =
        interaction.fields.getTextInputValue("field_description");

      interaction.message.edit({
        embeds: [newEmbed.addFields({ name: title, value: description })],
      });
    } else if (customId === "remove_field") {
      const fielders = interaction.message.embeds[0].fields;
      const number = parseInt(
        interaction.fields.getTextInputValue("field_number"),
      );

      if (!number || number < 1 || number > 25)
        return interaction.reply({
          content: t("commands:utility.embedcreator.data.between"),
          flags: MessageFlags.Ephemeral,
        });

      if (fielders.length < number)
        return interaction.reply({
          content: t("commands:utility.embedcreator.data.noPos", {
            number: String(number),
          }),
          flags: MessageFlags.Ephemeral,
        });

      fielders.splice(number - 1, 1);

      interaction.message.edit({
        embeds: [newEmbed.setFields(fielders)],
      });
    } else if (customId === 'content') {
      const content = interaction.fields.getTextInputValue("content");

      interaction.message.edit({
        content: content,
      })
    }

    await interaction.reply({
      content: `${t("commands:admin.customcmd.data.update", { item: t(`commands:admin.customcmd.data.${customId.replace("remove_field", "eFields").replace("add_field", "eFields")}`) })}`,
      flags: MessageFlags.Ephemeral,
    });
  }

  isURL(txt) {
    try {
      new URL(txt);

      return true;
    } catch (_) {
      return false;
    }
  }
};
