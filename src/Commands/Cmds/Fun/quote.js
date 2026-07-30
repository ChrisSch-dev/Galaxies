const quotes = require("@assets/quotes.json");
const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "quote",
      category: "Fun",
      description: "Get a random quote",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
    this.createSlash(builder);
  }
  execute(interaction) {
    const fetch = quotes[Math.floor(Math.random() * quotes.length)];

    interaction.reply({
      content: `${fetch.content}\n\n- ${fetch.author}`,
    });
  }
};
