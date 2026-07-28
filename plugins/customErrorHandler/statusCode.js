const getStatusCode = (status) =>
  require("http-status-codes")[status] || status;

module.exports = { getStatusCode };
