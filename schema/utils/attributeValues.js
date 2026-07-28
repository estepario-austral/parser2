const {
  values: {
    paymentOptions: {
      FALABELLA_WALLET_VALUE,
      FALABELLA_PINPAD_CARD_VALUE,
      CMR_CREDIT_JARVIS_VALUE,
      FALABELLA_DEBIT_JARVIS_VALUE,
      EXTERNAL_CREDIT_JARVIS_VALUE,
      EXTERNAL_DEBIT_JARVIS_VALUE,
      EXTERNAL_SVA_WALLET_JARVIS_VALUE,
    },
  },
  keys: {
    OFFER_TYPE_KEY,
    CATALOG_VARIANT_ID,
    CATALOG_CATEGORY_ID,
    CATALOG_BRAND_ID,
    PAYMENT_OPTION_VALUE,
    PAYMENT_ISSUER_VALUE,
    PAYMENT_BIN_VALUE,
    PROMOTION_ITEM_SPEND,
    PROMOTION_QUANTITY_TO_DISCOUNT,
    PROMOTION_ITEM_QUANTITY_TO_BUY,
    APPLY_DISCOUNT_TO,
    USER_SEGMENT_VALUE,
    LOWEST_PRICE_FIRST,
    COUPON_CODE_KEY,
    PRICE_TYPE,
    DISCOUNT_LIST_ID_KEY,
    CATALOG_PRODUCT_TYPE,
    CATALOG_STYLE_ID,
    CATALOG_SEASON_NAME,
  },
  offers: {
    BXGY_DISCOUNT_OFFER_VALUE,
    ITEM_DISCOUNT_OFFER_VALUE,
    GROUP_DISCOUNT_OFFER_VALUE,
    COUPON_DISCOUNT_OFFER_VALUE,
    DISCOUNT_LIST_OFFER_VALUE,
    MULTI_BENEFIT_DISCOUNT_OFFER_VALUE,
  },
  discounts: {
    DISCOUNT_TYPE,
    DISCOUNT_VALUE,
    PERCENTAGE_OFF_DISCOUNT_VALUE,
    AMOUNT_OF_DISCOUNT_VALUE,
    FIXED_PRICE_DISCOUNT_VALUE,
  },
} = require("../../constants");

const { getUUID } = require("../../utilities/attributesHandler");

const getOfferTypeId = () => {
  const attribute = getUUID(OFFER_TYPE_KEY);
  return attribute;
};

const getDiscountTypeId = () => {
  const attribute = getUUID(DISCOUNT_TYPE);
  return attribute;
};

const getUserSegmentId = () => {
  const attribute = getUUID(USER_SEGMENT_VALUE);
  return attribute;
};

const getDiscountValueId = () => {
  const attribute = getUUID(DISCOUNT_VALUE);
  return attribute;
};

const getDiscountListValueId = () => {
  const attribute = getUUID(DISCOUNT_LIST_ID_KEY);
  return attribute;
};

const getPaymentOptionId = () => {
  const attribute = getUUID(PAYMENT_OPTION_VALUE);
  return attribute;
};

const getPaymentIssuerId = () => {
  const attribute = getUUID(PAYMENT_ISSUER_VALUE);
  return attribute;
};

const getItemSpendId = () => {
  const attribute = getUUID(PROMOTION_ITEM_SPEND);
  return attribute;
};

const getQuantityToDiscountId = () => {
  const attribute = getUUID(PROMOTION_QUANTITY_TO_DISCOUNT);
  return attribute;
};

const getQuantityToBuyId = () => {
  const attribute = getUUID(PROMOTION_ITEM_QUANTITY_TO_BUY);
  return attribute;
};

const getProductHierarchyIdEnum = () => {
  const attribute = [
    getUUID(CATALOG_VARIANT_ID),
    getUUID(CATALOG_CATEGORY_ID),
    getUUID(CATALOG_BRAND_ID),
    getStyleId(),
    getProductTypeId(),
  ];
  return attribute.filter((el) => el != null);
};

const getBinValueId = () => {
  const attribute = getUUID(PAYMENT_BIN_VALUE);
  return attribute;
};

const getVariantOrCategoryIdEnum = () => {
  const attribute = [getUUID(CATALOG_VARIANT_ID), getUUID(CATALOG_CATEGORY_ID)];
  return attribute;
};

const getPaymentOptionValue = () => {
  const value = FALABELLA_WALLET_VALUE;
  return value;
};

const getPaymentPinPadCardOptionValue = () => {
  const value = FALABELLA_PINPAD_CARD_VALUE;
  return value;
};
const getBXGYOfferTypeValue = () => {
  const value = BXGY_DISCOUNT_OFFER_VALUE;
  return value;
};

const getCouponOfferTypeValue = () => {
  const value = COUPON_DISCOUNT_OFFER_VALUE;
  return value;
};

const getGroupOfferTypeValue = () => {
  const value = GROUP_DISCOUNT_OFFER_VALUE;
  return value;
};

const getItemOfferTypeValue = () => {
  const value = ITEM_DISCOUNT_OFFER_VALUE;
  return value;
};

const getMultiBenefitOfferTypeValue = () => {
  const value = MULTI_BENEFIT_DISCOUNT_OFFER_VALUE;
  return value;
};

const getDiscountListOfferTypeValue = () => {
  const value = DISCOUNT_LIST_OFFER_VALUE;
  return value;
};

const getDiscountTypeValuesEnum = () => {
  const values = [
    PERCENTAGE_OFF_DISCOUNT_VALUE,
    AMOUNT_OF_DISCOUNT_VALUE,
    FIXED_PRICE_DISCOUNT_VALUE,
  ];
  return values;
};

const getPaymentIssuerValuesEnum = () => {
  const values = [
    CMR_CREDIT_JARVIS_VALUE,
    FALABELLA_DEBIT_JARVIS_VALUE,
    EXTERNAL_DEBIT_JARVIS_VALUE,
    EXTERNAL_CREDIT_JARVIS_VALUE,
    EXTERNAL_SVA_WALLET_JARVIS_VALUE,
  ];
  return values;
};

const getApplySchemaId = () => {
  const attribute = getUUID(APPLY_DISCOUNT_TO);
  return attribute;
};

const getApplySchemaValue = () => {
  const value = LOWEST_PRICE_FIRST;
  return value;
};

const getInformativeCouponId = () => {
  const attribute = getUUID(COUPON_CODE_KEY);
  return attribute;
};

const getPriceTypeId = () => {
  const attribute = getUUID(PRICE_TYPE);
  return attribute;
};

const getProductTypeId = () => {
  // Attribute might not be found because it is not yet available in the environment
  try {
    const attribute = getUUID(CATALOG_PRODUCT_TYPE);
    return attribute;
  } catch (error) {
    return null;
  }
};

const getStyleId = () => {
  // Attribute might not be found because it is not yet available in the environment
  try {
    const attribute = getUUID(CATALOG_STYLE_ID);
    return attribute;
  } catch (error) {
    return null;
  }
};

const getSeasonTypeId = () => {
  const attribute = getUUID(CATALOG_SEASON_NAME);
  return attribute;
};

module.exports = {
  getOfferTypeId,
  getBXGYOfferTypeValue,
  getItemOfferTypeValue,
  getGroupOfferTypeValue,
  getCouponOfferTypeValue,
  getItemSpendId,
  getQuantityToDiscountId,
  getQuantityToBuyId,
  getDiscountTypeId,
  getPaymentOptionId,
  getDiscountValueId,
  getDiscountTypeValuesEnum,
  getProductHierarchyIdEnum,
  getPaymentOptionValue,
  getPaymentPinPadCardOptionValue,
  getPaymentIssuerId,
  getPaymentIssuerValuesEnum,
  getApplySchemaId,
  getUserSegmentId,
  getApplySchemaValue,
  getInformativeCouponId,
  getPriceTypeId,
  getDiscountListOfferTypeValue,
  getDiscountListValueId,
  getVariantOrCategoryIdEnum,
  getProductTypeId,
  getStyleId,
  getSeasonTypeId,
  getBinValueId,
  getMultiBenefitOfferTypeValue,
};
