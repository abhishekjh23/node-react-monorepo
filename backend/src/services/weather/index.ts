import { WeatherParams, WeatherResponse } from "@app/shared";
import { HttpClient } from "../../http/client";
import { ServiceResult, serviceError } from "../../types/result";
import { upstreamFailure } from "../upstream";
import { logger } from "../../logger";
import { CURRENT_FIELDS, OPEN_METEO_URL } from "./constants";
import { toWeatherResponse } from "./mappers";
import { OpenMeteoResponse } from "./types";

/**
 * Example of the outbound seam: a service that proxies a third-party API.
 *
 * It depends on `HttpClient`, not on `fetch`, so its tests never touch the
 * network; and it converts every transport failure through `upstreamFailure`,
 * so the provider's status semantics stay out of the route layer.
 *
 * Open-Meteo needs no API key, which keeps this template runnable straight
 * after a clone. A provider that does need one takes it in the constructor and
 * passes it to the client's `baseHeaders`.
 */
export class WeatherService {
  constructor(private readonly httpClient: HttpClient) {}

  public async getCurrentWeather({
    latitude,
    longitude,
  }: WeatherParams): Promise<ServiceResult<WeatherResponse>> {
    const url =
      `${OPEN_METEO_URL}?latitude=${latitude}&longitude=${longitude}` +
      `&current=${CURRENT_FIELDS}`;

    try {
      const raw = await this.httpClient.request<OpenMeteoResponse>({ url, method: "GET" });
      const mapped = toWeatherResponse(raw);

      if (!mapped) {
        // 200 with an unusable payload: our problem to notice, not the caller's to fix.
        logger.error("Upstream weather response had no current block", { latitude, longitude });
        return serviceError(502, "Upstream service unavailable");
      }

      return { success: true, data: mapped };
    } catch (err) {
      return upstreamFailure("weather", err, { latitude, longitude });
    }
  }
}
