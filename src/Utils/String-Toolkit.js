/**
 * Credits to https://npmjs.com/package/string-toolkit
 */

module.exports = class StringToolkit {
    constructor() {
        this.toProperCase = this.#toProperCase;
        this.toChunks = this.#toChunks;
        this.toAbbreviation = this.#toAbbreviation;
        this.parseOptions = this.#parseOptions;
    }

  /**
   *
   * @param {String} string
   * @param {Boolean} lowerCaseBoolean
   * @returns {string}
   */
    #toProperCase(string, lowerCaseBoolean) {
        if (typeof string !== 'string') throw new TypeError('First parameter must be a type of string');

        return (lowerCaseBoolean !== true ? string : string.toLowerCase()).replace(/(\b\w)/gi, w => w.toUpperCase());
    }

  /**
   *
   * @param {String} string
   * @param {Number} ChunkBy
   * @returns {string[]}
   */
    #toChunks(string, ChunkBy) {
        if (typeof string !== 'string') throw new TypeError('First parameter must be a type of string');

        if (!Number.isInteger(ChunkBy)) throw new TypeError('Second parameter must be a type of number');

        return Array.from({
            length: Math.ceil(string.length / ChunkBy)
        }, (_, i) => string.slice(i * ChunkBy, i * ChunkBy + ChunkBy));
    }

  /**
   *
   * @param {String} string
   * @returns {string}
   */
    #toAbbreviation(string) {
        if (typeof string !== 'string') throw new TypeError('First parameter must be a type of string');
        return string.trim().split(' ').map(element => element[0]).join('');
    }

  /**
   *
   * @param {Array} args
   * @returns {{options: {}, flags: *[], contentNoOptions: *, contentNoFlags: *}}
   */
    #parseOptions(args) {
        if (!Array.isArray(args) || !args.every(argument => typeof argument === 'string')) throw new TypeError('First parameter must be an array and every element must be a type of string');

        let matches = args.filter(a => a.startsWith('--')),
            joined = args.join(' '),
            output = {
                options: {},
                flags: [],
                contentNoOptions: joined,
                contentNoFlags: joined
            };
        if (!matches.length) return output;
        for (let match of matches) {
            let m = args.slice(args.indexOf(match) + 1),
                s = [];
            for (let index of m) {
                if (index.startsWith('--')) break;
                s.push(index);
            }
            if (s.length)
                output.options[match.slice(2)] = s.join(' ');
            else
                output.flags.push(match.slice(2));
        }
        let x = joined.indexOf(matches[0]);
        output.contentNoOptions = x <= 0 ? '' : joined.slice(0, x - 1);
        output.contentNoFlags = x === -1 ? '' : args.filter(arg => !arg.startsWith('--')).join(' ');
        return output;
    }
}