const {
  variables: {
    FIXED_PRICE,
    PERCENTAGE_OFF,
    GROUP,
    SUBTOTAL,
    GROUP_DISCOUNT,
    SIMPLE_DISCOUNT,
  },
  discounts: {
    FIXED_PRICE_DISCOUNT_VALUE,
    DISCOUNT_TYPE,
    DISCOUNT_VALUE,
    PERCENTAGE_OFF_DISCOUNT_VALUE,
    AMOUNT_OF_DISCOUNT_VALUE,
  },
  headers: { CHEAPER_ITEM_HEADER, GIFT_CONDITIONS_HEADER },
} = require("../../constants");
const { numberToString } = require("../../utilities/stringUtil");
const { getEqualToRule, getEqualsSignRule } = require("../helpers/rulesParser");
const { isCombinationPromotion } = require("../discounts/groupDiscountParser");

const getRulesByDiscountType = ({ details }, variable, discountType) => {
  const detailElements = details.filter(
    (element) => element.CONDVARIAB === variable
  );
  return detailElements.length === 1
    ? [
        getEqualToRule(DISCOUNT_TYPE, discountType),
        getEqualsSignRule(
          DISCOUNT_VALUE,
          numberToString(detailElements[0].CONDVALOR)
        ),
      ]
    : [];
};

const { isBXGYDiscount } = require("../discounts/BXGYDiscountParser");

const getActionRules = (benefits, conditions) => {
  // Si es BXGY y el descuento es 100% (porcentaje), mapear como precio fijo 0
  const porcentajeOffDetail = benefits.details.find(
    (d) => d.CONDVARIAB === PERCENTAGE_OFF
  );
  if (
    isBXGYDiscount(benefits, conditions) &&
    porcentajeOffDetail &&
    Number(porcentajeOffDetail.CONDVALOR) === 100
  ) {
    return Promise.resolve([
      getEqualToRule(DISCOUNT_TYPE, FIXED_PRICE_DISCOUNT_VALUE),
      getEqualsSignRule(DISCOUNT_VALUE, "0"),
    ]);
  }
  if (isCombinationPromotion(benefits.header, benefits.details, conditions)) {
    return Promise.resolve([
      getEqualToRule(DISCOUNT_TYPE, FIXED_PRICE_DISCOUNT_VALUE),
      getEqualsSignRule(DISCOUNT_VALUE, benefits.details[0].CONDVALOR),
    ]);
  } else if (
    benefits.header.ACCCODE === CHEAPER_ITEM_HEADER ||
    benefits.header.ACCCODE === GIFT_CONDITIONS_HEADER
  ) {
    return Promise.resolve([
      getEqualToRule(DISCOUNT_TYPE, FIXED_PRICE_DISCOUNT_VALUE),
      getEqualsSignRule(DISCOUNT_VALUE, numberToString(0)),
    ]);
  } else {
    return Promise.resolve([
      ...getRulesByDiscountType(
        benefits,
        FIXED_PRICE,
        FIXED_PRICE_DISCOUNT_VALUE
      ),
      ...getRulesByDiscountType(
        benefits,
        PERCENTAGE_OFF,
        PERCENTAGE_OFF_DISCOUNT_VALUE
      ),
      ...getRulesByDiscountType(benefits, GROUP, AMOUNT_OF_DISCOUNT_VALUE),
      ...getRulesByDiscountType(
        benefits,
        GROUP_DISCOUNT,
        AMOUNT_OF_DISCOUNT_VALUE
      ),
      ...getRulesByDiscountType(
        benefits,
        SIMPLE_DISCOUNT,
        AMOUNT_OF_DISCOUNT_VALUE
      ),
      ...getRulesByDiscountType(benefits, SUBTOTAL, FIXED_PRICE_DISCOUNT_VALUE),
    ]);
  }
};

module.exports = {
  getActionRules,
};
