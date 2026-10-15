/** Bound catalog waiting without treating a late response as a successful retry. */
export function catalogRequest<T>(
  request: Promise<T>,
  timeoutMs = 12000,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        Object.assign(new Error("Catalog request timed out"), {
          code: "deadline-exceeded",
        }),
      );
    }, timeoutMs);
    request.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
export function catalogAccessDenied(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "permission-denied"
  );
}
