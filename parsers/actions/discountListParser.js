const {
  discountListParser: { isThisDiscount: isDiscountListPromotion },
} = require("../discounts");
const {
  keys: { DISCOUNT_LIST_ID_KEY },
} = require("../../constants");
const { getEqualToRule } = require("../helpers/rulesParser");
const getActionRules = (benefits) => {
  if (isDiscountListPromotion(benefits)) {
    return Promise.resolve([
      getEqualToRule(
        DISCOUNT_LIST_ID_KEY,
        `DISCOUNT_LIST@${benefits.header.PRMCODE}`
      ),
    ]);
  }
  return [];
};
module.exports = {
  getActionRules,
};
