// GPS validation utility
export interface Coordinates {
  lat: number;
  lng: number;
}

// Mock campus location (you can change this to actual campus coordinates)
export const CAMPUS_LOCATION: Coordinates = {
  lat: 37.7749, // San Francisco (example)
  lng: -122.4194,
};

export const CAMPUS_RADIUS_METERS = 500; // 500 meters radius

// Calculate distance between two coordinates using Haversine formula
function getDistanceInMeters(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (coord1.lat * Math.PI) / 180;
  const φ2 = (coord2.lat * Math.PI) / 180;
  const Δφ = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const Δλ = ((coord2.lng - coord1.lng) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Get current location
export function getCurrentLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation not supported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  });
}

// Validate if location is within campus
export function validateLocation(userLocation: Coordinates): {
  valid: boolean;
  distance: number;
} {
  const distance = getDistanceInMeters(CAMPUS_LOCATION, userLocation);
  return {
    valid: distance <= CAMPUS_RADIUS_METERS,
    distance: Math.round(distance),
  };
}
