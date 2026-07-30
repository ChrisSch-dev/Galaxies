const ErrorEmbeds = require('../../Utils/Embed/ErrorEmbeds')
const CustomEmbed = require('../../Utils/Embed/CustomEmbed')
const { Message } = require('discord.js');

module.exports = class EmbedManager {
    /**
     * Client Property
     * @param {import('../Client')} client Client
     */
    constructor(client) {
        this.client = client;
        this.error = new ErrorEmbeds(this.client)
    }
    /**
     * Returns a CustomEmbed Class
     * @returns {CustomEmbed}
     */
    custom() {
        return new CustomEmbed()
    }

  /**
   *
   * @param {import('discord.js').CommandInteraction} interaction
   * @returns {CustomEmbed}
   */
    embed(interaction) {
        const type = interaction instanceof Message ? "author" : "user"

        return this.custom()
            .setColor(this.client.config.colors.default)
            .setAuthor(interaction[type].tag, interaction[type].avatarURL({ dynamic: true }))
            .setFooter(this.client.user.tag, this.client.user.avatarURL({ dynmaic: true }))
            .setTimestamp()
    }
}