const owner = function () {
    return this.client.config.owners.includes(this.id)
}

const fetchProfile = async function() {
    return await this.client.managers.database.models.profiles.get(this.id);
}

const createProfile = async function() {
    return await this.client.managers.database.models.profiles.create(this.id);
}

const updateProfile = async function(data) {
    return await this.client.managers.database.models.profiles.update(this.id, data)
}

const deleteProfile = async function() {
    return await this.client.managers.database.models.profiles.delete(this.id)
}

module.exports = {
    owner,
    fetchProfile,
    createProfile,
    updateProfile,
    deleteProfile
}