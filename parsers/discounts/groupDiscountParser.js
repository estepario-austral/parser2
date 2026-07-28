const { getEqualToRule } = require("../helpers/rulesParser");
const {
  headers: {
    COMBO_CONDITIONS_HEADER,
    TOTAL_DISCOUNT_CONDITION_HEADER,
    APPLY_COMBO_CONDITIONS_HEADER,
    ITEM_DISCOUNT_HEADER,
  },
  variables: { SUBTOTAL, GROUP_DISCOUNT },
  offers: { GROUP_DISCOUNT_OFFER_VALUE },
  keys: { OFFER_TYPE_KEY },
} = require("../../constants");
const {
  countProductHierarchiesInConditions,
} = require("../helpers/promotionTreeOperators");

const isGroupDiscountVariable = (details) => {
  return details.some((detail) => detail["CONDVARIAB"] === GROUP_DISCOUNT);
};

const isCombinationPromotion = (header, details, conditions) =>
  (header.ACCCODE === COMBO_CONDITIONS_HEADER ||
    header.ACCCODE === APPLY_COMBO_CONDITIONS_HEADER) &&
  countProductHierarchiesInConditions(conditions) > 1 &&
  details.some((detail) => detail.CONDVARIAB === SUBTOTAL);

const isThisDiscount = ({ header, details }, conditions) =>
  header.ACCCODE === TOTAL_DISCOUNT_CONDITION_HEADER ||
  ((header.ACCCODE === COMBO_CONDITIONS_HEADER ||
    header.ACCCODE === APPLY_COMBO_CONDITIONS_HEADER) &&
    countProductHierarchiesInConditions(conditions) === 1) ||
  isCombinationPromotion(header, details, conditions) ||
  (header.ACCCODE === ITEM_DISCOUNT_HEADER && isGroupDiscountVariable(details));

const getOfferType = () =>
  getEqualToRule(OFFER_TYPE_KEY, GROUP_DISCOUNT_OFFER_VALUE);

module.exports = { isThisDiscount, getOfferType, isCombinationPromotion };
