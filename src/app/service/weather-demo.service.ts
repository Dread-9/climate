import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class WeatherDemoService {
  constructor(private http: HttpClient) {}

  /**
   * Ejemplo de URL de la API de Open-Meteo para obtener clima actual
   * Esta es la URL exacta que puedes usar en cualquier aplicación
   */
  getCurrentWeatherExample(latitude: number, longitude: number): string {
    const baseUrl = 'https://api.open-meteo.com/v1/forecast';
    const params = [
      `latitude=${latitude}`,
      `longitude=${longitude}`,
      `current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m`,
      `timezone=auto`,
      `temperature_unit=celsius`,
      `wind_speed_unit=kmh`,
      `precipitation_unit=mm`
    ].join('&');
    
    return `${baseUrl}?${params}`;
  }

  /**
   * Ejemplo de URL para pronóstico de 7 días
   */
  getForecastExample(latitude: number, longitude: number): string {
    const baseUrl = 'https://api.open-meteo.com/v1/forecast';
    const params = [
      `latitude=${latitude}`,
      `longitude=${longitude}`,
      `current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m`,
      `hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m`,
      `daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,wind_speed_10m_max`,
      `timezone=auto`,
      `forecast_days=7`
    ].join('&');
    
    return `${baseUrl}?${params}`;
  }

  /**
   * Ejemplo directo de llamada a la API
   */
  getWeatherDirect(latitude: number, longitude: number): Observable<any> {
    const url = this.getCurrentWeatherExample(latitude, longitude);
    return this.http.get(url);
  }

  /**
   * URLs de ejemplo para diferentes ubicaciones
   */
  getExampleUrls(): { location: string, url: string }[] {
    return [
      {
        location: 'Madrid, España',
        url: this.getCurrentWeatherExample(40.4168, -3.7038)
      },
      {
        location: 'Barcelona, España',
        url: this.getCurrentWeatherExample(41.3874, 2.1686)
      },
      {
        location: 'Ciudad de México, México',
        url: this.getCurrentWeatherExample(19.4326, -99.1332)
      },
      {
        location: 'Buenos Aires, Argentina',
        url: this.getCurrentWeatherExample(-34.6118, -58.3960)
      },
      {
        location: 'Lima, Perú',
        url: this.getCurrentWeatherExample(-12.0464, -77.0428)
      }
    ];
  }

  /**
   * Ejemplo de respuesta JSON que devuelve la API
   */
  getExampleResponse(): any {
    return {
      "latitude": 40.4168,
      "longitude": -3.7038,
      "generationtime_ms": 2.2119,
      "utc_offset_seconds": 3600,
      "timezone": "Europe/Madrid",
      "timezone_abbreviation": "CET",
      "elevation": 44.812,
      "current_units": {
        "time": "iso8601",
        "interval": "seconds",
        "temperature_2m": "°C",
        "relative_humidity_2m": "%",
        "apparent_temperature": "°C",
        "is_day": "",
        "precipitation": "mm",
        "rain": "mm",
        "showers": "mm",
        "snowfall": "mm",
        "weather_code": "wmo code",
        "cloud_cover": "%",
        "pressure_msl": "hPa",
        "surface_pressure": "hPa",
        "wind_speed_10m": "km/h",
        "wind_direction_10m": "°",
        "wind_gusts_10m": "km/h"
      },
      "current": {
        "time": "2025-01-08T15:00",
        "interval": 900,
        "temperature_2m": 12.5,
        "relative_humidity_2m": 65,
        "apparent_temperature": 11.2,
        "is_day": 1,
        "precipitation": 0.0,
        "rain": 0.0,
        "showers": 0.0,
        "snowfall": 0.0,
        "weather_code": 2,
        "cloud_cover": 75,
        "pressure_msl": 1015.2,
        "surface_pressure": 1010.8,
        "wind_speed_10m": 8.5,
        "wind_direction_10m": 225,
        "wind_gusts_10m": 15.2
      }
    };
  }

  /**
   * Códigos de clima WMO con sus descripciones
   */
  getWeatherCodes(): { [key: number]: { description: string, icon: string } } {
    return {
      0: { description: 'Cielo despejado', icon: '☀️' },
      1: { description: 'Principalmente despejado', icon: '🌤️' },
      2: { description: 'Parcialmente nublado', icon: '⛅' },
      3: { description: 'Nublado', icon: '☁️' },
      45: { description: 'Niebla', icon: '🌫️' },
      48: { description: 'Niebla con escarcha', icon: '🌫️' },
      51: { description: 'Llovizna ligera', icon: '🌦️' },
      53: { description: 'Llovizna moderada', icon: '🌦️' },
      55: { description: 'Llovizna densa', icon: '🌦️' },
      56: { description: 'Llovizna helada ligera', icon: '🌨️' },
      57: { description: 'Llovizna helada densa', icon: '🌨️' },
      61: { description: 'Lluvia ligera', icon: '🌧️' },
      63: { description: 'Lluvia moderada', icon: '🌧️' },
      65: { description: 'Lluvia fuerte', icon: '🌧️' },
      66: { description: 'Lluvia helada ligera', icon: '🌨️' },
      67: { description: 'Lluvia helada fuerte', icon: '🌨️' },
      71: { description: 'Nevada ligera', icon: '🌨️' },
      73: { description: 'Nevada moderada', icon: '❄️' },
      75: { description: 'Nevada fuerte', icon: '❄️' },
      77: { description: 'Granizo de nieve', icon: '🌨️' },
      80: { description: 'Chubascos ligeros', icon: '🌦️' },
      81: { description: 'Chubascos moderados', icon: '🌦️' },
      82: { description: 'Chubascos violentos', icon: '⛈️' },
      85: { description: 'Chubascos de nieve ligeros', icon: '🌨️' },
      86: { description: 'Chubascos de nieve fuertes', icon: '❄️' },
      95: { description: 'Tormenta', icon: '⛈️' },
      96: { description: 'Tormenta con granizo ligero', icon: '⛈️' },
      99: { description: 'Tormenta con granizo fuerte', icon: '⛈️' }
    };
  }

}
