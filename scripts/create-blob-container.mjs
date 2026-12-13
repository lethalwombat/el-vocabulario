// Creates the blob container in Azurite. Runs inside the app image, on stdin.
import { createHmac } from "node:crypto";

const account = process.env.LITESTREAM_AZURE_ACCOUNT_NAME;
const key = Buffer.from(process.env.LITESTREAM_AZURE_ACCOUNT_KEY, "base64");
const container = process.env.LITESTREAM_AZURE_CONTAINER;
const headers = {
  "x-ms-date": new Date().toUTCString(),
  "x-ms-version": "2021-08-06",
};

// Azure "Shared Key" signature; the 11 blank lines are unused standard headers.
const toSign = [
  "PUT",
  ...Array(11).fill(""),
  `x-ms-date:${headers["x-ms-date"]}`,
  `x-ms-version:${headers["x-ms-version"]}`,
  `/${account}/${account}/${container}`,
  "restype:container",
].join("\n");
const signature = createHmac("sha256", key).update(toSign).digest("base64");

const url = `${process.env.LITESTREAM_AZURE_ENDPOINT}/${container}?restype=container`;
for (let attempt = 1; ; attempt++) {
  try {
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        ...headers,
        authorization: `SharedKey ${account}:${signature}`,
      },
    });
    if (res.status !== 201 && res.status !== 409) {
      console.error(
        `Create container failed: ${res.status} ${await res.text()}`,
      );
      process.exit(1);
    }
    break;
  } catch (error) {
    if (attempt === 20) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}
