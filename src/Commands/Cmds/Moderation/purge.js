const { Collection } = require("discord.js");
const Command = require("@structures/Command");
const { RESTJSONErrorCodes } = require("discord-api-types/v10");
const { SlashCommandBuilder } = require("@discordjs/builders");

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "purge",
      description:
        "Purge the specified amount of messages. Max is 99 messages per time",
      category: "Moderation",
      userPermissions: ["ManageMessages"],
      botPermissions: ["ManageMessages"],
      type: "slash",
    });
    const builder = new SlashCommandBuilder()
      .setName(this.name)
      .setDescription(this.description)
      .addIntegerOption((opt) =>
        opt
          .setName("amount")
          .setDescription("Amount to purge")
          .setRequired(true)
          .setMinValue(2)
          .setMaxValue(100),
      )
      
    this.createSlash(builder);
  }
  async execute(interaction, res, t) {
    const str = interaction.options.getInteger("amount");

    try {
      const messages = await this.purge(
        res,
        interaction,
        interaction.guild.channels.cache.get(interaction.channelId),
        str,
        [],
        t,
      );
      const list = this.client.util.removeDuplicates(
        messages.map((msg) => msg.author.tag),
      );

      let content = `${this.client.config.emotes.success} ${t("commands:moderation.purge.data.success", { amount: String(messages.length), plural: messages.length <= 1 ? "message" : "messages" })}!\n\n${list.map((tag) => `${tag}: ${messages.filter((msg) => msg.author.tag === tag).length}`).join("\n")}`;
      if (content.length > 2000)
        content = `${this.client.config.emotes.success} ${t("commands:moderation.purge.data.success", { amount: String(messages.length), plural: messages.length <= 1 ? "message" : "messages" })}!`;

      this.client.util.safeReply(interaction, {
        embeds: [
          this.client.managers.embed
            .embed(interaction)
            .setDescription(`${content}`),
        ],
      });
      // eslint-disable-next-line no-unused-vars
    } catch (e) {
      //.
    }
  }
  async purge(res, interaction, channel, amount, collected = [], t) {
    let messages = await channel.messages
      .fetch({
        limit: amount > 100 ? 100 : amount,
      })
      .catch(() => {
        //.
      });

    if (!messages) messages = new Collection();

    const { size } = messages;
    let messages2 = messages.filter((msg) => !msg.pinned);

    collected.push(...messages2.values());

    try {
      await channel.bulkDelete(messages2);
    } catch (e) {
      let text = " ";
      if (
        e.code ===
        RESTJSONErrorCodes.OneOfTheMessagesProvidedWasTooOldForBulkDelete
      ) {
        text = t("commands:moderation.purge.data.14daysOld");
      } else {
        this.client.logger.error(e.stack);
        text = t("commands:moderation.purge.data.err");
      }

      return this.client.util.safeReply(interaction, {
        embeds: [this.client.managers.embed.error.cmdError(`${text}`, t)],
      });
    }
    if (size !== 100) {
      return collected;
    }

    amount -= amount > 100 ? 100 : amount;

    return this.purge(res, interaction, channel, amount, collected);
  }
};
