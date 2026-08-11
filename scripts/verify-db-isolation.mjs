function extractProjectRef(value) {
  const trimmed = value?.trim();
  if (!trimmed) return "";

  try {
    const hostname = new URL(trimmed).hostname;
    return hostname.match(/^([a-z0-9-]+)\.supabase\.co$/i)?.[1] ?? "";
  } catch {
    return trimmed;
  }
}

const [previewValue, productionValue] = process.argv.slice(2);
const previewRef = extractProjectRef(previewValue);
const productionRef = extractProjectRef(productionValue);

if (!previewRef || !productionRef) {
  throw new Error(
    "Usage: npm run verify:db-isolation -- <preview-project-ref-or-url> <production-project-ref-or-url>",
  );
}

if (previewRef === productionRef) {
  throw new Error("Preview and Production resolve to the same Supabase project. Promotion is blocked.");
}

console.log(`Database isolation verified: preview=${previewRef}, production=${productionRef}`);
