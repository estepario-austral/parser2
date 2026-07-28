const { XMLParser, XMLValidator } = require("fast-xml-parser");
const he = require("he");
const FailedToParseException = require("../exceptions/FailedToParseException");
const {
  exceptionMessages: {
    failedToParsePromotion: { invalidXMLFile },
  },
} = require("../constants/resources");
const variables = require("../constants/variables.json");

// Obtén los valores permitidos desde variables.json
const allowedVars = [
  variables.LINEA,
  variables.SUB_LINEA,
  variables.CLASE,
  variables.SUB_CLASE,
  variables.GROUP,
  variables.SET,
];

const parse = (xmlData) => {
  const options = {
    attributeNamePrefix: "",
    attributesGroupName: "attr",
    textNodeName: "#text",
    ignoreAttributes: false,
    ignoreNameSpace: false,
    allowBooleanAttributes: false,
    parseNodeValue: true,
    parseAttributeValue: false,
    trimValues: true,
    cdataTagName: "__cdata",
    cdataPositionChar: "\\c",
    parseTrueNumberOnly: false,
    arrayMode: false,
    attrValueProcessor: (val) => he.decode(val, { isAttributeValue: true }),
    tagValueProcessor: (val) => he.decode(val),
    stopNodes: ["parse-me-as-string"],
  };

  let modifiedXmlData = xmlData;
  if (typeof xmlData === "string") {
    const varsPattern = allowedVars.join("|");
    const regexEq1 = new RegExp(
      `<r\\b[^>]*CONDOPER="="[^>]*CONDVARIAB="(${varsPattern})"[^>]*\\/?>`,
      "g"
    );
    const regexEq2 = new RegExp(
      `<r\\b[^>]*CONDVARIAB="(${varsPattern})"[^>]*CONDOPER="="[^>]*\\/?>`,
      "g"
    );

    modifiedXmlData = modifiedXmlData.replace(regexEq1, (match) =>
      match.replace('CONDOPER="="', 'CONDOPER="in"')
    );
    modifiedXmlData = modifiedXmlData.replace(regexEq2, (match) =>
      match.replace('CONDOPER="="', 'CONDOPER="in"')
    );

    modifiedXmlData = modifiedXmlData.replace(
      /CONDOPER="<>"/g,
      'CONDOPER="notin"'
    );

    const condRegex = new RegExp(
      `<r\\s+([^>]*CONDCORR="(\\d+)"[^>]*CONDOPER="(?:in|notin)"[^>]*CONDVALOR="([^"]+)"[^>]*CONDVARIAB="(${varsPattern})"[^>]*PRMCODE="([^"]+)"[^>]*REGCORR="([^"]+)"[^>]*)\\/?>`,
      "g"
    );
    let condMatch;
    let listcondBlocks = "";
    while ((condMatch = condRegex.exec(modifiedXmlData)) !== null) {
      const condcorr = condMatch[2];
      const pliscodeList = condMatch[3].split(",").map((v) => v.trim());
      const prmcod = condMatch[5];
      const regcorr = condMatch[6];
      pliscodeList.forEach((pliscode) => {
        listcondBlocks += `<r CONDCORR="${condcorr}" PLISCODE="${pliscode}" PRMCODE="${prmcod}" REGCORR="${regcorr}"/>\n`;
      });
    }

    if (listcondBlocks) {
      if (/<PRM_LISTCOND>/.test(modifiedXmlData)) {
        modifiedXmlData = modifiedXmlData.replace(
          /<\/PRM_LISTCOND>/,
          `${listcondBlocks}</PRM_LISTCOND>`
        );
      } else {
        modifiedXmlData = modifiedXmlData.replace(
          /<\/pangui>/,
          `<PRM_LISTCOND>\n${listcondBlocks}</PRM_LISTCOND>\n</pangui>`
        );
      }
    }
  }

  if (XMLValidator.validate(modifiedXmlData) === true) {
    const parser = new XMLParser(options);
    return parser.parse(modifiedXmlData);
  } else {
    throw new FailedToParseException(invalidXMLFile);
  }
};

module.exports = parse;
