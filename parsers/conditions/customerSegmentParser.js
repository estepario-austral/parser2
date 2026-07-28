const {
  headers: { CUSTOMER_COMPLIES_HEADER },
  keys: { USER_SEGMENT_VALUE },
  variables: { CUSTOMER_TYPE, FLAG },
} = require("../../constants");
const { getEqualToRule } = require("../helpers/rulesParser");

const existsRule = (conditions) =>
  conditions.find(
    ({ header }) => header.ACCCODE === CUSTOMER_COMPLIES_HEADER
  ) != null;

const isValidCustomerSegmentRule = (conditions) =>
  conditions
    .find(({ header }) => header.ACCCODE === CUSTOMER_COMPLIES_HEADER)
    .details.every((detail) => hasValidCustomerRule(detail));

const isCompanySalesRule = (conditions) =>
  conditions
    .find(({ header }) => header.ACCCODE === CUSTOMER_COMPLIES_HEADER)
    .details.every((detail) => hasCustomerTypeRule(detail));

const getConditionRules = (conditions) =>
  Promise.resolve(
    conditions.reduce(
      (result, { header, details }) =>
        header.ACCCODE === CUSTOMER_COMPLIES_HEADER
          ? [...result, ...details.map((detail) => getCustomerRule(detail))]
          : [...result],
      []
    )
  );

const hasValidCustomerRule = (detail) =>
  detail.CONDVARIAB.includes(FLAG) || detail.CONDVARIAB === CUSTOMER_TYPE;

const hasCustomerTypeRule = (detail) => detail.CONDVARIAB === CUSTOMER_TYPE;

const getCustomerRule = (detail) => {
  if (detail.CONDVARIAB.includes(FLAG)) {
    return getEqualToRule(USER_SEGMENT_VALUE, detail.CONDVARIAB);
  } else if (detail.CONDVARIAB === CUSTOMER_TYPE) {
    return getEqualToRule(USER_SEGMENT_VALUE, detail.CONDVALOR);
  } else {
    return {};
  }
};

module.exports = {
  getConditionRules,
  existsRule,
  isValidCustomerSegmentRule,
  isCompanySalesRule,
};
