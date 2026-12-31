import { copyFile, mkdir, rm } from "node:fs/promises";

const output = "dist";
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await copyFile("index.html", output + "/index.html");
console.log("TRACKLIST prêt dans dist/.");
