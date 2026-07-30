const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "shardDisconnect",
      trigger: "on",
      type: "client",
    });
  }
  callback(_e, id) {
    this.client.logger.log(
      "ShardingManager",
      `Shard ${id} just got disconnected`,
    );

    this.client.managers.webhook.sendWebhook(this.client.config.webhook.ready, {
      content: `[ShardManager] Shard ${id} is disconnected.`,
    });
  }
};
