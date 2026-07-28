const { Storage } = require("@google-cloud/storage");

module.exports = (fileName, bucketName) => {
  return new Promise((resolve, reject) => {
    const storage = new Storage();
    const bucket = storage.bucket(bucketName);
    const remoteFile = bucket.file(fileName);
    let data = "";
    remoteFile
      .createReadStream()
      .on("data", (chunk) => (data += chunk))
      .on("error", (err) => reject(err))
      .on("end", () => resolve(data));
  });
};
