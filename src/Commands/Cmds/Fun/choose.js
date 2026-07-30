const { SlashCommandBuilder } = require("@discordjs/builders");
const Command = require("@structures/Command");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "choose",
      description:
        "Choose a random element from the supplied options, use a comma for multiple world selection.",
      category: "Fun",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption((opt) =>
        opt
          .setName("options")
          .setDescription("Options to choose")
          .setRequired(true),
      )
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const str = interaction.options.getString("options");
    const mode = str.includes(",") ? str.split(",") : str.split(" ");

    interaction.reply({
      content: `${t("commands:fun.choose.data.tc")}: ${mode.length}\n${t("commands:fun.choose.data.mc")}: ${mode[Math.floor(Math.random() * mode.length)] || t("commands:fun.choose.data.emptyOpt")}`,
    });
  }
};
