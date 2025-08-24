import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { 
  OpenMeteoResponse, 
  Location, 
  WeatherParams, 
  WEATHER_CODES,
  WeatherCodeDescription
} from './weather.models';

@Injectable({
  providedIn: 'root'
})
export class WeatherService {
  private readonly BASE_URL = 'https://api.open-meteo.com/v1/forecast';
  private readonly GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
  
  // Default weather parameters
  private readonly DEFAULT_CURRENT_PARAMS = [
    'temperature_2m',
    'relative_humidity_2m',
    'apparent_temperature',
    'is_day',
    'precipitation',
    'rain',
    'showers',
    'snowfall',
    'weather_code',
    'cloud_cover',
    'pressure_msl',
    'surface_pressure',
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m'
  ];

  private readonly DEFAULT_HOURLY_PARAMS = [
    'temperature_2m',
    'relative_humidity_2m',
    'dew_point_2m',
    'apparent_temperature',
    'precipitation_probability',
    'precipitation',
    'rain',
    'showers',
    'snowfall',
    'weather_code',
    'pressure_msl',
    'cloud_cover',
    'visibility',
    'wind_speed_10m',
    'wind_direction_10m',
    'wind_gusts_10m',
    'uv_index',
    'is_day'
  ];

  private readonly DEFAULT_DAILY_PARAMS = [
    'weather_code',
    'temperature_2m_max',
    'temperature_2m_min',
    'apparent_temperature_max',
    'apparent_temperature_min',
    'sunrise',
    'sunset',
    'daylight_duration',
    'sunshine_duration',
    'uv_index_max',
    'precipitation_sum',
    'rain_sum',
    'showers_sum',
    'snowfall_sum',
    'precipitation_hours',
    'precipitation_probability_max',
    'wind_speed_10m_max',
    'wind_gusts_10m_max',
    'wind_direction_10m_dominant'
  ];

  // BehaviorSubjects for reactive data
  private currentLocationSubject = new BehaviorSubject<Location | null>(null);
  private currentWeatherSubject = new BehaviorSubject<OpenMeteoResponse | null>(null);
  private isLoadingSubject = new BehaviorSubject<boolean>(false);

  // Public observables
  public currentLocation$ = this.currentLocationSubject.asObservable();
  public currentWeather$ = this.currentWeatherSubject.asObservable();
  public isLoading$ = this.isLoadingSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Get current weather for specified coordinates
   */
  getCurrentWeather(latitude: number, longitude: number, timezone?: string): Observable<OpenMeteoResponse> {
    this.isLoadingSubject.next(true);
    
    const params: WeatherParams = {
      latitude,
      longitude,
      current: this.DEFAULT_CURRENT_PARAMS,
      timezone: timezone || 'auto',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      precipitation_unit: 'mm'
    };

    return this.makeWeatherRequest(params).pipe(
      tap(response => {
        this.currentWeatherSubject.next(response);
        this.isLoadingSubject.next(false);
      }),
      catchError(error => {
        this.isLoadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get weather forecast for specified coordinates
   */
  getWeatherForecast(
    latitude: number, 
    longitude: number, 
    forecastDays: number = 7,
    timezone?: string
  ): Observable<OpenMeteoResponse> {
    this.isLoadingSubject.next(true);
    
    const params: WeatherParams = {
      latitude,
      longitude,
      current: this.DEFAULT_CURRENT_PARAMS,
      hourly: this.DEFAULT_HOURLY_PARAMS,
      daily: this.DEFAULT_DAILY_PARAMS,
      timezone: timezone || 'auto',
      forecast_days: Math.min(forecastDays, 16), // Open-Meteo max is 16 days
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      precipitation_unit: 'mm'
    };

    return this.makeWeatherRequest(params).pipe(
      tap(response => {
        this.currentWeatherSubject.next(response);
        this.isLoadingSubject.next(false);
      }),
      catchError(error => {
        this.isLoadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get historical weather data
   */
  getHistoricalWeather(
    latitude: number,
    longitude: number,
    startDate: string,
    endDate: string,
    timezone?: string
  ): Observable<OpenMeteoResponse> {
    this.isLoadingSubject.next(true);
    
    let params = new HttpParams()
      .set('latitude', latitude.toString())
      .set('longitude', longitude.toString())
      .set('start_date', startDate)
      .set('end_date', endDate)
      .set('hourly', this.DEFAULT_HOURLY_PARAMS.join(','))
      .set('daily', this.DEFAULT_DAILY_PARAMS.join(','))
      .set('timezone', timezone || 'auto')
      .set('temperature_unit', 'celsius')
      .set('wind_speed_unit', 'kmh')
      .set('precipitation_unit', 'mm');

    return this.http.get<OpenMeteoResponse>('https://archive-api.open-meteo.com/v1/archive', { params }).pipe(
      tap(() => this.isLoadingSubject.next(false)),
      catchError(error => {
        this.isLoadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * Search for locations by name
   */
  searchLocations(query: string): Observable<Location[]> {
    if (!query || query.length < 2) {
      return throwError(() => new Error('Query must be at least 2 characters long'));
    }

    const params = new HttpParams()
      .set('name', query)
      .set('count', '10')
      .set('language', 'en')
      .set('format', 'json');

    return this.http.get<any>(this.GEOCODING_URL, { params }).pipe(
      map(response => {
        if (!response.results) {
          return [];
        }
        return response.results.map((result: any) => ({
          latitude: result.latitude,
          longitude: result.longitude,
          name: result.name,
          country: result.country,
          timezone: result.timezone
        }));
      }),
      catchError(error => {
        console.error('Error searching locations:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Get weather description and icon from weather code
   */
  getWeatherDescription(weatherCode: number): WeatherCodeDescription {
    return WEATHER_CODES[weatherCode] || {
      code: weatherCode,
      description: 'Unknown',
      icon: '❓'
    };
  }

  /**
   * Get user's current location using Geolocation API
   */
  getCurrentLocation(): Promise<Location> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: Location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          this.currentLocationSubject.next(location);
          resolve(location);
        },
        (error) => {
          let errorMessage = 'Unable to get location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out';
              break;
          }
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  }

  /**
   * Set current location manually
   */
  setCurrentLocation(location: Location): void {
    this.currentLocationSubject.next(location);
  }

  /**
   * Get current location from BehaviorSubject
   */
  getCurrentLocationValue(): Location | null {
    return this.currentLocationSubject.value;
  }

  /**
   * Convert wind direction degrees to compass direction
   */
  getWindDirection(degrees: number): string {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  }

  /**
   * Convert temperature between Celsius and Fahrenheit
   */
  convertTemperature(temp: number, fromUnit: 'celsius' | 'fahrenheit', toUnit: 'celsius' | 'fahrenheit'): number {
    if (fromUnit === toUnit) return temp;
    
    if (fromUnit === 'celsius' && toUnit === 'fahrenheit') {
      return (temp * 9/5) + 32;
    } else {
      return (temp - 32) * 5/9;
    }
  }

  /**
   * Format date for API requests
   */
  formatDateForAPI(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  /**
   * Private method to make weather API requests
   */
  private makeWeatherRequest(weatherParams: WeatherParams): Observable<OpenMeteoResponse> {
    let params = new HttpParams()
      .set('latitude', weatherParams.latitude.toString())
      .set('longitude', weatherParams.longitude.toString());

    if (weatherParams.current && weatherParams.current.length > 0) {
      params = params.set('current', weatherParams.current.join(','));
    }

    if (weatherParams.hourly && weatherParams.hourly.length > 0) {
      params = params.set('hourly', weatherParams.hourly.join(','));
    }

    if (weatherParams.daily && weatherParams.daily.length > 0) {
      params = params.set('daily', weatherParams.daily.join(','));
    }

    if (weatherParams.timezone) {
      params = params.set('timezone', weatherParams.timezone);
    }

    if (weatherParams.forecast_days) {
      params = params.set('forecast_days', weatherParams.forecast_days.toString());
    }

    if (weatherParams.past_days) {
      params = params.set('past_days', weatherParams.past_days.toString());
    }

    if (weatherParams.temperature_unit) {
      params = params.set('temperature_unit', weatherParams.temperature_unit);
    }

    if (weatherParams.wind_speed_unit) {
      params = params.set('wind_speed_unit', weatherParams.wind_speed_unit);
    }

    if (weatherParams.precipitation_unit) {
      params = params.set('precipitation_unit', weatherParams.precipitation_unit);
    }

    if (weatherParams.timeformat) {
      params = params.set('timeformat', weatherParams.timeformat);
    }

    return this.http.get<OpenMeteoResponse>(this.BASE_URL, { params }).pipe(
      catchError(error => {
        console.error('Weather API Error:', error);
        return throwError(() => error);
      })
    );
  }
}
