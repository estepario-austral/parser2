const {
  DISCOUNT_LIST,
  FIXED_PRICE,
  PERCENTAGE_OFF,
} = require("../constants/variables");
const {
  FIXED_PRICE_DISCOUNT_VALUE,
  AMOUNT_OF_DISCOUNT_VALUE,
  PERCENTAGE_OFF_DISCOUNT_VALUE,
} = require("../constants/discounts");

const getDiscountType = (discountListInfo) =>
  discountListInfo.LISVARVALOR === FIXED_PRICE
    ? FIXED_PRICE_DISCOUNT_VALUE
    : discountListInfo.LISVARVALOR === PERCENTAGE_OFF
    ? PERCENTAGE_OFF_DISCOUNT_VALUE
    : AMOUNT_OF_DISCOUNT_VALUE;

const build = async (benefits) => {
  let discountList = {};
  const discountListBenefit = benefits.details.find(
    (detail) => detail.CONDVARIAB === DISCOUNT_LIST
  );
  if (discountListBenefit) {
    discountList.panguiCode = discountListBenefit.discountListInfo.LISCORR;
    discountList.name = discountListBenefit.discountListInfo.LISCORR;
    discountList.discountType = getDiscountType(
      discountListBenefit.discountListInfo
    );
    discountList.mappings = discountListBenefit.discountListMappings
      .filter(
        (mapping) =>
          mapping.LISCORR === discountListBenefit.discountListInfo.LISCORR
      )
      .map((mapping) => {
        return {
          offeringId: mapping.DLISCODE,
          discountValue: mapping.DLISVALOR,
        };
      });
    return discountList;
  }
  return {};
};

module.exports = {
  build,
};
