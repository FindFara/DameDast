// The interface suite exercises the product shell, its workspaces and the offline PWA.
process.env.DAMEDAST_UI_URL ||= process.env.DAMEDAST_TEST_URL || "http://127.0.0.1:5000";
if (process.env.CHROMIUM_PATH) process.env.DAMEDAST_CHROMIUM ||= process.env.CHROMIUM_PATH;
await import("./platform.mjs");
