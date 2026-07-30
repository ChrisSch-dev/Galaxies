const { AttachmentBuilder } = require("discord.js");
const { Canvas } = require("canvacord");
const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "imagefilter",
      description: "Image Filter Command",
      category: "Fun",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addSubcommandGroup((opt) =>
        opt
          .setName("avatar")
          .setDescription("Imagefilter that uses Profile Pictures")
          .addSubcommand((opt) =>
            opt
              .setName("invert")
              .setDescription("Invert the specified user's avatar image")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a user!")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("trigger")
              .setDescription("Applies the trigger image filter")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a target")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("wasted")
              .setDescription("Applies the wasted image filter")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a target")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("wanted")
              .setDescription("Applies the wanted image filter")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a target")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("rip")
              .setDescription("Applies the rest in peace filter")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a target")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("trash")
              .setDescription("Applies the trash filter")
              .addUserOption((opt) =>
                opt
                  .setName("target")
                  .setDescription("Select a target")
                  .setRequired(true),
              ),
          ),
      )
      .addSubcommandGroup((opt) =>
        opt
          .setName("text")
          .setDescription("Imagefilter that uses the entered text")
          .addSubcommand((opt) =>
            opt
              .setName("comment")
              .setDescription("Shows your text as a Youtube Comment")
              .addStringOption((opt) =>
                opt
                  .setName("string")
                  .setDescription("Comment to send")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("changemymind")
              .setDescription("Change My Mind filter")
              .addStringOption((opt) =>
                opt
                  .setName("string")
                  .setDescription("Text to send")
                  .setRequired(true),
              ),
          )
          .addSubcommand((opt) =>
            opt
              .setName("clyde")
              .setDescription("Make Clyde say something")
              .addStringOption((opt) =>
                opt
                  .setName("string")
                  .setDescription("Text to send")
                  .setRequired(true),
              ),
          ),
      )
      
    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    await interaction.deferReply();

    const group = interaction.options.getSubcommandGroup();
    const opt = interaction.options.getSubcommand();
    const string = interaction.options.getString("string");
    const user = interaction.options.getUser("target");
    let sendOpt = { content: null, files: [] };

    if (!user && group !== "text")
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(t("general:uNotFound"), t),
        ],
      });

    if (group === "avatar") {
      const avatar = user.displayAvatarURL({ extension: "png" });

      if (!avatar)
        return this.client.util.safeReply(interaction, {
          embeds: [
            this.client.managers.embed.error.cmdError(t("general:uNoPfp"), t),
          ],
        });

      if (opt === "invert") {
        const image = await Canvas.invert(avatar);

        sendOpt = {
          content: `${this.getString(user, t("commands:fun.imagefilter.data.invert"))}`,
          files: [new AttachmentBuilder(image, { name: "inverted.png" })],
        };
      } else if (opt === "trigger") {
        const image = await Canvas.trigger(avatar);

        sendOpt = {
          content: `${this.getString(user, t("commands:fun.imagefilter.data.trigger"))}`,
          files: [new AttachmentBuilder(image, { name: "triggered.gif" })],
        };
      } else if (opt === "wanted") {
        const image = await Canvas.wanted(avatar);

        sendOpt = {
          content: `${this.getString(user, t("commands:fun.imagefilter.data.wanted"))}`,
          files: [new AttachmentBuilder(image, { name: "wanted.png" })],
        };
      } else if (opt === "wasted") {
        const image = await Canvas.wasted(avatar);

        sendOpt = {
          content: `${this.getString(user, t("commands:fun.imagefilter.data.wasted"))}`,
          files: [new AttachmentBuilder(image, { name: "wasted.png" })],
        };
      } else if (opt === "rip") {
        const image = await Canvas.rip(avatar);

        sendOpt = {
          content: `${this.getString(user, t("commands:fun.imagefilter.data.rip"))}`,
          files: [new AttachmentBuilder(image, { name: "rip.png" })],
        };
      } else if (opt === "trash") {
        const image = await Canvas.trash(avatar);

        sendOpt = {
          content: `${this.getString(user, t("commands:fun.imagefilter.data.trash"))}`,
          files: [new AttachmentBuilder(image, { name: "trash.png" })],
        };
      }
      return interaction.editReply(sendOpt);
    } else if (group === "text") {
      if (opt === "comment") {
        const yt = await Canvas.youtube({
          avatar: interaction.user.avatarURL({
            extension: "png",
          }),
          username: interaction.user.tag,
          content: string,
          dark: true,
        });

        const ath = new AttachmentBuilder(yt, "comment.png");

        interaction.editReply({
          content: `${this.getString(interaction.user, t("commands:fun.imagefilter.data.ytCmt"))}`,
          files: [ath],
        });
      } else if (opt === "changemymind") {
        const img = await Canvas.changemymind(string);

        interaction.editReply({
          content: `${this.getString(interaction.user, t("commands:fun.imagefilter.data.cmm"))}`,
          files: [new AttachmentBuilder(img, "changemymind.png")],
        });
      } else if (opt === "clyde") {
        const img = await Canvas.clyde(string);

        interaction.editReply({
          content: `${this.getString(interaction.user, t("commands:fun.imagefilter.data.clyde"))}`,
          files: [new AttachmentBuilder(img, "clyde.png")],
        });
      }
    }
  }
  getString(user, name, emoji) {
    return `${emoji || this.client.config.emotes.success} | **${user.tag}** - \`${name}\``;
  }
};
