const {
  headers: { CLIENT_COMPLIES_EVENT_HEADER },
  keys: { USER_SEGMENT_VALUE },
  variables: { TYPE_EVENT_CLIENT, FLAG },
} = require("../../constants");
const { getEqualToRule } = require("../helpers/rulesParser");

const existsRule = (conditions) =>
  conditions.find(
    ({ header }) => header.ACCCODE === CLIENT_COMPLIES_EVENT_HEADER
  ) != null;

const isValidCustomerEventTypeRule = (conditions) =>
  conditions
    .find(({ header }) => header.ACCCODE === CLIENT_COMPLIES_EVENT_HEADER)
    .details.every((detail) => hasValidCustomerEventTypeRule(detail));

const getConditionRules = (conditions) =>
  Promise.resolve(
    conditions.reduce(
      (result, { header, details }) =>
        header.ACCCODE === CLIENT_COMPLIES_EVENT_HEADER
          ? [
              ...result,
              ...details.map((detail) => getCustomerEventTypeRule(detail)),
            ]
          : [...result],
      []
    )
  );

const hasValidCustomerEventTypeRule = (detail) =>
  detail.CONDVARIAB.includes(FLAG) || detail.CONDVARIAB === TYPE_EVENT_CLIENT;

const getCustomerEventTypeRule = (detail) => {
  if (detail.CONDVARIAB.includes(FLAG)) {
    return getEqualToRule(USER_SEGMENT_VALUE, detail.CONDVARIAB);
  } else if (detail.CONDVARIAB === TYPE_EVENT_CLIENT) {
    return getEqualToRule(USER_SEGMENT_VALUE, detail.CONDVALOR);
  } else {
    return {};
  }
};

module.exports = {
  getConditionRules,
  existsRule,
  isValidCustomerEventTypeRule,
};
