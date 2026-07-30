const Command = require('../../../Structures/Command')

module.exports = class extends Command {
  constructor(...args) {
    super(...args, {
      name: "bypass",
      description: "Manages user bypass authorities",
      category: "Owner",
      devOnly: true,
      requiredDevTags: ['bypass_auth'],
      type: "text",
      usage: ["bypass <grant/revoke/has> <@user> <bypass_auth> <location>"]
    });
  }

  async runLegacy({args, message, t}) {
    const action = args[0];
    if (!action || !["grant", "revoke", "has"].includes(action)) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    });

    const user = message.mentions.members.first()?.user ?? this.client.users.cache.get(args[1]) ?? (await this.client.users.fetch(args[1]).catch(() => {
    }));

    if (!args[1] || !user) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t,),],
    });

    const bypassType = args[2];
    if (!bypassType || !["permission_bypass", "command_bypass", "category_bypass", '*'].includes(bypassType.toLowerCase())) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t,),],
    });

    const location = args[3];
    if (!location) return message.reply({
      embeds: [this.client.managers.embed.error.missingArgs(this.usage, this.commandPrefix, t)]
    });

    const GlobalData = await this.client.managers.database.models.global.fetch("global");
    if (!GlobalData) return;

    if (action === 'grant') {
      if (location !== '*' && !(await this.client.util.getGuild(location))) return message.reply({
        embeds: [this.client.managers.embed.error.cmdError("This is not a valid location.", t)]
      })

      const FindProfile = GlobalData.bypass.find(u => u.userId === user.id);
      if (FindProfile) {
        const LocationProfile = FindProfile.bypasses.find(p => p.where === location);

        if (LocationProfile) {
          if (LocationProfile.bypassTypes.includes(bypassType)) return message.reply({
            embeds: [this.client.managers.embed.error.cmdError("This user already has this kind of bypass in the specified location.", t)]
          })

          LocationProfile.bypassTypes.push(bypassType);
        } else {
          FindProfile.bypasses.push({
            where: location, bypassTypes: [bypassType]
          })
        }
      } else {
        GlobalData.bypass.push({
          userId: user.id, bypasses: [{
            where: location, bypassTypes: [bypassType]
          }]
        })
      }

      await this.client.managers.database.models.global.update("global", {
        bypass: GlobalData.bypass
      })

      message.reply({content: `Successfully granted **${user.tag}** *${this.client.util.titleCase(bypassType)}* to **${location}**`})
    } else if (action === 'revoke') {
      const FindProfile = GlobalData.bypass.find(u => u.userId === user.id);
      if (!FindProfile) return message.reply({
        embeds: [this.client.managers.embed.error.cmdError("This user does not have a Bypass Profile.", t)]
      })

      const Find = FindProfile.bypasses.find(p => (p.where === location && p.bypassTypes.includes(bypassType)))

      if (Find) {
        Find.bypassTypes.splice(Find.bypassTypes.findIndex(bt => bt === bypassType), 1);

        if (Find.bypassTypes.length <= 0) FindProfile.bypasses.splice(FindProfile.bypasses.findIndex(p => p.where === location), 1);
      } else return message.reply({
        embeds: [this.client.managers.embed.error.cmdError("Did not find a Bypass with the specified user, specified location and specified Bypass Type.", t)]
      })


      await this.client.managers.database.models.global.update("global", {
        bypass: GlobalData.bypass
      })

      message.reply({content: `Successfully revoked **${user.tag}** *${this.client.util.titleCase(bypassType)}* from **${location}**`})
    } else if (action === 'has') {
      const FindProfile = GlobalData.bypass.find(u => u.userId === user.id);
      if (!FindProfile) return message.reply({
        embeds: [this.client.managers.embed.error.cmdError("This user does not have a Bypass Profile.", t)]
      })

      const Find = FindProfile.bypasses.find(p => (p.where === location && p.bypassTypes.includes(bypassType)))
      let response = `The specified user ${Find ? "has" : "does not have"} the bypass \`${bypassType}\` ${location === '*' ? "globally" : `in Guild \`${location}\``}`


      message.reply({
        content: response
      })
    }

  }
}