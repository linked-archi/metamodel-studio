// SD-8 keeps the standalone CLI usable with the same parser as the no-build page.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const file = path.join(__dirname, "..", "vendor", "n3.min.js");
const code = fs.readFileSync(file, "utf8");
module.exports = vm.runInThisContext(`(function () {\n${code}\nreturn N3;\n})`, { filename: file })();
