const {DataTypes} = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class ReminderModel extends Model {
  constructor(client, manager) {
    super('reminder', {
      id: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      userid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      channelid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      durations: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {
          date: null,
          time: null
        }
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: false
      }
    }, client, manager);
  }

  create(id, guildid, userid, channelid, reason, durations) {
    return this.model.create({
      id,
      guildid,
      userid,
      channelid,
      reason,
      durations
    })
  }

  async get(id) {
    return this.model.findOne({
      where: {
        id
      }
    })
  }

  async update(id, data) {
    return this.model.update(data, {
      where: {
        id
      }
    })
  }

  async delete(id) {
    return this.model.destroy({
      where: {
        id
      },
      force: true
    })
  }

  async fetch(id, guildid, userid, channelid, reason, durations) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, userid, channelid, reason, durations)
    }

    return config;
  }
}