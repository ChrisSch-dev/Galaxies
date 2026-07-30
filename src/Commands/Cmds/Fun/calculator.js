const { SlashCommandBuilder } = require("@discordjs/builders");
const Command = require("@structures/Command");
const Games = require("../../../Utils/Handlers");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "calculator",
      description: "Creates a calculator",
      category: "Fun",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption(opt => opt.setName("expression").setDescription("Math Expression to calculate").setRequired(false))
      
    this.createSlash(builder);
  }
  async execute(interaction) {
    const string = interaction.options.getString("expression");

    if (!string) {
      new Games.Calculator(this.client, interaction).init();
    } else {
      let result;

      const fetchLastAns = await this.client.managers.database.redis.getKey(`maths:${interaction.guild.id}:${interaction.user.id}`, false) ?? 0

      try {
        result = require("mathjs").evaluate(string.replace("@", fetchLastAns));
      } catch (e) {
        result = e.name === "SyntaxError" ? "Syntax Error" : "Math Error"
      }

      if (typeof result === 'number' || typeof result === 'bigint') await this.client.managers.database.redis.setKey(`maths:${interaction.guild.id}:${interaction.user.id}`, result);

      interaction.reply({
        content: `Results: \`${result}\``
      })
    }

  }
};
