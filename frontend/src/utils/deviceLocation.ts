import * as Location from 'expo-location';

export type DeviceLocation = {
  city: string;
  state: string;
};

export async function getDeviceLocation(): Promise<DeviceLocation> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error(
      'Location permission was denied. Please enable location access in your device settings.',
    );
  }

  let position = await Location.getLastKnownPositionAsync();
  if (!position) {
    position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  }

  const places = await Location.reverseGeocodeAsync({
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  });

  const place = places[0];
  const city = (
    place?.city ??
    place?.subregion ??
    place?.district ??
    place?.name ??
    ''
  ).trim();
  const state = (place?.region ?? place?.country ?? '').trim();

  if (!city) {
    throw new Error('Could not detect your city. Please select it manually.');
  }

  return { city, state: state || city };
}
