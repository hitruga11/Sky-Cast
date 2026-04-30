import { useState } from "react";
import { useWeather } from "./hooks/useWeather.js";
import { weatherIconUrl } from "./api/weather.js";

const glass =
  "rounded-2xl border border-white/10 bg-white/[0.06] shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150";

const DEFAULT_BG = {
  shell: "from-slate-950 via-[#0f172a] to-indigo-950",
  glow:
    "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99, 102, 241, 0.35), transparent), radial-gradient(ellipse 60% 40% at 100% 50%, rgba(56, 189, 248, 0.12), transparent)",
};

const THEME_BG = {
  clear: {
    shell: "from-slate-950 via-amber-950/35 to-indigo-950",
    glow:
      "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(251, 191, 36, 0.28), transparent), radial-gradient(ellipse 55% 45% at 100% 20%, rgba(252, 211, 77, 0.12), transparent)",
  },
  clouds: {
    shell: "from-slate-950 via-slate-800 to-indigo-950",
    glow:
      "radial-gradient(ellipse 75% 45% at 50% -15%, rgba(148, 163, 184, 0.25), transparent), radial-gradient(ellipse 50% 40% at 0% 60%, rgba(100, 116, 139, 0.15), transparent)",
  },
  rain: {
    shell: "from-slate-950 via-slate-900 to-blue-950",
    glow:
      "radial-gradient(ellipse 70% 50% at 50% 0%, rgba(56, 189, 248, 0.22), transparent), radial-gradient(ellipse 45% 35% at 80% 80%, rgba(30, 58, 138, 0.35), transparent)",
  },
  drizzle: {
    shell: "from-slate-950 via-slate-900 to-cyan-950",
    glow:
      "radial-gradient(ellipse 70% 48% at 40% -10%, rgba(103, 232, 249, 0.18), transparent), radial-gradient(ellipse 50% 40% at 90% 70%, rgba(14, 165, 233, 0.2), transparent)",
  },
  snow: {
    shell: "from-slate-950 via-slate-900 to-sky-950",
    glow:
      "radial-gradient(ellipse 75% 50% at 50% -20%, rgba(224, 242, 254, 0.2), transparent), radial-gradient(ellipse 55% 40% at 100% 50%, rgba(125, 211, 252, 0.15), transparent)",
  },
  thunder: {
    shell: "from-slate-950 via-violet-950/50 to-slate-900",
    glow:
      "radial-gradient(ellipse 65% 45% at 50% -15%, rgba(167, 139, 250, 0.35), transparent), radial-gradient(ellipse 40% 35% at 20% 90%, rgba(79, 70, 229, 0.25), transparent)",
  },
  atmosphere: {
    shell: "from-slate-950 via-slate-800 to-zinc-900",
    glow:
      "radial-gradient(ellipse 80% 55% at 50% 10%, rgba(161, 161, 170, 0.2), transparent), radial-gradient(ellipse 50% 50% at 0% 50%, rgba(113, 113, 122, 0.18), transparent)",
  },
};

function IconCloud({ className = "h-8 w-8 text-sky-300" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" opacity=".9" />
    </svg>
  );
}

function IconGps() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg className="h-5 w-5 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3-3" />
    </svg>
  );
}

function IconSun() {
  return (
    <svg
      className="h-36 w-36 text-amber-300/90 drop-shadow-[0_0_40px_rgba(251,191,36,0.35)] sm:h-40 sm:w-40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function Spinner() {
  return (
    <div
      className="h-12 w-12 animate-spin rounded-full border-2 border-white/20 border-t-sky-400"
      role="status"
      aria-label="Загрузка"
    />
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const { display, loading, error, search, loadByCoords, setError } = useWeather();

  const bg = display?.theme && THEME_BG[display.theme] ? THEME_BG[display.theme] : DEFAULT_BG;

  function handleSubmit(e) {
    e.preventDefault();
    void search(query);
  }

  const statsRows =
    display?.stats ??
    [
      { label: "Влажность", value: loading ? "…" : "—", sub: "—" },
      { label: "Ветер", value: loading ? "…" : "—", sub: "—" },
      { label: "Давление", value: loading ? "…" : "—", sub: "—" },
    ];

  function handleGeolocation() {
    if (!navigator.geolocation) {
      setError("Геолокация не поддерживается в этом браузере.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void loadByCoords(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setError("Не удалось получить координаты. Разрешите доступ к геолокации.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden bg-gradient-to-br font-sans text-white transition-[background-image] duration-700 ${bg.shell}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40 transition-opacity duration-700"
        style={{ backgroundImage: bg.glow }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-4 pb-8 pt-6 sm:px-6 lg:px-8">
        <header className={`mb-8 flex flex-shrink-0 flex-wrap items-center justify-between gap-3 px-1 py-2 ${glass}`}>
          <div className="flex items-center gap-3 pl-2">
            <IconCloud />
            <span className="text-xl font-semibold tracking-tight text-white/95">SkyCast</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleGeolocation}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/90 transition hover:border-white/20 hover:bg-white/10 disabled:pointer-events-none disabled:opacity-50"
          >
            <IconGps />
            Определить местоположение
          </button>
        </header>

        <main className="flex flex-1 flex-col gap-8">
          <form className="mx-auto w-full max-w-xl" onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="city-search">
              Поиск города
            </label>
            <div className={`flex items-center gap-3 px-4 py-3 ${glass}`}>
              <button
                type="submit"
                className="flex shrink-0 rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white/80"
                aria-label="Искать"
              >
                <IconSearch />
              </button>
              <input
                id="city-search"
                name="city"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск города… Enter"
                disabled={loading}
                autoComplete="off"
                className="w-full bg-transparent text-base text-white placeholder:text-white/35 outline-none disabled:opacity-60"
              />
            </div>
          </form>

          {error ? (
            <div
              className={`border border-red-400/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-200/95 ${glass}`}
              role="alert"
            >
              {error}
            </div>
          ) : null}

          <section className={`flex flex-col items-center gap-6 px-6 py-10 sm:px-10 sm:py-12 ${glass}`}>
            {loading ? (
              <div className="flex flex-col items-center gap-6 py-8">
                <Spinner />
                <p className="text-sm text-white/55">Загружаем погоду…</p>
              </div>
            ) : display ? (
              <>
                <div className="text-center">
                  <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{display.cityName}</h1>
                  <p className="mt-2 text-sm text-white/55">{display.dateTimeLine}</p>
                </div>

                <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-10">
                  <p className="text-[4.5rem] font-extralight leading-none tracking-tighter sm:text-[5rem]">{display.tempStr}</p>
                  <div className="flex flex-col items-center gap-3 sm:items-start">
                    <p className="text-lg text-white/80">{display.description}</p>
                    <img
                      src={weatherIconUrl(display.icon)}
                      alt=""
                      width={160}
                      height={160}
                      className="h-36 w-36 object-contain drop-shadow-[0_0_28px_rgba(255,255,255,0.15)] sm:h-40 sm:w-40"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-6 py-6 text-center">
                <p className="max-w-sm text-white/60">Введите название города и нажмите Enter или кнопку поиска.</p>
                <IconSun />
              </div>
            )}
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {statsRows.map((s) => (
              <div key={s.label} className={`px-5 py-6 text-center ${glass}`}>
                <p className="text-xs font-medium uppercase tracking-wider text-white/45">{s.label}</p>
                <p
                  className={`mt-2 text-2xl font-semibold ${display ? "text-white/95" : "text-white/30"}`}
                >
                  {s.value}
                </p>
                <p className={`mt-1 text-xs ${display ? "text-white/40" : "text-white/30"}`}>{s.sub}</p>
              </div>
            ))}
          </section>

          <section>
            <h2 className="mb-4 px-1 text-sm font-medium uppercase tracking-wider text-white/45">Прогноз на 5 дней</h2>
            <div className="-mx-1 flex gap-3 overflow-x-auto pb-2">
              {loading ? (
                <div className={`flex min-h-[140px] w-full items-center justify-center ${glass}`}>
                  <Spinner />
                </div>
              ) : display && display.forecast.length > 0 ? (
                display.forecast.map((d) => (
                  <div key={d.key} className={`min-w-[5.5rem] flex-shrink-0 px-4 py-4 text-center ${glass}`}>
                    <p className="text-sm font-medium capitalize text-white/85">{d.dayLabel}</p>
                    <div className="my-3 flex justify-center">
                      <img
                        src={weatherIconUrl(d.icon, "@2x")}
                        alt=""
                        width={56}
                        height={56}
                        className="h-14 w-14 object-contain"
                      />
                    </div>
                    <p className="text-xs text-white/45">
                      <span className="text-white/70">{d.min}°</span>
                      {" / "}
                      <span>{d.max}°</span>
                    </p>
                  </div>
                ))
              ) : display && display.forecast.length === 0 ? (
                <p className="px-1 text-sm text-white/45">Нет данных прогноза.</p>
              ) : (
                <p className="px-1 text-sm text-white/45">Сначала выберите город.</p>
              )}
            </div>
          </section>
        </main>

        <footer className={`mt-auto flex flex-shrink-0 flex-col items-center justify-center gap-2 px-4 py-5 text-center text-xs text-white/45 sm:flex-row sm:gap-6 ${glass}`}>
          <span>Data provided by OpenWeatherMap</span>
          <a
            href="https://github.com"
            className="text-sky-400/90 underline-offset-4 transition hover:text-sky-300 hover:underline"
            target="_blank"
            rel="noreferrer noopener"
          >
            GitHub
          </a>
        </footer>
      </div>
    </div>
  );
}
