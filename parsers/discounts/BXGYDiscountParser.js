const {
  headers: {
    CONDITION_DISCOUNT_HEADER,
    CHEAPER_ITEM_HEADER,
    GIFT_CONDITIONS_HEADER,
    CHEAPER_ITEM_WITH_DESC_HEADER,
    DELIVERY_PRODUCT,
  },
  offers: { BXGY_DISCOUNT_OFFER_VALUE },
  variables: { SKU, QUANTITY },
  keys: { OFFER_TYPE_KEY },
  operators: { IN },
} = require("../../constants");
const {
  existsProductHierarchyInConditions,
  getProductHierarchiesInConditions,
  isProductHierarchyElement,
  existsMultipleItemSubtraction,
} = require("../helpers/promotionTreeOperators");
const { getEqualToRule } = require("../helpers/rulesParser");

const verifyBenefitConditionsForBXGYForEqualsOperator = (
  { CONDVALOR: productHierarchyBenefit },
  conditions
) => {
  const hierarchiesOrSkusInCondition =
    getProductHierarchiesInConditions(conditions);
  if (
    hierarchiesOrSkusInCondition.length !== 0 &&
    existsMultipleItemSubtraction(conditions, productHierarchyBenefit)
  ) {
    return (
      hierarchiesOrSkusInCondition.length > 1 ||
      existsProductHierarchyInConditions(conditions)
    );
  }
  return false;
};

const verifyBenefitConditionsForBXGYForInOperator = (
  productHierarchyInBenefit,
  conditions
) => {
  const hierarchiesInBenefit = productHierarchyInBenefit.conditions.map(
    ({ PLISCODE }) => PLISCODE
  );
  const hierarchiesOrSkusInCondition =
    getProductHierarchiesInConditions(conditions);
  return (
    hierarchiesOrSkusInCondition.length > hierarchiesInBenefit.length ||
    existsProductHierarchyInConditions(conditions)
  );
};

const verifyBenefitConditionsForBXGY = (details, conditions, header = {}) => {
  const productHierarchyOrSkuInBenefit = details.find((detail) =>
    isProductHierarchyElement(detail)
  );
  return productHierarchyOrSkuInBenefit != null
    ? productHierarchyOrSkuInBenefit.CONDOPER === IN
      ? verifyBenefitConditionsForBXGYForInOperator(
          productHierarchyOrSkuInBenefit,
          conditions,
          header
        )
      : verifyBenefitConditionsForBXGYForEqualsOperator(
          productHierarchyOrSkuInBenefit,
          conditions,
          header
        )
    : false;
};

const isValidHeaderForBXGYDiscount = (header) =>
  header.ACCCODE === CONDITION_DISCOUNT_HEADER ||
  header.ACCCODE === GIFT_CONDITIONS_HEADER ||
  header.ACCCODE === CHEAPER_ITEM_HEADER ||
  header.ACCCODE === CHEAPER_ITEM_WITH_DESC_HEADER ||
  header.ACCCODE === DELIVERY_PRODUCT;

const isMxNDiscount = ({ header, details }, conditions) =>
  isValidHeaderForBXGYDiscount(header) &&
  details.find(({ CONDVARIAB }) => CONDVARIAB === QUANTITY) != null &&
  details.find(({ CONDVARIAB }) => CONDVARIAB === SKU) == null &&
  existsProductHierarchyInConditions(conditions);

const isBXGYDiscount = ({ header, details }, conditions) =>
  isValidHeaderForBXGYDiscount(header) &&
  verifyBenefitConditionsForBXGY(details, conditions, header);

const isThisDiscount = (benefits, conditions) =>
  isMxNDiscount(benefits, conditions) || isBXGYDiscount(benefits, conditions);

const getOfferType = () =>
  getEqualToRule(OFFER_TYPE_KEY, BXGY_DISCOUNT_OFFER_VALUE);

module.exports = {
  verifyBenefitConditionsForBXGY,
  isThisDiscount,
  getOfferType,
  isBXGYDiscount,
  isMxNDiscount,
};
