const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "guildCreate",
      trigger: "on",
      disabled: false,
      type: "client",
    });
  }
  callback(guild) {
    if (this.client.ws.status !== 0) return;

    this.client.managers.webhook.sendWebhook(this.client.config.webhook.join, {
      content: `[Guild Join] Guild Name: ${guild.name} | Guild Members: ${guild.memberCount} | Guild ID: ${guild.id} | Owner ID: ${guild.ownerId}`,
    });
    this.client.logger.log(
      "Guild Join",
      `Guild Name: ${guild.name} | Guild Members: ${guild.memberCount} | Guild ID: ${guild.id} | Owner ID: ${guild.ownerId}`,
    );
  }
};
