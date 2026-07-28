const {
  operators: {
    IN,
    NOT_IN,
    LESS_THAN_OR_EQUAL_SIGN,
    GREATER_THAN_OR_EQUAL_SIGN,
    EQUALS_SIGN,
    NOT_EQUALS_SIGN,
  },
  variables: {
    FLAG,
    GROUP_DISCOUNT,
    STORE,
    SUBTOTAL,
    CUSTOMER_TYPE,
    CUPON,
    PERCENTAGE_OFF,
    PAYMENT_TYPE,
    PAYMENT_SUBTYPE,
    FIXED_PRICE,
    PRECIO_AFECTO,
    PRODUCT_TYPE,
    STYLE_ID,
    PAYMENT_BIN,
  },
  values: { valueMappings },
} = require("../../constants");
const variables = require("../../constants/variables");

const headers = require("../../constants/headers.json");
const { isHierarchyVariable } = require("../helpers/variableHelper");

const {
  isEnabled,
  ENABLE_PARENTHESES_LOGIC,
} = require("../../utilities/togglesHandler");

const missingElement = (element) => element == null || element === "";

const invalidOperator = (variable, operator) => {
  if (
    [
      FIXED_PRICE,
      GROUP_DISCOUNT,
      PERCENTAGE_OFF,
      FLAG,
      SUBTOTAL,
      CUSTOMER_TYPE,
      CUPON,
      PRECIO_AFECTO,
    ].includes(variable)
  ) {
    return operator !== EQUALS_SIGN;
  } else if (
    isHierarchyVariable(variable) ||
    [STORE, PRODUCT_TYPE, STYLE_ID].includes(variable)
  ) {
    return ![EQUALS_SIGN, NOT_IN, IN, NOT_EQUALS_SIGN].includes(operator);
  } else if (PAYMENT_TYPE === variable) {
    return ![EQUALS_SIGN, IN, NOT_EQUALS_SIGN, NOT_IN].includes(operator);
  } else if (PAYMENT_SUBTYPE === variable) {
    return ![EQUALS_SIGN, IN].includes(operator);
  } else if (PAYMENT_BIN === variable) {
    return ![EQUALS_SIGN, IN].includes(operator);
  }
  return (
    [variables.QUANTITY].includes(variable) &&
    ![
      EQUALS_SIGN,
      GREATER_THAN_OR_EQUAL_SIGN,
      LESS_THAN_OR_EQUAL_SIGN,
    ].includes(operator)
  );
};

const invalidVariable = (element) =>
  !element.includes(variables.FLAG) && !validVariables.includes(element);

const missingConditions = (element, conditions) =>
  (element === IN || element === NOT_IN) && conditions.length === 0;

const invalidValue = (variable, value) =>
  valueMappings[variable] != null && valueMappings[variable][value] == null;

const validVariables = Object.values(variables);

const hasValidLogicalOperators = (details) => {
  if (!isEnabled(ENABLE_PARENTHESES_LOGIC)) {
    return true;
  }

  let operators = [];

  for (const detail of details) {
    // Discard the first operator if provided, as there isn't anything to operate against (no previous element)
    if (operators.length === 0) {
      operators.push(null);
    } else {
      let currentOperator = operators[operators.length - 1];
      // If current parentheses group operator has not been found yet, set it.
      if (currentOperator === null) {
        currentOperator = detail.CONDLOGIC || null;
        operators[operators.length - 1] = currentOperator;
      } else if (detail.CONDLOGIC && currentOperator != detail.CONDLOGIC) {
        return false;
      }
    }
    // When a parenthesis is opened, the following rules will be checked against a new operator
    for (let i = 0; i < Number(detail.CONDPAREINI || 0); i++) {
      operators.push(null);
    }
    // Discard operators for parentheses groups that are closed as they were already checked
    for (let i = 0; i < Number(detail.CONDPAREFIN || 0); i++) {
      operators.pop();
    }
  }

  return true;
};

const hasValidDetails = (details) => {
  return (
    hasValidLogicalOperators(details) &&
    details.find(
      (detail) =>
        missingElement(detail.CONDVALOR) ||
        missingElement(detail.CONDVARIAB) ||
        missingElement(detail.CONDOPER) ||
        invalidOperator(detail.CONDVARIAB, detail.CONDOPER) ||
        invalidVariable(detail.CONDVARIAB) ||
        invalidValue(detail.CONDVARIAB, detail.CONDVALOR) ||
        missingConditions(detail.CONDOPER, detail.conditions)
    ) == null
  );
};

const isValidHeader = (element) => Object.values(headers).includes(element);

module.exports = {
  emptyElement: missingElement,
  hasValidDetails,
  isValidHeader,
  invalidVariable,
};
