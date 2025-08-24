// Open-Meteo API Response Interfaces
export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  elevation: number;
  current?: CurrentWeather;
  hourly?: HourlyWeather;
  daily?: DailyWeather;
  hourly_units?: WeatherUnits;
  daily_units?: WeatherUnits;
}

export interface CurrentWeather {
  time: string;
  interval: number;
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  is_day: number;
  precipitation: number;
  rain: number;
  showers: number;
  snowfall: number;
  weather_code: number;
  cloud_cover: number;
  pressure_msl: number;
  surface_pressure: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  wind_gusts_10m: number;
}

export interface HourlyWeather {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  dew_point_2m: number[];
  apparent_temperature: number[];
  precipitation_probability: number[];
  precipitation: number[];
  rain: number[];
  showers: number[];
  snowfall: number[];
  snow_depth: number[];
  weather_code: number[];
  pressure_msl: number[];
  surface_pressure: number[];
  cloud_cover: number[];
  cloud_cover_low: number[];
  cloud_cover_mid: number[];
  cloud_cover_high: number[];
  visibility: number[];
  evapotranspiration: number[];
  et0_fao_evapotranspiration: number[];
  vapour_pressure_deficit: number[];
  wind_speed_10m: number[];
  wind_speed_80m: number[];
  wind_speed_120m: number[];
  wind_speed_180m: number[];
  wind_direction_10m: number[];
  wind_direction_80m: number[];
  wind_direction_120m: number[];
  wind_direction_180m: number[];
  wind_gusts_10m: number[];
  temperature_80m: number[];
  temperature_120m: number[];
  temperature_180m: number[];
  soil_temperature_0cm: number[];
  soil_temperature_6cm: number[];
  soil_temperature_18cm: number[];
  soil_temperature_54cm: number[];
  soil_moisture_0_1cm: number[];
  soil_moisture_1_3cm: number[];
  soil_moisture_3_9cm: number[];
  soil_moisture_9_27cm: number[];
  soil_moisture_27_81cm: number[];
  uv_index: number[];
  uv_index_clear_sky: number[];
  is_day: number[];
  sunshine_duration: number[];
  shortwave_radiation: number[];
  direct_radiation: number[];
  diffuse_radiation: number[];
  direct_normal_irradiance: number[];
  global_tilted_irradiance: number[];
  terrestrial_radiation: number[];
}

export interface DailyWeather {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  apparent_temperature_max: number[];
  apparent_temperature_min: number[];
  sunrise: string[];
  sunset: string[];
  daylight_duration: number[];
  sunshine_duration: number[];
  uv_index_max: number[];
  uv_index_clear_sky_max: number[];
  precipitation_sum: number[];
  rain_sum: number[];
  showers_sum: number[];
  snowfall_sum: number[];
  precipitation_hours: number[];
  precipitation_probability_max: number[];
  wind_speed_10m_max: number[];
  wind_gusts_10m_max: number[];
  wind_direction_10m_dominant: number[];
  shortwave_radiation_sum: number[];
  et0_fao_evapotranspiration: number[];
}

export interface WeatherUnits {
  time?: string;
  interval?: string;
  temperature_2m?: string;
  relative_humidity_2m?: string;
  apparent_temperature?: string;
  is_day?: string;
  precipitation?: string;
  rain?: string;
  showers?: string;
  snowfall?: string;
  weather_code?: string;
  cloud_cover?: string;
  pressure_msl?: string;
  surface_pressure?: string;
  wind_speed_10m?: string;
  wind_direction_10m?: string;
  wind_gusts_10m?: string;
  temperature_2m_max?: string;
  temperature_2m_min?: string;
  apparent_temperature_max?: string;
  apparent_temperature_min?: string;
  sunrise?: string;
  sunset?: string;
  daylight_duration?: string;
  sunshine_duration?: string;
  uv_index_max?: string;
  precipitation_sum?: string;
  rain_sum?: string;
  showers_sum?: string;
  snowfall_sum?: string;
  precipitation_hours?: string;
  precipitation_probability_max?: string;
  wind_speed_10m_max?: string;
  wind_gusts_10m_max?: string;
  wind_direction_10m_dominant?: string;
  shortwave_radiation_sum?: string;
  et0_fao_evapotranspiration?: string;
}

// Weather Code Descriptions (WMO Weather interpretation codes)
export interface WeatherCodeDescription {
  code: number;
  description: string;
  icon: string;
}

export const WEATHER_CODES: { [key: number]: WeatherCodeDescription } = {
  0: { code: 0, description: 'Clear sky', icon: '☀️' },
  1: { code: 1, description: 'Mainly clear', icon: '🌤️' },
  2: { code: 2, description: 'Partly cloudy', icon: '⛅' },
  3: { code: 3, description: 'Overcast', icon: '☁️' },
  45: { code: 45, description: 'Fog', icon: '🌫️' },
  48: { code: 48, description: 'Depositing rime fog', icon: '🌫️' },
  51: { code: 51, description: 'Light drizzle', icon: '🌦️' },
  53: { code: 53, description: 'Moderate drizzle', icon: '🌦️' },
  55: { code: 55, description: 'Dense drizzle', icon: '🌦️' },
  56: { code: 56, description: 'Light freezing drizzle', icon: '🌨️' },
  57: { code: 57, description: 'Dense freezing drizzle', icon: '🌨️' },
  61: { code: 61, description: 'Slight rain', icon: '🌧️' },
  63: { code: 63, description: 'Moderate rain', icon: '🌧️' },
  65: { code: 65, description: 'Heavy rain', icon: '🌧️' },
  66: { code: 66, description: 'Light freezing rain', icon: '🌨️' },
  67: { code: 67, description: 'Heavy freezing rain', icon: '🌨️' },
  71: { code: 71, description: 'Slight snow fall', icon: '🌨️' },
  73: { code: 73, description: 'Moderate snow fall', icon: '❄️' },
  75: { code: 75, description: 'Heavy snow fall', icon: '❄️' },
  77: { code: 77, description: 'Snow grains', icon: '🌨️' },
  80: { code: 80, description: 'Slight rain showers', icon: '🌦️' },
  81: { code: 81, description: 'Moderate rain showers', icon: '🌦️' },
  82: { code: 82, description: 'Violent rain showers', icon: '⛈️' },
  85: { code: 85, description: 'Slight snow showers', icon: '🌨️' },
  86: { code: 86, description: 'Heavy snow showers', icon: '❄️' },
  95: { code: 95, description: 'Thunderstorm', icon: '⛈️' },
  96: { code: 96, description: 'Thunderstorm with slight hail', icon: '⛈️' },
  99: { code: 99, description: 'Thunderstorm with heavy hail', icon: '⛈️' }
};

// Location interface
export interface Location {
  latitude: number;
  longitude: number;
  name?: string;
  country?: string;
  timezone?: string;
}

// Weather parameters configuration
export interface WeatherParams {
  latitude: number;
  longitude: number;
  current?: string[];
  hourly?: string[];
  daily?: string[];
  timezone?: string;
  forecast_days?: number;
  past_days?: number;
  temperature_unit?: 'celsius' | 'fahrenheit';
  wind_speed_unit?: 'kmh' | 'ms' | 'mph' | 'kn';
  precipitation_unit?: 'mm' | 'inch';
  timeformat?: 'iso8601' | 'unixtime';
}
