const Event = require("@structures/Event");

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "shardError",
      trigger: "on",
      type: "client",
    });
  }
  callback(err, id) {
    this.client.logger.log(
      "ShardingManager",
      `Shard ${id} received an error\n${err.stack || err}`,
    );

    this.client.managers.webhook.sendWebhook(this.client.config.webhook.ready, {
      content: `[ShardManager] Shard ${id} encountered an error.\n${err.stack || err}`,
    });
  }
};
