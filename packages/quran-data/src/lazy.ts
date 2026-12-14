/**
 * Memoizes an initializer so it runs on first use, not at module load. The bundled Quran JSON is several MB; parsing it
 * eagerly at import time cost hundreds of ms of CPU on every Worker cold start, even for routes that never read it.
 */
export function lazy<T>(init: () => T): () => T {
  let value: T | undefined;
  let ready = false;
  return () => {
    if (!ready) {
      value = init();
      ready = true;
    }
    return value as T;
  };
}
