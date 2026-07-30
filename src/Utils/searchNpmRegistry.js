const fetch = require("node-fetch");
const registryURL = "https://registry.npmjs.org/";

class SearchNpmRegistry {
  constructor(options = {}) {
    this.options = Object.assign({
      text: "",
      size: 20,
      from: 0,
      quality: 1.0,
      popularity: 1.0,
      maintenance: 1.0
    }, options);
  }

  /**
   *
   * @param {String} option
   * @param {String|Number} value
   * @returns {SearchNpmRegistry}
   */
  set(option, value) {
    this.options[option] = value;
    return this;
  }

  /**
   *
   * @param {String} text
   * @returns {SearchNpmRegistry}
   */
  text(text) {
    return this.set("text", text);
  }

  /**
   *
   * @param {Number} size
   * @returns {SearchNpmRegistry}
   */
  size(size) {
    return this.set("size", size);
  }

  /**
   *
   * @param {Number} from
   * @returns {SearchNpmRegistry}
   */
  from(from) {
    return this.set("from", from);
  }

  /**
   *
   * @param {Number} quality
   * @returns {SearchNpmRegistry}
   */
  quality(quality) {
    return this.set("quality", quality);
  }

  /**
   *
   * @param {Number} popularity
   * @returns {SearchNpmRegistry}
   */
  popularity(popularity) {
    return this.set("popularity", popularity);
  }

  /**
   *
   * @param {Number} maintenance
   * @returns {SearchNpmRegistry}
   */
  maintenance(maintenance) {
    return this.set("maintenance", maintenance);
  }

  async search() {
    const url = registryURL + "-/v1/search?"
      + "text=" + this.options.text
      + "&size=" + this.options.size
      + "&from=" + this.options.from
      + "&quality=" + this.options.quality
      + "&popularity=" + this.options.popularity
      + "&maintenance=" + this.options.maintenance;

    return await fetch(url)
      .then((response) => response.json())
      .then((data) => data.objects.map((object) => object.package));
  }
}

module.exports = function exportedSearchNpmRegistry(options) {
  return new SearchNpmRegistry(options);
};