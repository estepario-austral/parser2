const {
  resources: {
    exceptionMessages: {
      promotionRejected: { base },
    },
  },
} = require("../constants");

class PromotionUpdateFailedException extends Error {
  constructor(message, code, status, errors) {
    super(message);
    this.message = `${base} ${message}`;
    this.promotionCode = code;
    this.errors = errors;
    this.status = status;
  }
}

module.exports = PromotionUpdateFailedException;
