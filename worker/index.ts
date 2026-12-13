import { handleApiRequest, type ApiEnv } from './api';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env extends ApiEnv {
  ASSETS: AssetsFetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const apiResponse = await handleApiRequest(request, env);
    if (apiResponse) {
      return apiResponse;
    }
    return env.ASSETS.fetch(request);
  },
};
