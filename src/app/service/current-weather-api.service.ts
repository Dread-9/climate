import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { forkJoin } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CurrentWeatherApiService {
  private readonly OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
  private readonly GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

  constructor(private http: HttpClient) {}

  /**
   * ✅ API GRATUITA - Obtiene clima actual de cualquier ubicación
   * Sin API key requerida, 10,000 llamadas gratis por día
   */
  getCurrentWeatherNow(latitude: number, longitude: number): Observable<any> {
    const url = `${this.OPEN_METEO_URL}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&timezone=auto&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm`;
    
    return this.http.get(url).pipe(
      map((response: any) => {
        return {
          ubicacion: {
            latitud: response.latitude,
            longitud: response.longitude,
            elevacion: response.elevation,
            zona_horaria: response.timezone
          },
          clima_actual: {
            hora: response.current.time,
            temperatura: response.current.temperature_2m,
            sensacion_termica: response.current.apparent_temperature,
            humedad: response.current.relative_humidity_2m,
            precipitacion: response.current.precipitation,
            lluvia: response.current.rain,
            nieve: response.current.snowfall,
            codigo_clima: response.current.weather_code,
            nubosidad: response.current.cloud_cover,
            presion: response.current.pressure_msl,
            viento_velocidad: response.current.wind_speed_10m,
            viento_direccion: response.current.wind_direction_10m,
            rafagas: response.current.wind_gusts_10m,
            es_dia: response.current.is_day === 1
          },
          unidades: response.current_units,
          tiempo_generacion_ms: response.generationtime_ms
        };
      })
    );
  }

  /**
   * 🌍 Obtiene clima actual de múltiples ciudades importantes
   */
  getWeatherMultipleCities(): Observable<any[]> {
    const cities = [
      { name: 'Madrid, España', lat: 40.4168, lng: -3.7038 },
      { name: 'Barcelona, España', lat: 41.3874, lng: 2.1686 },
      { name: 'Ciudad de México', lat: 19.4326, lng: -99.1332 },
      { name: 'Buenos Aires, Argentina', lat: -34.6118, lng: -58.3960 },
      { name: 'Lima, Perú', lat: -12.0464, lng: -77.0428 },
      { name: 'Bogotá, Colombia', lat: 4.7110, lng: -74.0721 },
      { name: 'Santiago, Chile', lat: -33.4489, lng: -70.6693 },
      { name: 'Caracas, Venezuela', lat: 10.4806, lng: -66.9036 }
    ];

    const requests = cities.map(city => 
      this.getCurrentWeatherNow(city.lat, city.lng).pipe(
        map(weather => ({
          ciudad: city.name,
          ...weather
        }))
      )
    );

    // Ejecutar todas las peticiones en paralelo
    return new Observable(observer => {
      Promise.all(requests.map(req => req.toPromise()))
        .then(results => {
          observer.next(results);
          observer.complete();
        })
        .catch(error => observer.error(error));
    });
  }

  /**
   * 🔍 Buscar ciudad y obtener su clima actual
   */
  searchCityAndGetWeather(cityName: string): Observable<any> {
    return this.http.get(`${this.GEOCODING_URL}?name=${cityName}&count=1&language=es&format=json`).pipe(
      map((response: any) => {
        if (!response.results || response.results.length === 0) {
          throw new Error('Ciudad no encontrada');
        }
        
        const city = response.results[0];
        return {
          ciudad_encontrada: {
            nombre: city.name,
            pais: city.country,
            latitud: city.latitude,
            longitud: city.longitude,
            poblacion: city.population,
            zona_horaria: city.timezone
          }
        };
      })
    );
  }

  /**
   * 🗺️ Obtener nombre de la ciudad desde coordenadas (Reverse Geocoding)
   */
  getCityNameFromCoordinates(latitude: number, longitude: number): Observable<any> {
    // Usar sistema local de identificación por coordenadas (sin APIs externas)
    const locationInfo = this.identifyLocationByCoordinates(latitude, longitude);
    
    return of({
      ciudad_encontrada: {
        nombre: locationInfo.city,
        pais: locationInfo.country,
        latitud: latitude,
        longitud: longitude,
        poblacion: 0,
        zona_horaria: locationInfo.timezone
      }
    });
  }

  /**
   * 🌍 Obtener información de zona horaria y región desde Open-Meteo
   */
  getTimezoneAndRegionInfo(latitude: number, longitude: number): Observable<any> {
    const url = `${this.OPEN_METEO_URL}?latitude=${latitude}&longitude=${longitude}&current=weather_code&timezone=auto&forecast_days=1`;
    
    return this.http.get(url).pipe(
      map((response: any) => {
        return {
          zona_horaria: response.timezone,
          zona_horaria_abreviacion: response.timezone_abbreviation,
          latitud: response.latitude,
          longitud: response.longitude,
          elevacion: response.elevation
        };
      }),
      catchError((error) => {
        console.warn('Error al obtener información de zona horaria:', error);
        // Usar zona horaria estimada basada en coordenadas
        const estimatedTimezone = this.estimateTimezoneFromCoordinates(latitude, longitude);
        return of({
          zona_horaria: estimatedTimezone,
          zona_horaria_abreviacion: this.getTimezoneAbbreviation(estimatedTimezone),
          latitud: latitude,
          longitud: longitude,
          elevacion: 0
        });
      })
    );
  }

  /**
   * 🏙️ Obtener información completa de la ciudad (método híbrido)
   */
  getCompleteCityInfo(latitude: number, longitude: number): Observable<any> {
    // Combinar información local y Open-Meteo
    return forkJoin({
      local: this.getCityNameFromCoordinates(latitude, longitude),
      timezone: this.getTimezoneAndRegionInfo(latitude, longitude)
    }).pipe(
      map(({local, timezone}) => {
        const cityInfo = local.ciudad_encontrada;
        
        return {
          ciudad_encontrada: {
            nombre: cityInfo.nombre,
            pais: cityInfo.pais,
            latitud: latitude,
            longitud: longitude,
            poblacion: cityInfo.poblacion,
            zona_horaria: timezone.zona_horaria,
            zona_horaria_abreviacion: timezone.zona_horaria_abreviacion,
            elevacion: timezone.elevacion
          }
        };
      }),
      catchError((error) => {
        console.warn('Error en método híbrido, usando fallback básico:', error);
        
        // Usar fallback de región aproximada
        const locationInfo = this.identifyLocationByCoordinates(latitude, longitude);
        
        return of({
          ciudad_encontrada: {
            nombre: locationInfo.city,
            pais: locationInfo.country,
            latitud: latitude,
            longitud: longitude,
            poblacion: 0,
            zona_horaria: locationInfo.timezone,
            zona_horaria_abreviacion: this.getTimezoneAbbreviation(locationInfo.timezone),
            elevacion: 0
          }
        });
      })
    );
  }

  /**
   * 🗺️ Identificar ubicación usando solo coordenadas (sistema local robusto)
   */
  private identifyLocationByCoordinates(latitude: number, longitude: number): {city: string, country: string, timezone: string} {
    // Sistema de identificación por coordenadas sin APIs externas
    if (latitude >= -33.5 && latitude <= -33.0 && longitude >= -70.8 && longitude <= -70.5) {
      return { city: 'Santiago', country: 'Chile', timezone: 'America/Santiago' };
    } else if (latitude >= -34.0 && latitude <= -33.5 && longitude >= -58.5 && longitude <= -58.3) {
      return { city: 'Buenos Aires', country: 'Argentina', timezone: 'America/Argentina/Buenos_Aires' };
    } else if (latitude >= 19.0 && latitude <= 19.5 && longitude >= -99.2 && longitude <= -99.0) {
      return { city: 'Ciudad de México', country: 'México', timezone: 'America/Mexico_City' };
    } else if (latitude >= 40.3 && latitude <= 40.5 && longitude >= -3.8 && longitude <= -3.6) {
      return { city: 'Madrid', country: 'España', timezone: 'Europe/Madrid' };
    } else if (latitude >= 40.7 && latitude <= 40.8 && longitude >= -74.0 && longitude <= -73.9) {
      return { city: 'Nueva York', country: 'Estados Unidos', timezone: 'America/New_York' };
    } else if (latitude >= 51.5 && latitude <= 51.6 && longitude >= -0.2 && longitude <= -0.1) {
      return { city: 'Londres', country: 'Reino Unido', timezone: 'Europe/London' };
    } else if (latitude >= 35.6 && latitude <= 35.8 && longitude >= 139.6 && longitude <= 139.8) {
      return { city: 'Tokio', country: 'Japón', timezone: 'Asia/Tokyo' };
    } else if (latitude >= -25.2 && latitude <= -25.0 && longitude >= 130.9 && longitude <= 131.1) {
      return { city: 'Alice Springs', country: 'Australia', timezone: 'Australia/Darwin' };
    } else if (latitude >= -12.5 && latitude <= -11.5 && longitude >= -77.5 && longitude <= -76.5) {
      return { city: 'Lima', country: 'Perú', timezone: 'America/Lima' };
    } else if (latitude >= 4.5 && latitude <= 5.0 && longitude >= -74.5 && longitude <= -73.5) {
      return { city: 'Bogotá', country: 'Colombia', timezone: 'America/Bogota' };
    } else if (latitude >= 10.0 && latitude <= 11.0 && longitude >= -67.0 && longitude <= -66.0) {
      return { city: 'Caracas', country: 'Venezuela', timezone: 'America/Caracas' };
    } else if (latitude >= 41.3 && latitude <= 41.5 && longitude >= 2.0 && longitude <= 2.3) {
      return { city: 'Barcelona', country: 'España', timezone: 'Europe/Madrid' };
    } else if (latitude >= -23.5 && latitude <= -23.0 && longitude >= -46.8 && longitude <= -46.5) {
      return { city: 'São Paulo', country: 'Brasil', timezone: 'America/Sao_Paulo' };
    } else if (latitude >= -33.9 && latitude <= -33.8 && longitude >= 151.1 && longitude <= 151.3) {
      return { city: 'Sídney', country: 'Australia', timezone: 'Australia/Sydney' };
    } else if (latitude >= 43.6 && latitude <= 43.8 && longitude >= -79.5 && longitude <= -79.3) {
      return { city: 'Toronto', country: 'Canadá', timezone: 'America/Toronto' };
    } else if (latitude >= 55.7 && latitude <= 55.8 && longitude >= 12.5 && longitude <= 12.6) {
      return { city: 'Copenhague', country: 'Dinamarca', timezone: 'Europe/Copenhagen' };
    } else if (latitude >= 52.5 && latitude <= 52.6 && longitude >= 13.3 && longitude <= 13.5) {
      return { city: 'Berlín', country: 'Alemania', timezone: 'Europe/Berlin' };
    } else if (latitude >= 48.8 && latitude <= 48.9 && longitude >= 2.3 && longitude <= 2.4) {
      return { city: 'París', country: 'Francia', timezone: 'Europe/Paris' };
    } else if (latitude >= 41.9 && latitude <= 42.0 && longitude >= 12.4 && longitude <= 12.5) {
      return { city: 'Roma', country: 'Italia', timezone: 'Europe/Rome' };
    } else if (latitude >= 59.3 && latitude <= 59.4 && longitude >= 18.0 && longitude <= 18.1) {
      return { city: 'Estocolmo', country: 'Suecia', timezone: 'Europe/Stockholm' };
    } else if (latitude >= 60.1 && latitude <= 60.2 && longitude >= 24.9 && longitude <= 25.0) {
      return { city: 'Helsinki', country: 'Finlandia', timezone: 'Europe/Helsinki' };
    } else if (latitude >= 59.9 && latitude <= 60.0 && longitude >= 30.2 && longitude <= 30.4) {
      return { city: 'San Petersburgo', country: 'Rusia', timezone: 'Europe/Moscow' };
    } else if (latitude >= 55.7 && latitude <= 55.8 && longitude >= 37.5 && longitude <= 37.7) {
      return { city: 'Moscú', country: 'Rusia', timezone: 'Europe/Moscow' };
    } else if (latitude >= 39.9 && latitude <= 40.0 && longitude >= 116.3 && longitude <= 116.5) {
      return { city: 'Pekín', country: 'China', timezone: 'Asia/Shanghai' };
    } else if (latitude >= 22.3 && latitude <= 22.4 && longitude >= 114.1 && longitude <= 114.2) {
      return { city: 'Hong Kong', country: 'China', timezone: 'Asia/Hong_Kong' };
    } else if (latitude >= 1.3 && latitude <= 1.4 && longitude >= 103.8 && longitude <= 104.0) {
      return { city: 'Singapur', country: 'Singapur', timezone: 'Asia/Singapore' };
    } else if (latitude >= 28.6 && latitude <= 28.7 && longitude >= 77.1 && longitude <= 77.3) {
      return { city: 'Nueva Delhi', country: 'India', timezone: 'Asia/Kolkata' };
    } else if (latitude >= 19.0 && latitude <= 19.1 && longitude >= 72.8 && longitude <= 73.0) {
      return { city: 'Mumbai', country: 'India', timezone: 'Asia/Kolkata' };
    } else if (latitude >= 25.2 && latitude <= 25.3 && longitude >= 55.2 && longitude <= 55.4) {
      return { city: 'Dubái', country: 'Emiratos Árabes Unidos', timezone: 'Asia/Dubai' };
    } else if (latitude >= 30.0 && latitude <= 30.1 && longitude >= 31.2 && longitude <= 31.4) {
      return { city: 'El Cairo', country: 'Egipto', timezone: 'Africa/Cairo' };
    } else if (latitude >= -26.2 && latitude <= -26.1 && longitude >= 28.0 && longitude <= 28.2) {
      return { city: 'Johannesburgo', country: 'Sudáfrica', timezone: 'Africa/Johannesburg' };
    } else if (latitude >= 6.5 && latitude <= 6.6 && longitude >= 3.3 && longitude <= 3.5) {
      return { city: 'Lagos', country: 'Nigeria', timezone: 'Africa/Lagos' };
    } else if (latitude >= -1.2 && latitude <= -1.1 && longitude >= 36.8 && longitude <= 37.0) {
      return { city: 'Nairobi', country: 'Kenia', timezone: 'Africa/Nairobi' };
    } else {
      // Si no coincide con ninguna región conocida, usar coordenadas formateadas
      const hemisphereNS = latitude >= 0 ? 'N' : 'S';
      const hemisphereEW = longitude >= 0 ? 'E' : 'O';
      return { 
        city: `Coordenadas ${Math.abs(latitude).toFixed(2)}°${hemisphereNS}, ${Math.abs(longitude).toFixed(2)}°${hemisphereEW}`, 
        country: 'Ubicación actual', 
        timezone: this.estimateTimezoneFromCoordinates(latitude, longitude) 
      };
    }
  }

  /**
   * 🕐 Estimar zona horaria basada en coordenadas
   */
  private estimateTimezoneFromCoordinates(latitude: number, longitude: number): string {
    // Estimación aproximada de zona horaria basada en longitud
    if (longitude >= -180 && longitude < -120) return 'America/Los_Angeles';
    if (longitude >= -120 && longitude < -60) return 'America/New_York';
    if (longitude >= -60 && longitude < 0) return 'Europe/London';
    if (longitude >= 0 && longitude < 60) return 'Europe/Berlin';
    if (longitude >= 60 && longitude < 120) return 'Asia/Shanghai';
    if (longitude >= 120 && longitude < 180) return 'Asia/Tokyo';
    return 'UTC';
  }

  /**
   * 🕐 Obtener abreviatura de zona horaria
   */
  private getTimezoneAbbreviation(timezone: string): string {
    const abbreviations: {[key: string]: string} = {
      'America/Santiago': 'CLT',
      'America/Argentina/Buenos_Aires': 'ART',
      'America/Mexico_City': 'CST',
      'Europe/Madrid': 'CET',
      'America/New_York': 'EST',
      'Europe/London': 'GMT',
      'Asia/Tokyo': 'JST',
      'Australia/Darwin': 'ACST',
      'America/Lima': 'PET',
      'America/Bogota': 'COT',
      'America/Caracas': 'VET',
      'America/Sao_Paulo': 'BRT',
      'Australia/Sydney': 'AEST',
      'America/Toronto': 'EST',
      'Europe/Copenhagen': 'CET',
      'Europe/Berlin': 'CET',
      'Europe/Paris': 'CET',
      'Europe/Rome': 'CET',
      'Europe/Stockholm': 'CET',
      'Europe/Helsinki': 'EET',
      'Europe/Moscow': 'MSK',
      'Asia/Shanghai': 'CST',
      'Asia/Hong_Kong': 'HKT',
      'Asia/Singapore': 'SGT',
      'Asia/Kolkata': 'IST',
      'Asia/Dubai': 'GST',
      'Africa/Cairo': 'EET',
      'Africa/Johannesburg': 'SAST',
      'Africa/Lagos': 'WAT',
      'Africa/Nairobi': 'EAT'
    };
    return abbreviations[timezone] || 'UTC';
  }

  /**
   * 🧪 Método de prueba para verificar la funcionalidad de geocodificación
   */
  testReverseGeocoding(latitude: number, longitude: number): Observable<any> {
    console.log('🧪 Probando identificación de ubicación para:', latitude, longitude);
    
    return this.getCompleteCityInfo(latitude, longitude).pipe(
      map((result) => {
        console.log('✅ Resultado de la identificación de ubicación:', result);
        return result;
      }),
      catchError((error) => {
        console.error('❌ Error en identificación de ubicación:', error);
        throw error;
      })
    );
  }

  /**
   * 🌤️ Obtener clima completo con información de ubicación
   */
  getCompleteWeatherWithLocation(latitude: number, longitude: number): Observable<any> {
    return forkJoin({
      weather: this.getCurrentWeatherNow(latitude, longitude),
      location: this.getCompleteCityInfo(latitude, longitude)
    }).pipe(
      map(({weather, location}) => {
        return {
          ...weather,
          ubicacion_identificada: location.ciudad_encontrada
        };
      }),
      catchError((error) => {
        console.error('Error al obtener clima completo:', error);
        throw error;
      })
    );
  }

  /**
   * 📊 Obtiene datos meteorológicos en tiempo real con más detalles
   */
  getDetailedCurrentWeather(latitude: number, longitude: number): Observable<any> {
    const url = `${this.OPEN_METEO_URL}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=1`;
    
    return this.http.get(url).pipe(
      map((response: any) => {
        return {
          datos_actuales: {
            ubicacion: `${response.latitude}, ${response.longitude}`,
            elevacion_metros: response.elevation,
            zona_horaria: response.timezone,
            hora_actual: response.current.time,
            
            // Temperatura
            temperatura_celsius: response.current.temperature_2m,
            sensacion_termica: response.current.apparent_temperature,
            
            // Humedad y precipitación
            humedad_porcentaje: response.current.relative_humidity_2m,
            precipitacion_mm: response.current.precipitation,
            lluvia_mm: response.current.rain,
            chubascos_mm: response.current.showers,
            nieve_mm: response.current.snowfall,
            
            // Viento
            viento_kmh: response.current.wind_speed_10m,
            viento_direccion_grados: response.current.wind_direction_10m,
            rafagas_kmh: response.current.wind_gusts_10m,
            
            // Presión y nubosidad
            presion_hpa: response.current.pressure_msl,
            presion_superficie_hpa: response.current.surface_pressure,
            nubosidad_total_porcentaje: response.current.cloud_cover,
            nubes_bajas_porcentaje: response.current.cloud_cover_low,
            nubes_medias_porcentaje: response.current.cloud_cover_mid,
            nubes_altas_porcentaje: response.current.cloud_cover_high,
            
            // Otros
            codigo_meteorologico_wmo: response.current.weather_code,
            es_de_dia: response.current.is_day === 1,
            
            // Pronóstico hoy
            temperatura_maxima_hoy: response.daily?.temperature_2m_max?.[0],
            temperatura_minima_hoy: response.daily?.temperature_2m_min?.[0],
            
            // Metadata
            tiempo_generacion_ms: response.generationtime_ms,
            llamada_api_gratuita: true,
            fuente: 'Open-Meteo API',
            url_utilizada: url
          }
        };
      })
    );
  }

  /**
   * 🌡️ URLs directas que puedes usar en cualquier aplicación
   */
  getDirectApiUrls(): { descripcion: string, url: string }[] {
    return [
      {
        descripcion: 'Clima actual Madrid',
        url: 'https://api.open-meteo.com/v1/forecast?latitude=40.4168&longitude=-3.7038&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto'
      },
      {
        descripcion: 'Clima actual + pronóstico 3 días',
        url: 'https://api.open-meteo.com/v1/forecast?latitude=40.4168&longitude=-3.7038&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=3'
      },
      {
        descripcion: 'Datos meteorológicos completos',
        url: 'https://api.open-meteo.com/v1/forecast?latitude=40.4168&longitude=-3.7038&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m&timezone=auto'
      }
    ];
  }

  /**
   * 📋 Información sobre la API gratuita
   */
  getApiInfo(): any {
    return {
      nombre: 'Open-Meteo Weather API',
      costo: 'Completamente GRATUITA',
      api_key_requerida: false,
      limite_diario: '10,000 llamadas por IP',
      actualizacion: 'Cada 15 minutos',
      cobertura: 'Mundial',
      pronostico_maximo: '16 días',
      datos_historicos: 'Disponibles desde 1940',
      modelos_meteorologicos: [
        'ECMWF IFS',
        'GFS NOAA',
        'DWD ICON',
        'Météo-France ARPEGE',
        'UK Met Office'
      ],
      ventajas: [
        '✅ Sin registro requerido',
        '✅ Sin API key',
        '✅ Sin límites de tarjeta de crédito',
        '✅ Datos en tiempo real',
        '✅ Alta precisión',
        '✅ Múltiples unidades de medida',
        '✅ Soporte para CORS',
        '✅ Documentación completa'
      ],
      url_documentacion: 'https://open-meteo.com/en/docs',
      ejemplo_respuesta: {
        latitude: 40.4168,
        longitude: -3.7038,
        current: {
          time: '2025-01-08T15:00',
          temperature_2m: 12.5,
          relative_humidity_2m: 65,
          weather_code: 2
        }
      }
    };
  }
}
