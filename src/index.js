require('module-alias/register')

const Client = require('./Structures/Client')
const client = new Client({
  bootClient: true,
  beta: false
})

client.init();