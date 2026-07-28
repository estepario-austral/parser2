const {
  emptyElement,
  hasValidDetails,
  isValidHeader,
  invalidVariable,
} = require("./elementValidator");

const regLogicValues = [undefined, "Y", "O"];

const isValidCondition = (conditions) =>
  conditions.find(
    (condition) =>
      emptyElement(condition.header.ACCCODE) ||
      !hasValidDetails(condition.details) ||
      condition.details.length < 1 ||
      !isValidHeader(condition.header.ACCCODE)
  ) == null;

//  condition.header.REGLOGIC != null // REGLOGIC operators are not currently supported

const isValidConditionOperator = (conditions) =>
  conditions.find(
    (condition) => !regLogicValues.includes(condition.header.REGLOGIC)
  ) == null;
const getInValidConditionAttributes = (conditions) => {
  const invalidHeaders = conditions
    .filter((condition) => !isValidHeader(condition.header.ACCCODE))
    .map((condition) => condition.header.ACCCODE);

  let invalidKeys = [];
  conditions.forEach((condition) => {
    condition.details.forEach((detail) => {
      if (invalidVariable(detail.CONDVARIAB)) {
        invalidKeys.push(`'${detail.CONDVARIAB}'`);
      }
    });
  });

  if (invalidHeaders.length <= 0 && invalidKeys.length <= 0) return null;
  let invalidData = "";
  if (invalidHeaders.length > 0) {
    invalidData = " Invalid headers = " + invalidHeaders.join(",") + "\n";
  }
  if (invalidKeys.length > 0) {
    invalidData += " Invalid attributes = " + invalidKeys.join(",");
  }
  return invalidData;
};

module.exports = {
  isValidCondition,
  isValidConditionOperator,
  getInValidConditionAttributes,
};
