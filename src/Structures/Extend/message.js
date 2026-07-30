const args = function () {
    return this.content.substring(1).split(' ');
}

module.exports = {
    args
}