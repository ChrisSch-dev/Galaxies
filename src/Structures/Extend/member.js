const getAFK = async function () {
    return await this.client.managers.database.getAFK(this.id, this.guild.id)
}

const createAFK = async function (time, reason) {
    return await this.client.managers.database.createAFK(this.id, this.guild.id, time, reason);
}

const updateAFK = async function (newData) {
    return await this.client.managers.database.updateAFK(this.id, this.guild.id, newData)
};

const deleteAFK = async function () {
    await this.client.managers.database.deleteAfks(this.guild.id, this.id, 'users')
}

// THE ABOVE IS TO BE DELETED IN A LATER TIME PERIOD

const getCase = async function () {
    return await this.client.managers.database.models.infractions.model.findAll({ where: { guildid: this.guild.id, userid: this.id }})
}

const delUserCase = async function (caseid) {
    if (caseid) {
        return await this.client.managers.database.models.infractions.model.destroy({
            where: {
                caseid: caseid,
                guildid: this.guild.id,
                userid: this.id
            },
            force: true
        })
    } else {
        return await this.client.managers.database.models.infractions.model.destroy({
            where: {
                guildid: this.guild.id,
                userid: this.id,
            },
            force: true
        })    
    }
}

const createCase = async function (caseid, executerId, reason, infractionActive = false, infractionType, date, time) {
    return await this.client.managers.database.models.infractions.create(caseid, this.guild.id, this.id, executerId, reason, infractionActive, infractionType, { date, time })
}

const createEcoProfile = async function() {
    return await this.client.managers.database.models.economyprofile.create(`${this.guild.id}_${this.id}`)
}

const fetchEcoProfile = async function() {
    return await this.client.managers.database.models.economyprofile.get(`${this.guild.id}_${this.id}`)
}

const updateEcoProfile = async function(data) {
    return await this.client.managers.database.models.economyprofile.update(`${this.guild.id}_${this.id}`, data)
}

const deleteEcoProfile = async function() {
    return await this.client.managers.database.models.economyprofile.delete(`${this.guild.id}_${this.id}`)
}

module.exports = {
    getAFK,
    getCase,
    createAFK,
    delUserCase,
    updateAFK,
    createCase,
    deleteAFK,
    createEcoProfile,
    fetchEcoProfile,
    updateEcoProfile,
    deleteEcoProfile
}