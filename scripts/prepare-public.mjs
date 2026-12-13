import { cpSync, lstatSync, mkdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";

const projectDirectory = realpathSync(new URL("../", import.meta.url));
const outputDirectory = join(projectDirectory, "public");
const siteEntries = ["index.html", "about.html", "properties.html", "contact.html", "blogs.html", "favicon.ico", "assets", "stays", "blogs"];

const existingOutput = lstatSync(outputDirectory, { throwIfNoEntry: false });
if (existingOutput && !existingOutput.isDirectory()) {
  throw new Error("The generated public/ path must be a directory.");
}

rmSync(outputDirectory, { force: true, recursive: true });
mkdirSync(outputDirectory);

for (const entry of siteEntries) {
  cpSync(join(projectDirectory, entry), join(outputDirectory, entry), { recursive: true });
}

console.log("Static site ready in public/");
