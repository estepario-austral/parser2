class FailedToParseException extends Error {
  constructor(message) {
    super(message);
    this.message = `${message}`;
  }
}

module.exports = FailedToParseException;
