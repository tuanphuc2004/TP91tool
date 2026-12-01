export const DATABASE_ID = "tp91tool";
export const BANNER_BUCKET_ID = "catalog-banners";

export function getAppwriteEnv() {
  return {
    endpoint: process.env.APPWRITE_ENDPOINT?.trim().replace(/\/$/, "") ?? "",
    project: process.env.APPWRITE_PROJECT_ID?.trim() ?? "",
    key: process.env.APPWRITE_API_KEY?.trim() ?? "",
  };
}

export function isAppwriteConfigured() {
  const { endpoint, project, key } = getAppwriteEnv();
  return Boolean(endpoint && project && key);
}
