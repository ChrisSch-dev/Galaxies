const { registerFont } = require('canvas');

module.exports = [
    registerFont("src/assets/fonts/Prisma-Sans-BT.ttf", {
        family: 'prisma'
    }),
    registerFont("src/assets/fonts/Roboto-BoldItalic.ttf", {
        family: "Italic",
    }),
    registerFont("src/assets/fonts/Roboto-Medium.ttf", {
        family: "Medium",
    }),
    registerFont("src/assets/fonts/Roboto-Black.ttf", {
        family: "Black",
    }),
    registerFont("src/assets/fonts/clearsans-bold.ttf", {
        family: 'Clear-Sans'
    }),
    registerFont("src/assets/fonts/Roboto-Regular.ttf", {
        family: "Regular"
    })
]