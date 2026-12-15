import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  // Read-only: serves prerendered pages from the Workers static assets instead of rendering them on every
  // request. It cannot revalidate, so a route that must change between deploys cannot use `revalidate` or
  // `force-static` with time-based data: make it `force-dynamic` instead.
  incrementalCache: staticAssetsIncrementalCache,
});
