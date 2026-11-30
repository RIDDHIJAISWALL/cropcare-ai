const path = require("path");
const { spawn } = require("child_process");
const axios = require("axios");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const AppConfig = require("../src/models/AppConfig");
const { ML_URL_CONFIG_KEY, normalizeUrl, isValidHttpUrl } = require("../src/utils/mlConfig");

function parseArgs(argv) {
  const args = {
    port: process.env.ML_PORT || "8000",
    backend: process.env.BACKEND_URL || "https://cropcare-ai-fawn.vercel.app",
    subdomain: process.env.LOCALTUNNEL_SUBDOMAIN || "",
    url: "",
    directDb: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--port" && argv[i + 1]) args.port = argv[++i];
    else if (arg === "--backend" && argv[i + 1]) args.backend = argv[++i];
    else if (arg === "--subdomain" && argv[i + 1]) args.subdomain = argv[++i];
    else if (arg === "--url" && argv[i + 1]) args.url = argv[++i];
    else if (arg === "--direct-db") args.directDb = true;
  }

  args.backend = normalizeUrl(args.backend);
  return args;
}

async function syncViaBackendApi(backendUrl, tunnelUrl) {
  const endpoint = `${backendUrl}/api/admin/ml-url`;
  const headers = { "Content-Type": "application/json" };

  if (process.env.ML_SYNC_SECRET) {
    headers["x-ml-sync-key"] = process.env.ML_SYNC_SECRET;
  } else {
    const email = process.env.ADMIN_EMAIL || "admin@cropcare.ai";
    const password = process.env.ADMIN_PASSWORD || "admin123";
    const loginRes = await axios.post(
      `${backendUrl}/api/auth/login`,
      { email, password, role: "Admin" },
      { timeout: 10000 }
    );
    const token = loginRes.data && loginRes.data.token;
    if (!token) {
      throw new Error("Admin login succeeded but no JWT token was returned.");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const updateRes = await axios.put(
    endpoint,
    { url: tunnelUrl },
    { headers, timeout: 10000 }
  );
  return updateRes.data;
}

async function syncViaMongoDb(tunnelUrl) {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not set in backend/.env.");
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    const doc = await AppConfig.findOneAndUpdate(
      { key: ML_URL_CONFIG_KEY },
      { value: tunnelUrl, updatedBy: "local-tunnel-script" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return doc;
  } finally {
    await mongoose.disconnect();
  }
}

async function pushTunnelUrl(args, rawUrl) {
  const tunnelUrl = normalizeUrl(rawUrl);
  if (!isValidHttpUrl(tunnelUrl)) {
    throw new Error(`Invalid tunnel URL: ${rawUrl}`);
  }

  if (!args.directDb) {
    try {
      const result = await syncViaBackendApi(args.backend, tunnelUrl);
      console.log(`✅ Synced ML URL to Vercel backend (${args.backend}): ${result.url}`);
      return;
    } catch (apiErr) {
      const status = apiErr.response?.status;
      const msg = apiErr.response?.data?.error || apiErr.message;
      console.warn(`⚠️ Backend API sync failed${status ? ` (${status})` : ""}: ${msg}`);
      if (!process.env.MONGO_URI) {
        throw apiErr;
      }
      console.log("↪ Falling back to direct MongoDB Atlas update...");
    }
  }

  const doc = await syncViaMongoDb(tunnelUrl);
  console.log(`✅ Synced ML URL directly in MongoDB Atlas: ${doc.value}`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.url) {
    await pushTunnelUrl(args, args.url);
    return;
  }

  const ltArgs = ["localtunnel", "--port", String(args.port)];
  if (args.subdomain) {
    ltArgs.push("--subdomain", args.subdomain);
  }

  console.log(`🚀 Starting localtunnel on port ${args.port}...`);
  const child = spawn("npx", ltArgs, {
    stdio: ["inherit", "pipe", "pipe"],
    shell: process.platform === "win32",
  });

  let synced = false;
  let buffer = "";

  child.stdout.on("data", async (chunk) => {
    const text = chunk.toString();
    process.stdout.write(text);
    buffer += text;

    const match = buffer.match(/your url is:\s*(https?:\/\/\S+)/i);
    if (match && !synced) {
      synced = true;
      const tunnelUrl = match[1].trim();
      try {
        await pushTunnelUrl(args, tunnelUrl);
      } catch (err) {
        console.error("❌ Failed to update ML service URL:", err.message);
      }
    }
  });

  child.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  child.on("close", (code) => {
    process.exit(code || 0);
  });

  const shutdown = () => {
    if (!child.killed) {
      child.kill("SIGINT");
    }
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
