const {
  itemDiscountParser: {
    isThisDiscount: isItemDiscount,
    getOfferType: getItemOfferType,
  },
  BXGYDiscountParser: {
    isThisDiscount: isBXGYDiscount,
    getOfferType: getBXGYOfferType,
  },
  groupDiscountParser: {
    isThisDiscount: isGroupDiscount,
    getOfferType: getGroupOfferType,
  },
  couponDiscountParser: {
    isThisDiscount: isCouponDiscount,
    getOfferType: getCouponOfferType,
  },
  discountListParser: {
    isThisDiscount: isDiscountList,
    getOfferType: getDiscountListOfferType,
  },
} = require("../discounts");

const getActionRules = (benefits, conditions, panguiPromoType) => {
  return Promise.resolve(
    isBXGYDiscount(benefits, conditions)
      ? getBXGYOfferType()
      : isGroupDiscount(benefits, conditions)
      ? getGroupOfferType()
      : isItemDiscount(benefits, conditions, panguiPromoType)
      ? getItemOfferType()
      : isCouponDiscount(benefits)
      ? getCouponOfferType(benefits)
      : isDiscountList(benefits)
      ? getDiscountListOfferType()
      : {}
  );
};

module.exports = { getActionRules };
