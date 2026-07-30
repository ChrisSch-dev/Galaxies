const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "8ball",
      category: "Fun",
      description: "The magic 8ball",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption((option) =>
        option
          .setName("input")
          .setDescription("Input for magic 8ball")
          .setRequired(true),
      )
      
    this.createSlash(builder);
  }
  execute(interaction, res, t) {
    const response = t("commands:fun.8ball.data.possibleAnswer");

    const embed = this.client.managers.embed
      .custom()
      .addFields([
        {
          // eslint-disable-next-line no-irregular-whitespace
          name: `• ${t("commands:fun.8ball.data.question")}`,
          value: `${interaction.options.getString("input")}`,
        },
        {
          name: `• ${t("commands:fun.8ball.data.res")}`,
          value: `${response[Math.floor(Math.random() * response.length)]}`,
        },
      ])
      .setTimestamp()
      .setColor(this.client.config.colors.default)
      .setThumbnail(
        "https://images-ext-2.discordapp.net/external/Qdo8jyVkAwgM1s2mabg1dMQQE6-sYgIQ_Jcqwn7hYSY/http/www.freelogovectors.net/wp-content/uploads/2013/02/8_256x256-32.png",
      );

    interaction.reply({
      embeds: [embed],
    });
  }
};
