const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class ReactionRoleModel extends Model {
  constructor(client, manager) {
    super('reactionrole', {
      id: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      guildid: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      msgid: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      roles: {
        type: DataTypes.ARRAY(DataTypes.JSONB),
        allowNull: false,
        defaultValue: []
      }
    }, client, manager);
  }

  create(id) {
    return this.model.create({
      id,
      guildid: id.split('_')[0],
      msgid: id.split("_")[2]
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
  async fetch(id) {
    const config = await this.get(id);

    if (!config) {
      return this.create(id)
    }

    return config;
  }
}