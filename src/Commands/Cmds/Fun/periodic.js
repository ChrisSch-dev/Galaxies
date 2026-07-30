const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const { AttachmentBuilder } = require("discord.js");
const periodic = require("../../../assets/js/periodic");
const { createCanvas } = require("canvas");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "periodic",
      category: "Fun",
      description:
        "Fetches a random element or the specified element from the periodic table",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
      .addStringOption((opt) =>
        opt
          .setName("element")
          .setDescription("Name, Symbol or Atomic Number of the Element")
          .setRequired(false),
      );
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const str = interaction.options.getString("element")?.toLowerCase();

    const element = str
      ? periodic.find(
          (c) =>
            c.name.toLowerCase() === str ||
            c.symbol.toLowerCase() === str ||
            c.atomic_number === Number(str),
        )
      : periodic[Math.floor(Math.random() * periodic.length)];
    if (!element)
      return this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed.error.cmdError(
            t("commands:fun.periodic.data.nthFound"),
            t,
          ),
        ],
      });

    return interaction.reply({
      embeds: [
        this.client.managers.embed
          .embed(interaction)
          .setTitle(`${element.name} (${element.symbol})`)
          .addFields([
            {
              name: t("commands:fun.periodic.data.atomicNum"),
              value: `${element.atomic_number}`,
              inline: true,
            },
            {
              name: t("commands:fun.periodic.data.atomicMass"),
              value: `${element.atomic_mass}`,
              inline: true,
            },
            {
              name: t("commands:fun.periodic.data.pos"),
              value: t("commands:fun.periodic.data.posDesc", {
                period: String(element.period),
                group: String(element.group),
              }),
              inline: true,
            },
            {
              name: t("commands:fun.periodic.data.summary"),
              value: element.summary,
            },
          ])
          .setThumbnail("attachment://img.png"),
      ],
      files: [
        this.createSymbolImage(
          element.name,
          element.atomic_number,
          element.atomic_mass,
          element.symbol,
        ),
      ],
    });
  }
  createSymbolImage(element, atomic_num, atomic_mass, symbol) {
    const canvas = createCanvas(500, 500);
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#34444c";
    ctx.fillRect(0, 0, 500, 500);

    ctx.fillStyle = "#f2c204";
    ctx.fillRect(0, 470, 500, 30);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = "200px prisma";
    ctx.fillText(symbol, 250, 235);

    ctx.font = "45px prisma";
    ctx.fillText(element, 250, 433);

    ctx.font = "45px prisma";
    ctx.fillText(atomic_num, 250, 83);

    ctx.font = "33px prisma";
    ctx.fillText(atomic_mass, 250, 389);

    const buffer = canvas.toBuffer();

    return new AttachmentBuilder(buffer, { name: "img.png" });
  }
};
