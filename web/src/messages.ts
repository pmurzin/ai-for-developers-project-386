export const LOAD_ERROR_MESSAGE = "Не удалось выполнить запрос. Попробуйте ещё раз";

export function extractApiErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error && "message" in error) {
    const { code, message } = error as { code?: unknown; message?: unknown };
    if (code !== "INTERNAL_ERROR" && typeof message === "string" && message.length > 0) {
      return message;
    }
  }
  return LOAD_ERROR_MESSAGE;
}
