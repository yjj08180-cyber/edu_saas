const isVercelBuild = process.env.VERCEL === "1";

if (!isVercelBuild) {
  console.log("Deployment environment verification skipped outside Vercel.");
  process.exit(0);
}

const target = process.env.VERCEL_ENV;
if (target !== "preview" && target !== "production") {
  throw new Error(`Unsupported Vercel environment: ${target ?? "missing"}`);
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required ${target} environment variable: ${name}`);
  return value;
}

const appEnvironment = required("APP_ENV");
if (appEnvironment !== target) {
  throw new Error(`APP_ENV=${appEnvironment} does not match VERCEL_ENV=${target}`);
}

const expectedProjectRef = required("SUPABASE_PROJECT_REF");
const supabaseUrl = new URL(required("NEXT_PUBLIC_SUPABASE_URL"));
required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

const supabaseHostMatch = supabaseUrl.hostname.match(/^([a-z0-9-]+)\.supabase\.co$/i);
if (!supabaseHostMatch) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL must use the standard <project-ref>.supabase.co host");
}

const actualProjectRef = supabaseHostMatch[1];
if (actualProjectRef !== expectedProjectRef) {
  throw new Error("SUPABASE_PROJECT_REF does not match NEXT_PUBLIC_SUPABASE_URL");
}

if (target === "production") {
  const siteUrl = new URL(required("NEXT_PUBLIC_SITE_URL"));
  if (siteUrl.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS in production");
  }
}

if (process.env.OPENAI_LIVE_DATA_ENABLED === "true") {
  required("OPENAI_API_KEY");
}

console.log(`Deployment environment verified for ${target} (${actualProjectRef}).`);
