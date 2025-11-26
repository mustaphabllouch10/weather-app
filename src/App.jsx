import { useState } from 'react'
import './App.css'

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY || "7675a064b3327ea5f39368e97dce7740"

function App() {
  const [query, setQuery] = useState('')
  const [weather, setWeather] = useState(null)
  const [extra, setExtra] = useState(null) // extra from One Call (uvi, sunrise/sunset)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function fetchWeather(q) {
    if (!q) return
    setLoading(true)
    setError(null)
    setExtra(null)
    try {
      if (!API_KEY) throw new Error('Missing API key. Set VITE_WEATHER_API_KEY in .env.local')
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(q)}&appid=${API_KEY}&units=metric`
      )
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.message || res.statusText || 'Failed to fetch')
      }
      const data = await res.json()
      setWeather(data)
      // fetch extra details (One Call) if coords available
      if (data.coord?.lat && data.coord?.lon) {
        fetchExtra(data.coord.lat, data.coord.lon)
      }
    } catch (err) {
      setError(err.message)
      setWeather(null)
      setExtra(null)
    } finally {
      setLoading(false)
    }
  }

  async function fetchExtra(lat, lon) {
    try {
      const url = `https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lon}&exclude=minutely,hourly,alerts&units=metric&appid=${API_KEY}`
      const res = await fetch(url)
      if (!res.ok) return
      const data = await res.json()
      // store current extra info: uvi, sunrise/sunset (current), timezone_offset
      setExtra({
        uvi: data.current?.uvi,
        sunrise: data.current?.sunrise,
        sunset: data.current?.sunset,
        timezone_offset: data.timezone_offset,
        daily: data.daily
      })
    } catch (err) {
      // silently ignore extra fetch errors but keep main weather
      console.error('Extra fetch failed', err)
    }
  }

  function handleSearch(e) {
    e?.preventDefault()
    fetchWeather(query.trim())
  }

  function formatTime(unix, tzOffset) {
    if (!unix) return '-'
    // create date in UTC then add offset (seconds)
    const date = new Date((unix + (tzOffset || 0)) * 1000)
    return date.toUTCString().replace(' GMT', '')
  }

  function uviClass(uvi) {
    if (uvi == null) return ''
    if (uvi < 3) return 'uvi-low'
    if (uvi < 6) return 'uvi-moderate'
    if (uvi < 8) return 'uvi-high'
    if (uvi < 11) return 'uvi-very-high'
    return 'uvi-extreme'
  }

  function getCountryName(code) {
    const countries = {
      'US': 'United States', 'GB': 'United Kingdom', 'CA': 'Canada', 'AU': 'Australia',
      'FR': 'France', 'DE': 'Germany', 'IT': 'Italy', 'ES': 'Spain', 'JP': 'Japan',
      'CN': 'China', 'IN': 'India', 'BR': 'Brazil', 'MX': 'Mexico', 'ZA': 'South Africa',
      'RU': 'Russia', 'KR': 'South Korea', 'NZ': 'New Zealand', 'SG': 'Singapore',
      'AE': 'United Arab Emirates', 'SA': 'Saudi Arabia', 'NL': 'Netherlands', 'BE': 'Belgium',
      'CH': 'Switzerland', 'SE': 'Sweden', 'NO': 'Norway', 'DK': 'Denmark', 'FI': 'Finland',
      'PL': 'Poland', 'TR': 'Turkey', 'GR': 'Greece', 'PT': 'Portugal', 'IE': 'Ireland',
      'AT': 'Austria', 'CZ': 'Czech Republic', 'HU': 'Hungary', 'RO': 'Romania', 'BG': 'Bulgaria',
      'HR': 'Croatia', 'SI': 'Slovenia', 'SK': 'Slovakia', 'LT': 'Lithuania', 'LV': 'Latvia',
      'EE': 'Estonia', 'IL': 'Israel', 'EG': 'Egypt', 'NG': 'Nigeria', 'KE': 'Kenya',
      'GH': 'Ghana', 'MA': 'Morocco', 'TN': 'Tunisia', 'TH': 'Thailand', 'MY': 'Malaysia',
      'ID': 'Indonesia', 'PH': 'Philippines', 'VN': 'Vietnam', 'PK': 'Pakistan', 'BD': 'Bangladesh',
      'LK': 'Sri Lanka', 'AR': 'Argentina', 'CL': 'Chile', 'CO': 'Colombia',
      'PE': 'Peru', 'VE': 'Venezuela', 'EC': 'Ecuador', 'UY': 'Uruguay', 'CU': 'Cuba'
    }
    return countries[code] || code
  }

  return (
    <div className="screen-wrapper">
      <div className="app">
        <div className="bg" />
        <main className="container">
        <div className="glass-card large">
          <h1 className="title">Weather</h1>

          <form className="search" onSubmit={handleSearch}>
            <input
              aria-label="Search city"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city (e.g. London)"
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </form>

          {error && <p className="error">{error}</p>}

          {weather && (
            <div className="weather">
              <div className="location">
                {weather.name}, {getCountryName(weather.sys?.country)}
              </div>
              <div className="main">
                <img
                  src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
                  alt={weather.weather[0].description}
                />
                <div>
                  <div className="temp">{Math.round(weather.main.temp)}°C</div>
                  <div className="desc">{weather.weather[0].description}</div>
                </div>
              </div>

              <div className="details extended">
                <div>Feels: {Math.round(weather.main.feels_like)}°C</div>
                <div>Humidity: {weather.main.humidity}%</div>
                <div>Wind: {Math.round(weather.wind.speed)} m/s</div>
                <div>Pressure: {weather.main.pressure} hPa</div>
                <div>Visibility: {weather.visibility ? `${Math.round(weather.visibility/1000)} km` : '-'}</div>
                <div>Clouds: {weather.clouds?.all ?? '-'}%</div>
                <div>Coords: {weather.coord?.lat?.toFixed(2)}, {weather.coord?.lon?.toFixed(2)}</div>
                {extra && (
                  <>
                    <div>Sunrise: {formatTime(extra.sunrise, extra.timezone_offset)}</div>
                    <div>Sunset: {formatTime(extra.sunset, extra.timezone_offset)}</div>
                    <div className={`uvi ${uviClass(extra.uvi)}`}>UVI: {extra.uvi ?? '-'}</div>
                  </>
                )}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
    </div>
  )
}

export default App
