/**
 *
 * @param {String} sshKey
 * @returns {{keyType: string, keyData: string, keySig: string}|boolean}
 */
function sshValidate(sshKey = '') {
  if (!sshKey) return false;

  const [keyType, keyData, keySig] = sshKey.split(" ")

  if (!keyType || !keyType.startsWith('ssh')) return false;
  if (!keyData) return false;
  if (!keySig || keySig.split('@').length !== 2) return false;

  return {
    keyType,
    keyData,
    keySig
  }
}

module.exports = sshValidate;