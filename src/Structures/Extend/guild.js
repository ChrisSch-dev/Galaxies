const fetchConfig = async function () {
    return await this.client.managers.database.models.guilds.get(this.id)
}

const createConfig = async function () {
    return await this.client.managers.database.models.guilds.create(this.id);
}

const deleteConfig = async function () {
    return await this.client.managers.database.models.guilds.delete(this.id)
}

const updateConfig = async function(data) {
    return await this.client.managers.database.models.guilds.update(this.id, data)
}

const deleteAFK = async function () {
    await this.client.managers.database.deleteAfks(this.id, null, 'guilds')
}

const clearGuildCase = async function () {
    return await this.client.managers.database.models.infractions.model.destroy({
        where: {
            guildid: this.id
        },
        force: true
    })
}

module.exports = {
    fetchConfig,
    createConfig,
    deleteConfig,
    updateConfig,
    deleteAFK,
    clearGuildCase
}