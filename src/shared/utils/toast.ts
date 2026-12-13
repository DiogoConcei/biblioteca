import { toast } from 'sonner';

export interface IpcResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface IpcToastMessages<TResponse extends IpcResult<unknown>> {
  loading?: string;
  success?: string | ((response: TResponse) => string);
  error?: string | ((errorMessage: string) => string);
  silentSuccess?: boolean;
}

export function extractErrorMessage(
  error: unknown,
  fallback = 'Ocorreu um erro inesperado.',
): string {
  if (typeof error === 'string' && error.trim().length > 0) return error;
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return fallback;
}

export function notifyIpcError<TResponse extends IpcResult<unknown>>(
  response: TResponse,
  fallback = 'Operação não concluída.',
): void {
  const message =
    typeof response.error === 'string' && response.error.trim().length > 0
      ? response.error
      : fallback;
  toast.error(message);
}

export async function runIpcWithToast<TResponse extends IpcResult<unknown>>(
  action: Promise<TResponse> | (() => Promise<TResponse>),
  messages: IpcToastMessages<TResponse>,
): Promise<TResponse | null> {
  const fallbackError =
    typeof messages.error === 'string' ? messages.error : 'Falha na operação.';
  const toastId = messages.loading ? toast.loading(messages.loading) : undefined;

  try {
    const response = await (typeof action === 'function' ? action() : action);

    if (!response.success) {
      const rawError =
        typeof response.error === 'string' && response.error.trim().length > 0
          ? response.error
          : fallbackError;
      const errorText =
        typeof messages.error === 'function' ? messages.error(rawError) : rawError;
      toast.error(errorText, toastId !== undefined ? { id: toastId } : undefined);
      return response;
    }

    if (!messages.silentSuccess && messages.success) {
      const successText =
        typeof messages.success === 'function'
          ? messages.success(response)
          : messages.success;
      toast.success(successText, toastId !== undefined ? { id: toastId } : undefined);
    } else if (toastId !== undefined) {
      toast.dismiss(toastId);
    }

    return response;
  } catch (error: unknown) {
    const rawError = extractErrorMessage(error, fallbackError);
    const errorText =
      typeof messages.error === 'function' ? messages.error(rawError) : rawError;
    toast.error(errorText, toastId !== undefined ? { id: toastId } : undefined);
    return null;
  }
}
