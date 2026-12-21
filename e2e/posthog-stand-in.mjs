// A stand-in for PostHog that the end-to-end run points the site at. It answers the browser library's start-up
// requests, records every event the browser or the server sends, and hands them back at /__events for the tests.
import { createServer } from "node:http";
import { gunzipSync } from "node:zlib";

const port = Number(process.argv[2]);
const events = [];

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
};

/** The browser library sends gzip, a base64 form field or plain JSON; the server sends plain JSON. */
function decode(buffer) {
  if (buffer.length === 0) return [];
  let text =
    buffer[0] === 0x1f ? gunzipSync(buffer).toString() : buffer.toString();
  if (text.startsWith("data=")) {
    text = Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString();
  }
  const json = JSON.parse(text);
  const items = Array.isArray(json) ? json : (json.batch ?? [json]);
  return items.filter((item) => item.event);
}

const START_UP = {
  token: "stand-in",
  supportedCompression: ["gzip"],
  hasFeatureFlags: false,
  autocapture_opt_out: true,
  analytics: { endpoint: "/i/v0/e/" },
  sessionRecording: false,
  heatmaps: false,
  surveys: false,
  defaultIdentifiedOnly: true,
  siteApps: [],
};

createServer((request, response) => {
  const url = new URL(request.url, "http://stand-in");
  if (request.method === "OPTIONS") {
    response.writeHead(204, CORS).end();
    return;
  }
  if (url.pathname === "/__events") {
    response.writeHead(200, { ...CORS, "content-type": "application/json" });
    response.end(JSON.stringify(events));
    return;
  }
  const chunks = [];
  request.on("data", (chunk) => chunks.push(chunk));
  request.on("end", () => {
    let answer = { status: 1 };
    if (url.pathname === "/__reset") events.length = 0;
    else if (/\/config/.test(url.pathname)) answer = START_UP;
    else if (/\/flags/.test(url.pathname)) {
      answer = { featureFlags: {}, flags: {}, quotaLimited: [] };
    } else if (request.method === "POST") {
      try {
        events.push(...decode(Buffer.concat(chunks)));
      } catch {
        // A body the stand-in cannot read is recorded as nothing, and the test that needed it fails.
      }
    }
    response.writeHead(200, { ...CORS, "content-type": "application/json" });
    response.end(JSON.stringify(answer));
  });
}).listen(port, "127.0.0.1");
