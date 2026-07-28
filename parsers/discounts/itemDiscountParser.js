const { verifyBenefitConditionsForBXGY } = require("./BXGYDiscountParser");
const { getEqualToRule } = require("../helpers/rulesParser");
const {
  existsAnySkuInConditions,
  calculateQuantityDifference,
} = require("../helpers/promotionTreeOperators");
const {
  headers: { CONDITION_DISCOUNT_HEADER, COUPON_HEADER, DISCOUNT_LIST },
  offers: { ITEM_DISCOUNT_OFFER_VALUE },
  keys: { OFFER_TYPE_KEY },
  variables: { FIXED_PRICE, PERCENTAGE_OFF },
  panguiPromoType: { PROPACK_VIRTUAL },
} = require("../../constants");

const isThisDiscount = ({ header, details }, conditions, panguiPromoType) =>
  panguiPromoType === PROPACK_VIRTUAL ||
  (header.ACCCODE === CONDITION_DISCOUNT_HEADER &&
    existsAnySkuInConditions(conditions) &&
    details.find(
      ({ CONDVARIAB }) =>
        CONDVARIAB === FIXED_PRICE || CONDVARIAB === PERCENTAGE_OFF
    ) != null) ||
  (![COUPON_HEADER, DISCOUNT_LIST].includes(header.ACCCODE) &&
    !verifyBenefitConditionsForBXGY(details, conditions, header) &&
    calculateQuantityDifference(details, conditions) === 0);

const getOfferType = () =>
  getEqualToRule(OFFER_TYPE_KEY, ITEM_DISCOUNT_OFFER_VALUE);

module.exports = {
  getOfferType,
  isThisDiscount,
};
