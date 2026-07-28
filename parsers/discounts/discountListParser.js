const { getEqualToRule } = require("../helpers/rulesParser");
const {
  headers: { DISCOUNT_LIST },
  offers: { DISCOUNT_LIST_OFFER_VALUE },
  keys: { OFFER_TYPE_KEY },
  operators: { EQUALS_SIGN },
  variables: { SIMPLE_DISCOUNT, FIXED_PRICE, PERCENTAGE_OFF, SKU },
} = require("../../constants");
const {
  countProductHierarchiesInConditions,
} = require("../helpers/promotionTreeOperators");

const isThisDiscount = ({ header, details }) =>
  header.ACCCODE === DISCOUNT_LIST && details[0].CONDVALOR;

const getOfferType = () => [
  getEqualToRule(OFFER_TYPE_KEY, DISCOUNT_LIST_OFFER_VALUE),
];

const isValidDiscount = ({ details }) =>
  details[0].CONDOPER === EQUALS_SIGN &&
  details[0].discountListInfo.LISVARCODE === SKU &&
  [SIMPLE_DISCOUNT, FIXED_PRICE, PERCENTAGE_OFF].includes(
    details[0].discountListInfo.LISVARVALOR
  ) &&
  details[0].discountListMappings.length > 0;

const isCombinationDiscountList = (benefit, conditions) =>
  isThisDiscount(benefit) &&
  countProductHierarchiesInConditions(conditions) > 1;

module.exports = {
  getOfferType,
  isThisDiscount,
  isValidDiscount,
  isCombinationDiscountList,
};
