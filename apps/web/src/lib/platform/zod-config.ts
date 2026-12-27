import { z } from "zod";

// Zod 4 JIT-compiles schemas with the Function constructor, which the
// site CSP (no 'unsafe-eval') blocks in the browser; jitless keeps
// validation working under the policy. Imported first in the root
// layout so it runs before any client-side parse.
z.config({ jitless: true });
