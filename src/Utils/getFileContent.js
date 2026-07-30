const fs = require('node:fs/promises');

/**
 *
 * @param {String} filePath
 * @param {String} eMethod
 */
async function read(filePath = '', eMethod = 'utf8') {
  if (typeof filePath !== 'string' || !filePath.length) throw new Error('Missing parameter filePath');

  let result;
  let status;

  try {
    result = await fs.readFile(filePath, {encoding: eMethod});
    status = true;
  } catch (err) {
    console.error(err);

    result = err;
    status = false;
  }

  return {
    status,
    result
  }
}

module.exports = read;