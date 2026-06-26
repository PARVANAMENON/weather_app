# Weather Pulse Dashboard

A modern, responsive weather dashboard built with HTML, CSS, and vanilla JavaScript. It uses the OpenWeatherMap API through the Fetch API with async/await for live weather updates.

## Features

- Live weather search by city name
- Current location lookup
- Responsive glassmorphism UI
- Recent search history with localStorage
- Light/dark theme toggle
- Friendly loading and error states
- Dynamic weather-based background styling

## Setup

1. Sign up for a free API key at OpenWeatherMap.
2. Open [config.js](config.js) and replace `YOUR_API_KEY` with your key.
3. Open [index.html](index.html) in a browser, or serve the folder with a simple local server.

## Run locally

If you prefer a local server:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Project Structure

- [index.html](index.html) – App layout
- [style.css](style.css) – Responsive styling and glassmorphism design
- [script.js](script.js) – Weather fetching logic, UI updates, and interactions
- [config.js](config.js) – API key storage
