const {
  resources: {
    exceptionMessages: {
      invalidPromotion: { base },
    },
  },
} = require("../constants");

class InvalidPromotionException extends Error {
  constructor(message, promotionCode, status) {
    super(message);
    this.message = `${base} ${message}`;
    this.promotionCode = promotionCode;
    this.status = status;
  }
}

module.exports = InvalidPromotionException;
