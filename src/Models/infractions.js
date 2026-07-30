const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class InfractionsModel extends Model {
  constructor(client, manager) {
    super('infractions', {
      caseid: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      userid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      executerid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      infractionactive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      infractiontype: {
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
    }, client, manager);
  }

  create(id, guildid, userid, executerid, reason, infractionactive, infractiontype, durations) {
    return this.model.create({
      caseid: id,
      guildid,
      userid,
      executerid,
      reason,
      infractionactive,
      infractiontype,
      durations
    })
  }
  async get(id) {
    return this.model.findOne({
      where: {
        caseid: id
      }
    })
  }
  async update(id, guildid, data) {
    return this.model.update(data, {
      where: {
        caseid:id,
        guildid
      }
    })
  }
  async delete(id) {
    return this.model.destroy({
      where: {
        caseid:id
      },
      force: true
    })
  }
  async fetch(id, guildid, userid, executerid, reason, infractionactive, infractiontype, durations) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, userid, executerid, reason, infractionactive, infractiontype, durations)
    }

    return config;
  }
}