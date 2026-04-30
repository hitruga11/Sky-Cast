const API_BASE = "https://api.openweathermap.org/data/2.5";

export class WeatherError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "WeatherError";
    this.code = code;
  }
}

function getApiKey() {
  const key = import.meta.env.VITE_OPENWEATHER_API_KEY?.trim();
  if (!key) {
    throw new WeatherError(
      "MISSING_KEY",
      "Добавьте VITE_OPENWEATHER_API_KEY в файл .env в корне проекта и перезапустите dev-сервер."
    );
  }
  return key;
}

function buildParams(extra) {
  const params = new URLSearchParams({
    ...extra,
    appid: getApiKey(),
    units: "metric",
    lang: "ru",
  });
  return params.toString();
}

async function fetchWeatherJson(path, searchParams) {
  const url = `${API_BASE}/${path}?${searchParams}`;
  const res = await fetch(url);
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = {};
  }

  if (!res.ok) {
    const notFound = body.cod === "404" || body.cod === 404 || res.status === 404;
    const code = notFound ? "NOT_FOUND" : "API_ERROR";
    const msg =
      typeof body.message === "string"
        ? body.message
        : res.status === 404
          ? "Город не найден. Проверьте название."
          : `Ошибка запроса (${res.status})`;
    throw new WeatherError(code, msg);
  }

  return body;
}

export function fetchCurrentByQuery(q) {
  return fetchWeatherJson("weather", buildParams({ q }));
}

export function fetchForecastByQuery(q) {
  return fetchWeatherJson("forecast", buildParams({ q }));
}

export function fetchCurrentByCoords(lat, lon) {
  return fetchWeatherJson("weather", buildParams({ lat: String(lat), lon: String(lon) }));
}

export function fetchForecastByCoords(lat, lon) {
  return fetchWeatherJson("forecast", buildParams({ lat: String(lat), lon: String(lon) }));
}

/** @param {number} deg */
export function windDirectionRu(deg) {
  if (deg == null || Number.isNaN(deg)) return "—";
  const dirs = ["С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"];
  const i = Math.round(deg / 45) % 8;
  return dirs[(i + 8) % 8];
}

export function weatherIconUrl(icon, size = "@2x") {
  return `https://openweathermap.org/img/wn/${icon}${size}.png`;
}

/**
 * Группировка 3-часовых слотов по календарным дням в локальном времени города.
 * @param {Array} list - forecast.list
 * @param {number} timezoneOffsetSec - current.timezone
 */
export function aggregateForecastToDays(list, timezoneOffsetSec) {
  if (!Array.isArray(list) || list.length === 0) return [];

  /** @type {Map<string, { min: number; max: number; icon: string; sortKey: number }>} */
  const byDay = new Map();

  for (const item of list) {
    const local = new Date((item.dt + timezoneOffsetSec) * 1000);
    const y = local.getUTCFullYear();
    const m = local.getUTCMonth();
    const d = local.getUTCDate();
    const key = `${y}-${m}-${d}`;
    const t = item.main?.temp;
    if (t == null) continue;
    const icon = item.weather?.[0]?.icon ?? "02d";

    const existing = byDay.get(key);
    if (!existing) {
      byDay.set(key, { min: t, max: t, icon, sortKey: item.dt });
    } else {
      existing.min = Math.min(existing.min, t);
      existing.max = Math.max(existing.max, t);
      existing.sortKey = Math.min(existing.sortKey, item.dt);
    }
  }

  return [...byDay.entries()]
    .sort((a, b) => a[1].sortKey - b[1].sortKey)
    .slice(0, 5)
    .map(([key, v]) => {
      const local = new Date((v.sortKey + timezoneOffsetSec) * 1000);
      const weekday = new Intl.DateTimeFormat("ru-RU", { weekday: "short", timeZone: "UTC" }).format(local);
      return {
        key,
        dayLabel: weekday.replace(".", ""),
        min: Math.round(v.min),
        max: Math.round(v.max),
        icon: v.icon,
      };
    });
}

export function formatCityLocalLine(dtUtc, timezoneOffsetSec) {
  const local = new Date((dtUtc + timezoneOffsetSec) * 1000);
  const weekday = new Intl.DateTimeFormat("ru-RU", { weekday: "long", timeZone: "UTC" }).format(local);
  const datePart = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(local);
  const timePart = new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(local);
  return `${weekday}, ${datePart} · ${timePart}`;
}

/**
 * @param {number} weatherId - weather[0].id
 */
export function getWeatherTheme(weatherId) {
  const id = Number(weatherId);
  if (id >= 200 && id <= 232) return "thunder";
  if (id >= 300 && id <= 321) return "drizzle";
  if (id >= 500 && id <= 531) return "rain";
  if (id >= 600 && id <= 622) return "snow";
  if (id >= 701 && id <= 781) return "atmosphere";
  if (id === 800) return "clear";
  return "clouds";
}

/**
 * @param {object} current - /weather response
 * @param {ReturnType<typeof aggregateForecastToDays>} forecastDays
 */
export function mapToDisplay(current, forecastDays) {
  const w = current.weather?.[0];
  const main = current.main ?? {};
  const wind = current.wind ?? {};
  const tz = current.timezone ?? 0;
  const temp = main.temp;
  const rounded = temp != null ? Math.round(temp) : null;
  const sign = rounded > 0 ? "+" : "";
  const tempStr = rounded != null ? `${sign}${rounded}°` : "—";

  return {
    cityName: current.name ?? "—",
    dateTimeLine: formatCityLocalLine(current.dt, tz),
    tempStr,
    description: w?.description ? w.description.replace(/^\w/, (c) => c.toUpperCase()) : "—",
    icon: w?.icon ?? "02d",
    weatherId: w?.id ?? 803,
    theme: getWeatherTheme(w?.id ?? 803),
    stats: [
      {
        label: "Влажность",
        value: main.humidity != null ? `${main.humidity}%` : "—",
        sub: "относительная",
      },
      {
        label: "Ветер",
        value: wind.speed != null ? `${wind.speed} м/с` : "—",
        sub: windDirectionRu(wind.deg),
      },
      {
        label: "Давление",
        value: main.pressure != null ? `${main.pressure} гПа` : "—",
        sub: "у уровня моря",
      },
    ],
    forecast: forecastDays,
  };
}
