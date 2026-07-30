"use strict";
exports.Type = 0;
//@ts-nocheck

class Type {
  /**
   * @param value The value to generate a deep Type of
   */
  constructor(value) {
    this.value = value;
    this.is = Type.resolve(value);
  }
  /**
   * Resolves the type name that defines the input.
   * @param value The value to get the type name of
   */
  static resolve(value) {
    const type = typeof value;
    switch (type) {
      case "object":
        return value === null ? "null" : value.constructor?.name || "any";
      case "function":
        return `${value.constructor.name}(${value.length}-arity)`;
      case "undefined":
        return "void";
      default:
        return type;
    }
  }
  /**
   * Joins the list of child types.
   * @param values The values to list
   */
  static list(values) {
    return values.has("any") ? "any" : [...values.values()].sort().join(" | ");
  }
}

exports.Type = Type;
