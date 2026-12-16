import { build } from "esbuild";
import fs from "node:fs";
const js = (
  await build({
    entryPoints: ["app.js"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
fs.writeFileSync(
  "CircuitBench.html",
  fs.readFileSync("ui.html", "utf8") +
    "<script>" +
    js.replaceAll("</script", "<\\/script") +
    "</script>",
);
