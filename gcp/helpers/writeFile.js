const { Storage } = require("@google-cloud/storage");

module.exports = (stream, bucketName, bucketFileName) => {
  return new Promise((resolve, reject) => {
    const storage = new Storage();
    const bucket = storage.bucket(bucketName);
    const file = bucket.file(bucketFileName);
    stream
      .pipe(file.createWriteStream())
      .on("error", (err) => reject(err))
      .on("finish", () => resolve());
  });
};
