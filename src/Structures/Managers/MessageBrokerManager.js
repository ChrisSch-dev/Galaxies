require('dotenv').config()
const io = require('socket.io-client');

module.exports = class MessageBrokerManager {
  /**
   * Client
   * @param {import('../Client')} client client
   */
  constructor(client) {
    this.client = client;

    this.socket = io("ws://localhost:3000")

    this.socket.on("connect", async () => {
      this.client.logger.log(`MessageBrokerManager - Cluster ${this.client.cluster.id}`, `Successfully connected to Message Broker Server.`)

      await this.socket.emitWithAck("registerCluster", {
        clusterId: this.client.cluster.id,
        receiveBuffer: ["minute", "day", "hour"],
        password: process.env.BROKER_AUTH_KEY,
        ...this.client.config.loginCredentials.msgbroker[this.client.beta ? "beta" : "production"]
      }).then(res => {
        if (res === 200) {
          this.client.logger.log(`MessageBrokerManager - Cluster ${this.client.cluster.id}`, `Successfully registered in the MessageBroker System.`)
        } else {
          this.client.logger.log(`MessageBrokerManager - Cluster ${this.client.cluster.id}`, 'Failed to register in the MessageBroker System')
        }
      })
    });

    this.socket.on('error', (res) => {
      console.error(res.message)
    });

    this.socket.on('messageFromCron', async (res, callback) => {
      await callback(200)

      if (!this.client.isReady()) return;

      this.client.logger.log(`GMT+8 ${new Date().toLocaleString("en-US", { timeZone: "Australia/Perth" })} MessageBrokerManager - Cluster ${this.client.cluster.id}`, `Received message from Message Broker Server with ID: ${res.tid}, receiving ${Object.keys(res.data).length} type(s) of data.`)

      for (const item of Object.keys(res.data)) {
        for (const record of res.data[item]) {
          switch (item) {
            case "reminder":
              await this.client.managers.guild.handleReminder(record)
              break;
            case "entitlement":
              await this.client.managers.guild.removePremium(record)
              break;
            case "punishment":
              await this.client.managers.guild.endMuteDuration(record)
              break;
            case "giveaway":
              await this.client.managers.guild.endGiveaway(record)
              break;
          }
        }
      }
    })

    this.socket.on('disconnect', (reason) => {
      this.client.logger.log(`MessageBrokerManager - Cluster ${this.client.cluster.id}`, `Disconnected from MessageBroker Server with reason ${reason}`)
    })
  }
}