import { Router } from "express";
import { WeatherService } from "../services/weather";
import { sendResult } from "../http/send-result";
import { withValidation } from "../validation/validate";
import { weatherQuerySchema } from "../validation/schemas";
import { logger } from "../logger";

export function createWeatherRouter(weatherService: WeatherService): Router {
  const router = Router();

  // GET /api/v1/weather?latitude=&longitude= — current conditions
  router.get(
    "/",
    withValidation("query", weatherQuerySchema, async (query, req, res) => {
      logger.info("GET /api/v1/weather", { userId: req.userId, ...query });
      sendResult(res, await weatherService.getCurrentWeather(query));
    }),
  );

  return router;
}
