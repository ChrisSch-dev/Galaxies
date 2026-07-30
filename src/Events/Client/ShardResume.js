const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "shardResume",
      trigger: "on",
      type: "client",
    });
  }
  callback(id) {
    this.client.logger.log(
      "ShardingManager",
      `Shard ${id} has been sucessfully resumed.`,
    );

    this.client.managers.webhook.sendWebhook(this.client.config.webhook.ready, {
      content: `[ShardManager] Shard ${id} has successfully been resumed.`,
    });
  }
};
