const {
  headers: { COMPLIES_HEADER },
  variables: { STORE },
  operators: { IN, EQUALS_SIGN, ANY_OF, NONE_OF, NOT_EQUALS_SIGN, NOT_IN },
  keys: { STORE_ID },
} = require("../../constants");
const { getRule } = require("../helpers/rulesParser");

const processStoreForInElement = (details) =>
  details.reduce(
    (result, { conditions }) => [
      ...result,
      ...conditions.map(({ PLISCODE }) => PLISCODE),
    ],
    []
  );
const getStoreElement = (details) => {
  const detailsListOperators = details.filter(
    (detail) =>
      detail.CONDVARIAB === STORE &&
      (detail.CONDOPER === IN || detail.CONDOPER === NOT_IN)
  );
  const detailWithSingleOperator = details.find(
    (detail) =>
      detail.CONDVARIAB === STORE &&
      (detail.CONDOPER === EQUALS_SIGN || detail.CONDOPER === NOT_EQUALS_SIGN)
  );

  if (detailsListOperators.length > 0) {
    return processStoreForInElement(detailsListOperators);
  } else if (detailWithSingleOperator) {
    return [detailWithSingleOperator.CONDVALOR];
  }
  return [];
};

const getStores = (conditions) =>
  conditions.reduce(
    (result, { header: { ACCCODE }, details }) =>
      ACCCODE === COMPLIES_HEADER
        ? [...result, ...getStoreElement(details)]
        : [...result],
    []
  );

const getStoreRules = (conditions) => {
  const filteredConditions = conditions.filter(
    ({ header }) => header.ACCCODE === COMPLIES_HEADER
  );
  if (filteredConditions.length > 0) {
    const findValidStoreElement = filteredConditions.find(({ details }) =>
      details.find(
        (detail) =>
          detail.CONDVARIAB === STORE &&
          (detail.CONDOPER === NOT_EQUALS_SIGN || detail.CONDOPER === NOT_IN)
      )
    );
    if (findValidStoreElement) {
      return Promise.resolve(
        getRule(STORE_ID, NONE_OF, { multiValue: getStores(conditions) })
      );
    }
  }
  return Promise.resolve(
    getRule(STORE_ID, ANY_OF, { multiValue: getStores(conditions) })
  );
};

const isValidStoreElement = (conditions) => {
  const filteredConditions = conditions.filter(
    ({ header }) => header.ACCCODE === COMPLIES_HEADER
  );
  if (filteredConditions.length > 0) {
    const findValidStoreElement = filteredConditions.find(({ details }) =>
      details.find(
        (detail) =>
          detail.CONDVARIAB === STORE &&
          (detail.CONDOPER === EQUALS_SIGN ||
            detail.CONDOPER === IN ||
            detail.CONDOPER === NOT_EQUALS_SIGN ||
            detail.CONDOPER === NOT_IN)
      )
    );
    return typeof findValidStoreElement !== "undefined";
  }
  return true;
};

module.exports = {
  getStoreRules,
  isValidStoreElement,
};
