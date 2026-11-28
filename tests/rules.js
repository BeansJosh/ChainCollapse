import fs from "node:fs";
import vm from "node:vm";

const context = {
  console,
  window: {},
  performance: { now: () => 0 },
};
context.window = context;
context.globalThis = context;
vm.createContext(context);

for (const file of ["js/palette.js", "js/rules.js", "js/career.js", "js/sim.js"]) {
  vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
}

const failed = context.Chain.selfTest();
if (failed.length) {
  console.error(failed.join("\n"));
  process.exit(1);
}
console.log("rules ok");
