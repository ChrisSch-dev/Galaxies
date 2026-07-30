const { User, Guild, GuildMember, Message } = require('discord.js');

const user = require('./user');
Object.defineProperties(User.prototype, {
    owner: { get: user.owner },
    fetchProfile: { value: user.fetchProfile },
    createProfile: { value: user.createProfile },
    deleteProfile: { value: user.deleteProfile },
    updateProfile: { value: user.updateProfile }
})

const guild = require('./guild');
Object.defineProperties(Guild.prototype, {
    fetchConfig: { value: guild.fetchConfig },
    createConfig: { value: guild.createConfig },
    deleteConfig: { value: guild.deleteConfig },
    clearGuildCase: { value: guild.clearGuildCase },
    updateConfig: { value: guild.updateConfig },
    deleteAFK: { value: guild.deleteAFK }
})

const member = require('./member')
Object.defineProperties(GuildMember.prototype, {
    getAFK: { value: member.getAFK },
    createAFK: { value: member.createAFK },
    updateAFK: { value: member.updateAFK },
    getCase: { value: member.getCase },
    delUserCase: { value: member.delUserCase },
    createCase: { value: member.createCase },
    deleteAFK: { value: member.deleteAFK },
    createEcoProfile: { value: member.createEcoProfile },
    fetchEcoProfile: { value: member.fetchEcoProfile },
    updateEcoProfile: { value: member.updateEcoProfile },
    deleteEcoProfile: { value: member.deleteEcoProfile }
})

const message = require('./message')
Object.defineProperties(Message.prototype, {
    args: { get: message.args }
})