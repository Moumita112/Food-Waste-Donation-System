import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Alert,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  Circle,
  Heatmap,
  Region,
} from 'react-native-maps';
import * as Location from 'expo-location';
import { FoodListing, User } from '../../types';

const { width, height } = Dimensions.get('window');

interface HeatMapProps {
  foodListings?: FoodListing[];
  restaurants?: User[];
  ngos?: User[];
  onMarkerPress?: (item: any) => void;
  showHeatMap?: boolean;
  initialRegion?: Region;
}

const ASPECT_RATIO = width / height;
const LATITUDE_DELTA = 0.0922;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

const HeatMapComponent: React.FC<HeatMapProps> = ({
  foodListings = [],
  restaurants = [],
  ngos = [],
  onMarkerPress,
  showHeatMap = true,
  initialRegion = {
    latitude: 40.7128,
    longitude: -74.0060,
    latitudeDelta: LATITUDE_DELTA,
    longitudeDelta: LONGITUDE_DELTA,
  },
}) => {
  const [region, setRegion] = useState<Region>(initialRegion);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    requestLocationPermission();
    getCurrentLocation();
  }, []);

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          console.log('Location permission granted');
        } else {
          Alert.alert('Permission denied', 'Location permission is required');
        }
      } catch (err) {
        console.warn(err);
      }
    } else {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required');
      }
    }
  };

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation(currentLocation);
      
      const newRegion: Region = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      };
      setRegion(newRegion);
      
      mapRef.current?.animateToRegion(newRegion, 1000);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  // Generate heat map points from food listings
  const heatMapPoints = foodListings.map(listing => ({
    latitude: listing.restaurant.latitude,
    longitude: listing.restaurant.longitude,
    weight: listing.quantity / 10, // Normalize weight
  }));

  // Generate markers for restaurants
  const restaurantMarkers = restaurants.map(restaurant => ({
    id: restaurant.id,
    coordinate: {
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
    },
    title: restaurant.organizationName,
    description: `Restaurant\n${restaurant.address}`,
    type: 'restaurant',
    data: restaurant,
  }));

  // Generate markers for NGOs
  const ngoMarkers = ngos.map(ngo => ({
    id: ngo.id,
    coordinate: {
      latitude: ngo.latitude,
      longitude: ngo.longitude,
    },
    title: ngo.organizationName,
    description: `NGO\n${ngo.address}`,
    type: 'ngo',
    data: ngo,
  }));

  // Generate markers for food listings
  const foodMarkers = foodListings.map(listing => ({
    id: listing.id,
    coordinate: {
      latitude: listing.restaurant.latitude,
      longitude: listing.restaurant.longitude,
    },
    title: listing.foodType,
    description: `${listing.quantity} ${listing.quantityUnit}\nExpires: ${new Date(listing.expiryTime).toLocaleString()}`,
    type: 'food',
    data: listing,
  }));

  const allMarkers = [...restaurantMarkers, ...ngoMarkers, ...foodMarkers];

  const getMarkerColor = (type: string) => {
    switch (type) {
      case 'restaurant':
        return '#FF5252'; // Red
      case 'ngo':
        return '#4CAF50'; // Green
      case 'food':
        return '#2196F3'; // Blue
      default:
        return '#757575'; // Grey
    }
  };

  const onRegionChange = (newRegion: Region) => {
    setRegion(newRegion);
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={region}
        onRegionChangeComplete={onRegionChange}
        showsUserLocation
        showsMyLocationButton
        showsCompass
        showsScale
        zoomEnabled
        rotateEnabled
      >
        {/* Heat Map Layer */}
        {showHeatMap && heatMapPoints.length > 0 && (
          <Heatmap
            points={heatMapPoints}
            radius={40}
            opacity={0.6}
            gradient={{
              colors: ['blue', 'cyan', 'lime', 'yellow', 'red'],
              startPoints: [0, 0.25, 0.5, 0.75, 1],
              colorMapSize: 256,
            }}
          />
        )}

        {/* Circle overlay for current location */}
        {location && (
          <Circle
            center={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            radius={1000} // 1km radius
            strokeColor="rgba(0, 150, 255, 0.5)"
            fillColor="rgba(0, 150, 255, 0.1)"
          />
        )}

        {/* Markers */}
        {allMarkers.map((marker) => (
          <Marker
            key={`${marker.type}-${marker.id}`}
            coordinate={marker.coordinate}
            pinColor={getMarkerColor(marker.type)}
            onPress={() => onMarkerPress?.(marker)}
            title={marker.title}
            description={marker.description}
          />
        ))}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  map: {
    flex: 1,
    width,
    height,
  },
});

export default HeatMapComponent;