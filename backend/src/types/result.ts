export type ServiceResult<T = void> =
  { success: true; data: T } | { success: false; error: string; status: number };

export function serviceError(status: number, error: string): ServiceResult<never> {
  return { success: false, error, status };
}
