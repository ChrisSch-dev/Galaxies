const Event = require('../../Structures/Event');

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: "guildDelete",
      trigger: "on",
      disabled: false,
      type: 'client'
    })
  }

  async callback(guild) {
    if (this.client.ws.status !== 0) return;
    if (!guild.available) return;

    await Promise.all([
      guild.deleteAFK(),
      this.client.managers.database.models.giveaway.model.destroy({
        where: {
          guildid: guild.id
        },
        force: true
      }),
      this.client.managers.database.models.reminder.model.destroy({
        where: {
          guildid: guild.id
        },
        destroy: true
      }),
      this.setInfraInactive(guild)
    ]);

    const str = `Guild Name: ${guild.name} | Guild Members: ${guild.memberCount} | Guild ID: ${guild.id} | Owner ID: ${guild.ownerId}`
    this.client.managers.webhook.sendWebhook(this.client.config.webhook.leave, {content: `[Guild Left] ${str}`})
    this.client.logger.log('Guild Left', str)
  }

  async setInfraInactive(guild) {
    const infractions = await this.client.managers.database.models.infractions.model.findAll({
      where: {
        infractionactive: true,
        guildid: guild.id
      }
    })

    for await (const x of infractions) {
      await this.client.managers.database.models.infractions.update(x.caseid, guild.id, {
        infractionactive: false,
      })
    }
  }
}