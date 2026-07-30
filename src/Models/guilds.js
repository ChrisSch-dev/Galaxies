const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class GuildsModel extends Model {
  constructor(client, manager) {
    super('guilds', {
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      welcomeleave: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          welcomeLog: null,
          leaveLog: null,
          welcomeMessage: null,
          leaveMessage: null,
          autoRole: [],
          greetImg: false,
          autoDelete: {
            welcome: null,
            leave: null
          }
        }
      },
      muterole: {
        type: DataTypes.STRING,
        allowNull: true
      },
      stickymsg: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {}
      },
      blacklist: {
        type: DataTypes.ARRAY(DataTypes.JSONB),
        allowNull: false,
        defaultValue: [],
      },
      premium: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          status: false,
          entitlementId: null,
          type: null,
          durations: {
            date: null,
            time: null
          }
        }
      },
      giveaway: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          giveaway_log: null,
          giveaway_blacklist: [],
          giveaway_bonus: [],
          giveaway_bypass: [],
          threads: false
        }
      },
      alt: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          alt_log: null,
          alt_role: null,
          alt_age: 0,
          alt_ban_age: 0,
          alt_kick_age: 0,
          alt_ban_message: null,
          alt_kick_message: null,
          alt_bypass: []
        }
      },
      customcmd: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          status: false,
          customs: [],
          custom_blacklist: []
        }
      },
      levels: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          status: false,
          lvlmsg: true,
          rewardMode: "tree",
          channel: null,
          multiplier: 2,
          rewards: {},
          boostRole: [],
          boostChannel: [],
          ignoreRole: [],
          ignoreChannel: []
        }
      },
      disabled: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          commands: [],
          categories: []
        }
      },
      reactionreply: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      starboard: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          status: false,
          amount: 5,
          emoji: "⭐",
          countOp: false,
          channel: null
        }
      }
    }, client, manager);
  }

  create(id) {
    return this.model.create({
      guildid: id
    })
  }
  async get(id) {
    return this.model.findOne({
      where: {
        guildid:id
      }
    })
  }
  async update(id, data) {
    return this.model.update(data, {
      where: {
        guildid:id
      }
    })
  }
  async delete(id) {
    return this.model.destroy({
      where: {
        guildid:id
      },
      force: true
    })
  }
  async fetch(id) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id)
    }

    return config;
  }
}