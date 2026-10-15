const { aggregate } = require("./evidence.cjs");
if (!process.argv[2]) throw Error("EXPLICIT_REPORT_DIRECTORY_REQUIRED");
console.log(
  JSON.stringify(aggregate(process.argv[2], process.argv[3]), null, 2),
);
