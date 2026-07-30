/* eslint-disable no-undef */
const moment = require("moment");
const Event = require("../../Structures/Event");
const MessageBrokerManager = require('../../Structures/Managers/MessageBrokerManager');

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "ready",
      trigger: "on",
      disabled: false,
      type: "client",
    });
  }
  async callback() {
    const loadMessage = [
      `Logged in as ${this.client.user.tag} - ${this.client.beta ? "BETA CLIENT" : "PRODUCTION CLIENT"}`,
      `Loaded ${this.client.commands.size} Commands`,
      `Loaded ${this.client.events.size} Events`,
      `Loaded ${this.client.modals.size} Modals`,
      `Loaded ${this.client.guilds.cache.size} guilds`,
      `Operating on v${this.client.version}`,
      `Time: ${moment(Date.now()).format("LL")}`,
    ];
    for (const msg of loadMessage)
      this.client.logger.log(`Client - Cluster ${this.client.cluster.id}`, msg);

    // start the message broker after the ready event is emitted
    // this ensures the keys being sent are synced
    this.client.managers.broker = new MessageBrokerManager(this.client);

    const info = await this.client.util.getInfo();

    const array = [
      `Watching ${info.guilds} Guilds!`,
      `Watching ${info.members} Users!`,
    ];

    let index = 0;

    setInterval(() => {
      if (index === array.length) index = 0;
      const status = array[index];

      this.client.user.setPresence({
        activities: [
          {
            // eslint-disable-next-line no-irregular-whitespace
            name: `with Slash Commands | Release ${this.client.version} • ${status}`,
          },
        ],
        status: "idle",
      });
      index++;
    }, 60000);

    await Promise.all([
      this.client.managers.webhook.sendWebhook(
        this.client.config.webhook.ready,
        {
          embeds: [
            this.client.managers.embed
              .custom()
              .setDescription(
                loadMessage
                  .map(
                    (e) =>
                      `[Process ${process.pid}] [Cluster ${this.client.cluster.id}] [Client] » ${e}`,
                  )
                  .join("\n"),
              )
              .setColor(this.client.config.colors.default),
          ],
        },
      ),
    ]);
  }
};
