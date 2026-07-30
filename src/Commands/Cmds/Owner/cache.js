const Command = require('../../../Structures/Command')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "cache",
      description: "Manages discord.js internal cache or redis external cache.",
      category: "Owner",
      devOnly: true,
      requiredDevTags: ["info_auth"],
      type: "text",
      usage: ['cache <djs/redis>']
    });
  }

  /**
   *
   * @param {import('discord.js').Message} message
   * @param {Array} args
   * @param {import('i18next').getFixedT} t
   */
  async runLegacy({message, args, t}) {
    const type = args[0];
    if (!type || !['djs', 'redis'].includes(type)) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    })

    const msg = await message.reply({
      content: `${this.client.config.emotes.loading} Attempting to purge ${type === 'djs' ? "Internal (Discord.js) Cache" : "External (Redis) Cache"}. Please wait...`
    });

    try {
      type === 'djs' ? await this.client.managers.cache.wipeCache() : await this.client.managers.database.redis.clearALL();
    } catch (err) {
      this.client.logger.error(err.stack ?? err);

      await msg.edit({
        content: `${this.client.config.emotes.error} Something went wrong while trying to purge ${type} cache. Please try again later.\n\nError Encountered:\`\`\`\n${err.message}\n\`\`\``
      })

      return;
    }

    await msg.edit({
      content: `${this.client.config.emotes.success} Successfully purged ${type} cache.`
    })
  }
}
