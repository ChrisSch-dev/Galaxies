const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const fishes = require("@assets/fish.json");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "fish",
      category: "Fun",
      description: "Go fishing",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const fishID = Math.floor(Math.random() * 15) + 1;
    let rarity;
    if (fishID < 5) rarity = t("commands:fun.fish.data.junk");
    else if (fishID < 8) rarity = t("commands:fun.fish.data.common");
    else if (fishID < 10) rarity = t("commands:fun.fish.data.uncommon");
    else if (fishID < 12) rarity = t("commands:fun.fish.data.rare");
    else if (fishID < 15) rarity = t("commands:fun.fish.data.epic");
    else rarity = t("commands:fun.fish.data.legendary");

    const fish = fishes[rarity];
    const worth = this.client.util.randomizeNumber(fish.min, fish.max);

    return interaction.reply({
      content: t("commands:fun.fish.data.response", {
        rarity,
        symbol: fish.symbol,
        price: String(worth),
      }),
    });
  }
};
