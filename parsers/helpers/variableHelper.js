const {
  variables: {
    LINEA,
    SUB_LINEA,
    CLASE,
    SUB_CLASE,
    SKU,
    BRAND,
    PRODUCT_TYPE,
    STYLE_ID,
    SET,
    SEASON,
    GROUP,
    UNITARY_PRICE,
  },
} = require("../../constants");

const isCategoryVariable = (variable) =>
  [LINEA, SUB_LINEA, CLASE, SUB_CLASE, SET, GROUP].includes(variable);

const isSKUVariable = (variable) => variable === SKU;

const isBrandVariable = (variable) => variable === BRAND;

const isHierarchyVariable = (variable) =>
  isCategoryVariable(variable) ||
  isSKUVariable(variable) ||
  isBrandVariable(variable) ||
  isStyleIdVariable(variable);

const isProductTypeVariable = (variable) => variable === PRODUCT_TYPE;

const isUnitaryPriceRule = (variable) => variable === UNITARY_PRICE;

const isStyleIdVariable = (variable) => variable === STYLE_ID;

const isSeasonVariable = (variable) => variable === SEASON;

module.exports = {
  isCategoryVariable,
  isSKUVariable,
  isBrandVariable,
  isHierarchyVariable,
  isProductTypeVariable,
  isStyleIdVariable,
  isSeasonVariable,
  isUnitaryPriceRule,
};
