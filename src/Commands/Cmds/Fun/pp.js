const Command = require("@structures/Command");
const { SlashCommandBuilder } = require("@discordjs/builders");
const i18next = require("i18next");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "pp",
      description: "PP Size (if you know, you know)",
      category: "Fun",
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      
    this.createSlash(builder);
  }

  async execute(interaction, _, t) {
    let size = await this.client.managers.database.redis.getKey(
      `fun_pp:${interaction.user.id}`,
      false,
    );

    if (!size) {
      size = this.client.util.randomizeNumber(1, 20);

      await this.client.managers.database.redis.setKey(
        `fun_pp:${interaction.user.id}`,
        size,
        43200,
      );
    }

    interaction.reply({
      embeds: [
        this.client.managers.embed
          .embed(interaction)
          .setTitle(
            t("commands:fun.pp.data.title", { user: interaction.user.tag }),
          )
          .setDescription(
            t("commands:fun.pp.data.description", {
              cock: `8${"=".repeat(size)}D`,
              size: String(size),
              plural:
                size > 1 || i18next.resolvedLanguage === "en-US" ? "es" : "",
            }),
          ),
      ],
    });
  }
};
