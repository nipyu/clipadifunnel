import { handleApiRequest, type ApiEnv } from '../../worker/api';

interface PagesContext {
  request: Request;
  env: ApiEnv;
  next: () => Promise<Response>;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const apiResponse = await handleApiRequest(context.request, context.env);
  if (apiResponse) {
    return apiResponse;
  }
  return context.next();
}
