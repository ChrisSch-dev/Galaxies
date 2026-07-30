const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "fortune",
      category: "Fun",
      description: "Get a fortune",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const Fortune = t("commands:fun.fortune.data.possibleAnswer");

    interaction.reply({
      content: `${Fortune[Math.round(Math.random() * (Fortune.length - 1))]}`,
    });
  }
};
