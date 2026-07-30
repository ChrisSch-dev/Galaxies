const { SlashCommandBuilder } = require("@discordjs/builders");
const Command = require("@structures/Command");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "categories",
      description: "Disables/Enables the specific category",
      category: "Administrator",
      userPermissions: ["Administrator"],
      type: "slash"
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addStringOption((opt) =>
        opt
          .setName("category")
          .setDescription("Category to enable/disable")
          .setRequired(false)
          .addChoices(
            ...[
              { name: "Moderation", value: "moderation" },
              { name: "Fun", value: "fun" },
              { name: "Utility", value: "utility" },
              { name: "Economy", value: "economy" },
              { name: "Giveaway", value: "giveaway" },
              { name: "Level", value: "level" }
            ]
          )
      );

    this.createSlash(builder);
  }

  async execute(interaction, res, t) {
    await interaction.deferReply();
    const string = interaction.options.getString("category");
    let text;

    if (!string) return interaction.editReply({
      embeds: [this.client.managers.embed.embed(interaction).addFields([
        {
          name: this.getLocal("disCat"),
          value: `${res.disabled.categories.map(c => `\`${this.client.util.titleCase(c)}\``).join(" | ") || this.getLocal("nDisCat")}`
        }
      ])]
    });

    if (!res.disabled.categories.includes(string)) {
      res.disabled.categories.push(string);

      text = t("commands:admin.categories.data.enabled", {
        cat: t(`commands:admin:categories.data.${string}`)
      });
    } else if (res.disabled.categories.includes(string)) {
      res.disabled.categories.splice(res.disabled.categories.findIndex(strSe => string === strSe), 1);

      text = t("commands:admin.categories.data.disabled", {
        cat: t(`commands:admin:categories.data.${string}`)
      });
    }

    await interaction.guild.updateConfig({
      disabled: res.disabled
    });

    return interaction.editReply({
      embeds: [
        this.client.managers.embed.embed(interaction).setDescription(text)
      ]
    });
  }
};
