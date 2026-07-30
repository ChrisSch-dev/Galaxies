const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class LevelProfileModel extends Model {
  constructor(client, manager) {
    super('levelprofile', {
      id: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      userid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      xp: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      }
    }, client, manager);
  }

  create(id, guildid, userid) {
    return this.model.create({
      id,
      guildid,
      userid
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
  async fetch(id, guildid, userid) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id, guildid, userid)
    }

    return config;
  }
}