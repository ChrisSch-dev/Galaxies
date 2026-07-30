const { WebhookClient } = require('discord.js');

module.exports = class WebhookManager {
    /**
     * 
     * @param {import('../Client')} client client
     */
    constructor(client) {
        this.client = client;
    }

  /**
   *
   * @param {String} url
   * @param {import('discord.js').MessageCreateOptions} data
   * @returns {Promise<void>}
   */
    async sendWebhook(url, data = {}) {
        const [id, token] = url.slice('https://discord.com/api/webhooks/'.length).split('/');

        const webhook = new WebhookClient({
            id,
            token
        });

        if (data.content) data.content += `\n\nFrom: ${this.client?.user?.username || "UNKNOWN"}`
        else data.content = `From: ${this.client?.user?.username || "UNKNOWN"}`

        await webhook.send(data).catch(this.client.logger.error);
    }
}