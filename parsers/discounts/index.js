const itemDiscountParser = require("./itemDiscountParser");
const BXGYDiscountParser = require("./BXGYDiscountParser");
const groupDiscountParser = require("./groupDiscountParser");
const couponDiscountParser = require("./couponDiscountParser");
const discountListParser = require("./discountListParser");

const isValidOfferType = (benefits, conditions) =>
  itemDiscountParser.isThisDiscount(benefits, conditions) ||
  BXGYDiscountParser.isThisDiscount(benefits, conditions) ||
  groupDiscountParser.isThisDiscount(benefits, conditions) ||
  couponDiscountParser.isThisDiscount(benefits) ||
  discountListParser.isThisDiscount(benefits, conditions);

module.exports = {
  itemDiscountParser,
  BXGYDiscountParser,
  groupDiscountParser,
  couponDiscountParser,
  discountListParser,
  isValidOfferType,
};
