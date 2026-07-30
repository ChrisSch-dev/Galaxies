const Event = require('../../Structures/Event')

module.exports = class extends Event {
    constructor(...args) {
        super(...args, {
            name: "uncaughtException",
            trigger: 'on',
            type: "process"
        })
    }
    async callback(err) {
        console.log(err)

        await this.client.managers.sentry.errTransaction('uncaughtException', err.message || "Not Available", err.stack)

        await this.client.managers.webhook.sendWebhook(this.client.config.webhook.error, {
            content: `**Uncaught Exception (Cluster ${this.client.cluster.id}):**\n${err.stack || err}`
        })
    }
}