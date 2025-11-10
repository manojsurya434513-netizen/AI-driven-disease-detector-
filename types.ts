
export interface Condition {
  name: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
}

export interface Diagnosis {
  possibleConditions: Condition[];
  recommendedSpecialist: string;
  disclaimer: string;
}

export interface Specialist {
  title: string;
  uri: string;
  placeId?: string; // Google Place ID
}

export interface GeolocationCoordinates {
    latitude: number;
    longitude: number;
}
