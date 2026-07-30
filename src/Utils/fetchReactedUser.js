const { Collection } = require('discord.js');

/**
 * 
 * @param {import('discord.js').MessageReaction} reaction Reaction
 * @param {string} after string
 * @returns {import('discord.js').User[]}
 */
async function fetchReactedUsers(reaction, after) {
    const opts = { limit: 100, after };
    const reactions = await reaction.users.fetch(opts).catch(() => {
        //.
    }) || new Collection();
    if (!reactions.size) return [];

    const last = reactions.last().id;
    const next = await fetchReactedUsers(reaction, last);
    return [...reactions.values()].concat(next);
}

module.exports = fetchReactedUsers;