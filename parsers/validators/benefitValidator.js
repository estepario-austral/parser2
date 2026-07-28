const {
  exceptionMessages: {
    invalidPromotion: { notSupportedBenefits },
  },
} = require("../../constants/resources.json");

const {
  emptyElement,
  hasValidDetails,
  isValidHeader,
} = require("./elementValidator");

const isValidBenefit = (benefit, isMultiBenefitPromotion = false) =>
  !emptyElement(benefit.header.ACCCODE) &&
  hasValidDetails(benefit.details) &&
  benefit.details.length >= 1 &&
  isValidHeader(benefit.header.ACCCODE) &&
  (benefit.header.REGLOGIC == null || isMultiBenefitPromotion);

function validateSupportedBenefits(benefit) {
  const validationResult = {
    isSupported: true,
  };
  const invalidBenefitName = Object.keys(notSupportedBenefits).find(
    (invalidBenefit) => benefit.header.ACCCODE == invalidBenefit
  );
  if (invalidBenefitName) {
    validationResult.message = notSupportedBenefits[invalidBenefitName];
    validationResult.isSupported = false;
  }
  return validationResult;
}

module.exports = {
  isValidBenefit,
  validateSupportedBenefits,
};
