import { useCallback, useState } from "react";
import {
  WeatherError,
  aggregateForecastToDays,
  fetchCurrentByCoords,
  fetchCurrentByQuery,
  fetchForecastByCoords,
  fetchForecastByQuery,
  mapToDisplay,
} from "../api/weather.js";

function errorMessage(err) {
  if (err instanceof WeatherError) return err.message;
  if (err instanceof TypeError && err.message === "Failed to fetch") {
    return "Нет сети или запрос заблокирован. Проверьте подключение и попробуйте снова.";
  }
  return "Что-то пошло не так. Попробуйте ещё раз.";
}

export function useWeather() {
  const [display, setDisplay] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async (loadPair) => {
    setLoading(true);
    setError(null);
    try {
      const [current, forecast] = await loadPair();
      const days = aggregateForecastToDays(forecast.list, current.timezone);
      setDisplay(mapToDisplay(current, days));
    } catch (e) {
      setDisplay(null);
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const search = useCallback(
    (query) => {
      const q = String(query).trim();
      if (!q) {
        setError("Введите название города.");
        return;
      }
      return run(() =>
        Promise.all([fetchCurrentByQuery(q), fetchForecastByQuery(q)])
      );
    },
    [run]
  );

  const loadByCoords = useCallback(
    (lat, lon) =>
      run(() =>
        Promise.all([fetchCurrentByCoords(lat, lon), fetchForecastByCoords(lat, lon)])
      ),
    [run]
  );

  return { display, loading, error, search, loadByCoords, setError };
}
