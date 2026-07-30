const { DataTypes } = require('sequelize');
const Model = require('../Structures/Model.js');

module.exports = class GlobalConfigurationModel extends Model {
  constructor(client, manager) {
    super('global', {
      instance: {
        type: DataTypes.TEXT,
        allowNull: false,
        primaryKey: true,
      },
      disabledcmds: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: false,
        defaultValue: []
      },
      disabledcategories: {
        type: DataTypes.ARRAY(DataTypes.TEXT),
        allowNull: false,
        defaultValue: []
      },
      bypass: {
        type: DataTypes.ARRAY(DataTypes.JSONB),
        allowNull: false,
        defaultValue: []
      }
    }, client, manager);
  }

  create(id) {
    return this.model.create({
      instance: id
    })
  }
  async get(id) {
    return this.model.findOne({
      where: {
        instance: id
      }
    })
  }
  async update(id, data) {
    return this.model.update(data, {
      where: {
        instance: id
      }
    })
  }
  async delete(id) {
    return this.model.destroy({
      where: {
        instance: id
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