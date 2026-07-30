const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "shardReady",
      trigger: "on",
      type: "client",
    });
  }
  callback(id) {
    this.client.logger.log("ShardingManager", `Shard ${id} is ready.`);

    this.client.managers.webhook.sendWebhook(this.client.config.webhook.ready, {
      content: `[ShardManager] Shard ${id} is ready.`,
    });
  }
};
