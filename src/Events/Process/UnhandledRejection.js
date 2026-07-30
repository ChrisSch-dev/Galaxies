const Event = require('../../Structures/Event')

module.exports = class extends Event {
    constructor(...args) {
        super(...args, {
            name: "unhandledRejection",
            trigger: 'on',
            type: "process"
        })
    }
    async callback(err) {
        console.log(err)

        await this.client.managers.sentry.errTransaction('unhandledRejection', err.message || "Not Available", err.stack)

        await this.client.managers.webhook.sendWebhook(this.client.config.webhook.error, {
            content: `**Unhandled Rejection: (Cluster ${this.client.cluster.id})**\n${err.stack || err}`
        })
    }
}