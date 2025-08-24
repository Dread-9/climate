import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Location } from './weather.models';

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  private readonly STORAGE_KEY = 'weather_app_locations';
  private readonly CURRENT_LOCATION_KEY = 'weather_app_current_location';
  
  private savedLocationsSubject = new BehaviorSubject<Location[]>([]);
  private currentLocationSubject = new BehaviorSubject<Location | null>(null);
  
  public savedLocations$ = this.savedLocationsSubject.asObservable();
  public currentLocation$ = this.currentLocationSubject.asObservable();

  constructor() {
    this.loadSavedLocations();
    this.loadCurrentLocation();
  }

  /**
   * Get current position using device GPS
   */
  getCurrentPosition(): Promise<Location> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes cache
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: Location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            name: 'Current Location'
          };
          this.setCurrentLocation(location);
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
        options
      );
    });
  }

  /**
   * Set current location
   */
  setCurrentLocation(location: Location): void {
    this.currentLocationSubject.next(location);
    this.saveCurrentLocation(location);
  }

  /**
   * Get current location value
   */
  getCurrentLocationValue(): Location | null {
    return this.currentLocationSubject.value;
  }

  /**
   * Save location to favorites
   */
  saveLocation(location: Location): void {
    const currentLocations = this.savedLocationsSubject.value;
    
    // Check if location already exists
    const exists = currentLocations.some(loc => 
      Math.abs(loc.latitude - location.latitude) < 0.001 && 
      Math.abs(loc.longitude - location.longitude) < 0.001
    );

    if (!exists) {
      const updatedLocations = [...currentLocations, location];
      this.savedLocationsSubject.next(updatedLocations);
      this.saveTostorage(updatedLocations);
    }
  }

  /**
   * Remove location from favorites
   */
  removeLocation(location: Location): void {
    const currentLocations = this.savedLocationsSubject.value;
    const updatedLocations = currentLocations.filter(loc => 
      !(Math.abs(loc.latitude - location.latitude) < 0.001 && 
        Math.abs(loc.longitude - location.longitude) < 0.001)
    );
    
    this.savedLocationsSubject.next(updatedLocations);
    this.saveTostorage(updatedLocations);
  }

  /**
   * Get all saved locations
   */
  getSavedLocations(): Location[] {
    return this.savedLocationsSubject.value;
  }

  /**
   * Clear all saved locations
   */
  clearSavedLocations(): void {
    this.savedLocationsSubject.next([]);
    localStorage.removeItem(this.STORAGE_KEY);
  }

  /**
   * Check if location is saved
   */
  isLocationSaved(location: Location): boolean {
    const savedLocations = this.savedLocationsSubject.value;
    return savedLocations.some(loc => 
      Math.abs(loc.latitude - location.latitude) < 0.001 && 
      Math.abs(loc.longitude - location.longitude) < 0.001
    );
  }

  /**
   * Get distance between two locations in kilometers
   */
  getDistance(loc1: Location, loc2: Location): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(loc2.latitude - loc1.latitude);
    const dLon = this.toRadians(loc2.longitude - loc1.longitude);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(loc1.latitude)) * Math.cos(this.toRadians(loc2.latitude)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Format coordinates for display
   */
  formatCoordinates(location: Location): string {
    const latDir = location.latitude >= 0 ? 'N' : 'S';
    const lonDir = location.longitude >= 0 ? 'E' : 'W';
    
    const lat = Math.abs(location.latitude).toFixed(4);
    const lon = Math.abs(location.longitude).toFixed(4);
    
    return `${lat}°${latDir}, ${lon}°${lonDir}`;
  }

  /**
   * Check if geolocation is available
   */
  isGeolocationAvailable(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Request location permission
   */
  async requestLocationPermission(): Promise<boolean> {
    if (!this.isGeolocationAvailable()) {
      return false;
    }

    try {
      const permission = await navigator.permissions.query({ name: 'geolocation' });
      
      if (permission.state === 'granted') {
        return true;
      } else if (permission.state === 'prompt') {
        // Try to get location to trigger permission prompt
        await this.getCurrentPosition();
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.warn('Permission API not supported, trying direct geolocation');
      try {
        await this.getCurrentPosition();
        return true;
      } catch {
        return false;
      }
    }
  }

  /**
   * Private methods
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private loadSavedLocations(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) {
        const locations = JSON.parse(saved) as Location[];
        this.savedLocationsSubject.next(locations);
      }
    } catch (error) {
      console.error('Error loading saved locations:', error);
    }
  }

  private loadCurrentLocation(): void {
    try {
      const saved = localStorage.getItem(this.CURRENT_LOCATION_KEY);
      if (saved) {
        const location = JSON.parse(saved) as Location;
        this.currentLocationSubject.next(location);
      }
    } catch (error) {
      console.error('Error loading current location:', error);
    }
  }

  private saveTostorage(locations: Location[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(locations));
    } catch (error) {
      console.error('Error saving locations to storage:', error);
    }
  }

  private saveCurrentLocation(location: Location): void {
    try {
      localStorage.setItem(this.CURRENT_LOCATION_KEY, JSON.stringify(location));
    } catch (error) {
      console.error('Error saving current location:', error);
    }
  }
}
