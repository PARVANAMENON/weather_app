const STORAGE_KEY = "weather-dashboard-searches";

const cityInput = document.getElementById("city-input");
const searchForm = document.getElementById("search-form");
const searchBtn = document.getElementById("search-btn");
const locationBtn = document.getElementById("location-btn");
const themeToggle = document.getElementById("theme-toggle");
const recentSearches = document.getElementById("recent-searches");
const statusMessage = document.getElementById("status-message");
const weatherCard = document.getElementById("weather-card");

const dateTimeEl = document.getElementById("date-time");
const cityNameEl = document.getElementById("city-name");
const countryNameEl = document.getElementById("country-name");
const weatherIconEl = document.getElementById("weather-icon");
const temperatureEl = document.getElementById("temperature");
const weatherDescriptionEl = document.getElementById("weather-description");
const feelsLikeEl = document.getElementById("feels-like");
const humidityEl = document.getElementById("humidity");
const windSpeedEl = document.getElementById("wind-speed");
const pressureEl = document.getElementById("pressure");
const visibilityEl = document.getElementById("visibility");
const sunriseEl = document.getElementById("sunrise");
const sunsetEl = document.getElementById("sunset");
const humidityCardEl = document.getElementById("humidity-card");
const windCardEl = document.getElementById("wind-card");
const pressureCardEl = document.getElementById("pressure-card");
const visibilityCardEl = document.getElementById("visibility-card");
const cloudsCardEl = document.getElementById("clouds-card");

let currentTheme = localStorage.getItem("weather-theme") || "light";

function init() {
  applyTheme(currentTheme);
  renderRecentSearches();
  cityInput.focus();
  searchForm.addEventListener("submit", handleSearchSubmit);
  locationBtn.addEventListener("click", getCurrentLocationWeather);
  themeToggle.addEventListener("click", toggleTheme);
  getWeather("London");
}

function applyTheme(theme) {
  document.body.setAttribute("data-theme", theme);
  const icon = themeToggle.querySelector("i");
  icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
}

function toggleTheme() {
  currentTheme = currentTheme === "dark" ? "light" : "dark";
  localStorage.setItem("weather-theme", currentTheme);
  applyTheme(currentTheme);
}

function handleSearchSubmit(event) {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) {
    showFeedback("Please enter a city.");
    return;
  }
  getWeather(city);
}

function setLoadingState(isLoading) {
  searchBtn.disabled = isLoading;
  locationBtn.disabled = isLoading;
  cityInput.disabled = isLoading;
  searchBtn.innerHTML = isLoading
    ? '<i class="fa-solid fa-spinner fa-spin"></i><span>Loading...</span>'
    : '<i class="fa-solid fa-magnifying-glass"></i><span>Search</span>';
  weatherCard.classList.toggle("is-loading", isLoading);
  if (isLoading) {
    statusMessage.textContent = "Loading...";
  }
}

function showFeedback(message) {
  statusMessage.textContent = message;
  cityInput.focus();
}

async function getWeather(city) {
  const trimmedCity = city.trim();

  if (!trimmedCity) {
    showFeedback("Please enter a city.");
    return;
  }

  setLoadingState(true);

  try {
    const useOpenWeather = Boolean(API_KEY && API_KEY !== "YOUR_API_KEY");
    const data = useOpenWeather ? await fetchOpenWeather(trimmedCity) : await fetchOpenMeteo(trimmedCity);
    const source = useOpenWeather ? "openweather" : "open-meteo";

    renderWeather(data, source);
    saveRecentSearch(trimmedCity);
    showFeedback(source === "openweather" ? `${data.name}, ${data.sys.country}` : `${data.city || data.name}`);
  } catch (error) {
    const message = error instanceof TypeError ? "Network Error." : error.message;
    showFeedback(message);
  } finally {
    setLoadingState(false);
  }
}

async function fetchOpenWeather(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(response.status === 404 ? "City not found." : "Unable to fetch weather data.");
  }

  return response.json();
}

async function fetchOpenMeteo(city) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const geoResponse = await fetch(geoUrl);

  if (!geoResponse.ok) {
    throw new Error("Unable to fetch weather data.");
  }

  const geoData = await geoResponse.json();
  const location = geoData.results?.[0];

  if (!location) {
    throw new Error("City not found.");
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl,visibility,cloud_cover&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
  const weatherResponse = await fetch(weatherUrl);

  if (!weatherResponse.ok) {
    throw new Error("Unable to fetch weather data.");
  }

  const weatherData = await weatherResponse.json();
  const current = weatherData.current;
  const daily = weatherData.daily;

  return {
    city: location.name,
    country: location.country,
    dt: Math.floor(Date.now() / 1000),
    timezone: weatherData.timezone,
    weather: [{
      description: weatherCodeToDescription(current.weather_code),
      icon: weatherCodeToIcon(current.weather_code),
      main: weatherCodeToCondition(current.weather_code)
    }],
    main: {
      temp: current.temperature_2m,
      feels_like: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      pressure: current.pressure_msl
    },
    wind: { speed: current.wind_speed_10m },
    visibility: current.visibility,
    clouds: { all: current.cloud_cover },
    sys: {
      country: location.country,
      sunrise: daily.sunrise?.[0],
      sunset: daily.sunset?.[0]
    }
  };
}

function renderWeather(data, source = "openweather") {
  const weather = data.weather?.[0];
  const main = data.main;
  const wind = data.wind;
  const sys = data.sys;

  cityNameEl.textContent = data.city || data.name || "--";
  countryNameEl.textContent = data.country || sys.country || "--";
  dateTimeEl.textContent = formatDateTime(data.dt);
  weatherIconEl.src = weather?.icon ? weather.icon : "";
  weatherIconEl.alt = weather?.description || "Weather icon";
  temperatureEl.textContent = `${Math.round(main.temp)}°C`;
  weatherDescriptionEl.textContent = weather?.description || "--";
  feelsLikeEl.textContent = `${Math.round(main.feels_like)}°C`;
  humidityEl.textContent = `${main.humidity}%`;
  windSpeedEl.textContent = `${wind.speed.toFixed(1)} km/h`;
  pressureEl.textContent = `${main.pressure} hPa`;
  visibilityEl.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
  sunriseEl.textContent = formatTime(sys.sunrise, source === "openweather" ? data.timezone : 0);
  sunsetEl.textContent = formatTime(sys.sunset, source === "openweather" ? data.timezone : 0);

  humidityCardEl.textContent = `${main.humidity}%`;
  windCardEl.textContent = `${wind.speed.toFixed(1)} km/h`;
  pressureCardEl.textContent = `${main.pressure} hPa`;
  visibilityCardEl.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
  cloudsCardEl.textContent = `${data.clouds.all}%`;

  applyWeatherBackground(weather?.main || "Clear");
}

function formatDateTime(timestamp) {
  return new Date(timestamp * 1000).toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function formatTime(timestamp, timezone) {
  const offset = Number.isFinite(timezone) ? timezone : 0;
  const date = new Date((new Date(timestamp).getTime() / 1000 + offset) * 1000);
  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });
}

function weatherCodeToDescription(code) {
  const map = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight showers",
    81: "Moderate showers",
    82: "Violent showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Thunderstorm with heavy hail"
  };
  return map[code] || "Clear sky";
}

function weatherCodeToCondition(code) {
  if ([95, 96, 99].includes(code)) return "Thunderstorm";
  if ([61, 63, 65, 80, 81, 82].includes(code)) return "Rain";
  if ([71, 73, 75].includes(code)) return "Snow";
  if ([45, 48].includes(code)) return "Fog";
  if ([2, 3].includes(code)) return "Clouds";
  return "Clear";
}

function weatherCodeToIcon(code) {
  const emoji = {
    0: "☀️",
    1: "🌤️",
    2: "⛅",
    3: "☁️",
    45: "🌫️",
    48: "🌫️",
    51: "🌦️",
    53: "🌦️",
    55: "🌧️",
    61: "🌧️",
    63: "🌧️",
    65: "⛈️",
    71: "🌨️",
    73: "🌨️",
    75: "❄️",
    80: "🌦️",
    81: "🌧️",
    82: "⛈️",
    95: "⛈️",
    96: "⛈️",
    99: "⛈️"
  };
  const selected = emoji[code] || "☀️";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="20" fill="rgba(255,255,255,0.18)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-size="42">${selected}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function saveRecentSearch(city) {
  const searches = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  const nextSearches = [city, ...searches.filter((item) => item.toLowerCase() !== city.toLowerCase())].slice(0, 5);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSearches));
  renderRecentSearches(nextSearches);
}

function renderRecentSearches(searches = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")) {
  if (!searches.length) {
    recentSearches.innerHTML = '<span class="text-muted">No recent searches yet.</span>';
    return;
  }

  recentSearches.innerHTML = searches
    .map((item) => `<button class="recent-chip" type="button">${item}</button>`)
    .join("");

  recentSearches.querySelectorAll(".recent-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      cityInput.value = chip.textContent;
      getWeather(chip.textContent);
    });
  });
}

function applyWeatherBackground(condition) {
  const lower = condition.toLowerCase();
  if (lower.includes("rain") || lower.includes("drizzle") || lower.includes("thunder")) {
    document.body.style.background = "linear-gradient(135deg, #0f4c81, #5d7d8f)";
  } else if (lower.includes("cloud") || lower.includes("fog")) {
    document.body.style.background = "linear-gradient(135deg, #587a8f, #9bb5c6)";
  } else if (lower.includes("clear") || lower.includes("sun")) {
    document.body.style.background = "linear-gradient(135deg, #1f7bc3, #8ed8ff)";
  } else if (lower.includes("snow")) {
    document.body.style.background = "linear-gradient(135deg, #5d7a9a, #d9f0ff)";
  } else {
    document.body.style.background = "linear-gradient(135deg, var(--bg-start), var(--bg-end))";
  }
}

async function getCurrentLocationWeather() {
  if (!navigator.geolocation) {
    showFeedback("Geolocation is not supported by your browser.");
    return;
  }

  setLoadingState(true);

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl,visibility,cloud_cover&daily=sunrise,sunset&timezone=auto&forecast_days=1`;
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Unable to fetch current location weather.");
        }

        const weatherData = await response.json();
        const reverseUrl = `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`;
        const reverseResponse = await fetch(reverseUrl);
        const reverseData = await reverseResponse.json();
        const locationName = reverseData.results?.[0]?.name || "Your location";
        const locationCountry = reverseData.results?.[0]?.country || "";
        const current = weatherData.current;
        const daily = weatherData.daily;

        const normalized = {
          city: locationName,
          country: locationCountry,
          dt: Math.floor(Date.now() / 1000),
          weather: [{
            description: weatherCodeToDescription(current.weather_code),
            icon: weatherCodeToIcon(current.weather_code),
            main: weatherCodeToCondition(current.weather_code)
          }],
          main: {
            temp: current.temperature_2m,
            feels_like: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            pressure: current.pressure_msl
          },
          wind: { speed: current.wind_speed_10m },
          visibility: current.visibility,
          clouds: { all: current.cloud_cover },
          sys: {
            country: locationCountry,
            sunrise: daily.sunrise?.[0],
            sunset: daily.sunset?.[0]
          }
        };

        renderWeather(normalized, "open-meteo");
        saveRecentSearch(locationName);
        showFeedback(`Current location: ${locationName}`);
      } catch (error) {
        showFeedback(error.message);
      } finally {
        setLoadingState(false);
      }
    },
    () => {
      setLoadingState(false);
      showFeedback("Location access was denied.");
    }
  );
}

window.addEventListener("DOMContentLoaded", init);
