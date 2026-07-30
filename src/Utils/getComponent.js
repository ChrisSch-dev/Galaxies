const { ButtonBuilder, ButtonStyle } = require("discord.js");

module.exports = {
  avatar: {
    locked: {
      png: new ButtonBuilder()
        .setLabel("PNG")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("png")
        .setDisabled(true),
      jpg: new ButtonBuilder()
        .setLabel("JPG")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("jpg")
        .setDisabled(true),
      webp: new ButtonBuilder()
        .setLabel("Webp")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("webp")
        .setDisabled(true),
      delete: new ButtonBuilder()
        .setLabel("\u200b")
        .setStyle(ButtonStyle.Danger)
        .setEmoji({ id: "1286334656844927090" })
        .setCustomId("del")
        .setDisabled(true),
    },
    normal: {
      png: new ButtonBuilder()
        .setLabel("PNG")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("png"),
      jpg: new ButtonBuilder()
        .setLabel("JPG")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("jpg"),
      webp: new ButtonBuilder()
        .setLabel("Webp")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("webp"),
      delete: new ButtonBuilder()
        .setLabel("\u200b")
        .setStyle(ButtonStyle.Danger)
        .setEmoji({ id: "1286334656844927090" })
        .setCustomId("del"),
    },
  },
  pagination: [
    new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setLabel("First")
      .setCustomId("first"),
    new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setLabel("Back")
      .setCustomId("back"),
    new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setLabel("Next")
      .setCustomId("next"),
    new ButtonBuilder()
      .setStyle(ButtonStyle.Primary)
      .setLabel("Last")
      .setCustomId("last"),
    new ButtonBuilder()
      .setStyle(ButtonStyle.Danger)
      .setLabel("Del")
      .setCustomId("del"),
  ],
};
