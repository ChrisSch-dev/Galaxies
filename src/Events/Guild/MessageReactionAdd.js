const Event = require('../../Structures/Event');

module.exports = class extends Event {
  constructor(...args) {
    super(...args, {
      name: 'messageReactionAdd',
      trigger: 'on',
      disabled: false,
      type: 'client'
    })
  }

  /**
   *
   * @param {import('discord.js').MessageReaction} reaction Reaction
   * @param {import('discord.js').User} user User
   */
  async callback(reaction, user) {
    if (this.client.ws.status !== 0) return;
    let isAnyError = false;

    const {message} = reaction;

    if (message.partial) {
      await message.fetch().catch(error => {
        isAnyError = error;
      })
    }

    if (isAnyError) return console.log(isAnyError);

    const {guild, channel} = message;

    let member = message.guild.members.cache.get(user.id);
    if (!member) member = await message.guild.members.fetch(user.id).catch(() => {
      //.
    });


    if (!member || member.user.bot) return;

    if (member.id === this.client.user.id) return;
    if (reaction.partial) {
      await reaction.fetch().catch(err => {
        isAnyError = err;
      })
    }

    if (isAnyError) return console.log(isAnyError);

    const config = await this.client.managers.database.models.guilds.get(guild.id);

    if (!config || config.blacklist.status) return;

    await Promise.all([
      this.client.managers.guild.validateGiveawayReaction(reaction, guild, channel, message, user),
      this.client.managers.guild.handleReactionRole(reaction, guild, channel, message, member, config),
      this.client.managers.guild.handleStarboard(reaction, config)
    ])
  }
}