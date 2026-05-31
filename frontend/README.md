# Frontend Application Structure

This directory contains the frontend application for the Food Waste Donation System.

## Technology Stack Recommendations

### Web Application
- **React** with TypeScript
- **Material-UI** or **Ant Design** for components
- **Axios** for API calls
- **Socket.io-client** for WebSocket connections
- **Leaflet** or **Google Maps** for mapping
- **React Router** for navigation

### Mobile Application
- **React Native** or **Flutter**
- **Redux** or **MobX** for state management
- **AsyncStorage** for local data
- **React Native Maps** for location services

## Project Structure

```
frontend/
├── web/                    # React web application
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   ├── hooks/         # Custom hooks
│   │   ├── utils/         # Utility functions
│   │   └── types/         # TypeScript definitions
│   └── package.json
├── mobile/                # React Native app
│   ├── android/
│   ├── ios/
│   ├── src/
│   └── package.json
└── shared/                # Shared utilities
    ├── types/
    ├── constants/
    └── utils/
```

## Quick Start with React

### 1. Create React App
```bash
npx create-react-app web --template typescript
cd web
```

### 2. Install Dependencies
```bash
npm install axios socket.io-client react-router-dom
npm install @mui/material @emotion/react @emotion/styled
npm install @types/node @types/react @types/react-dom
```

### 3. API Service Example

```typescript
// src/services/api.ts
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (credentials: LoginRequest) => 
    api.post<AuthResponse>('/auth/login', credentials),
  register: (userData: RegisterRequest) => 
    api.post('/auth/register', userData),
};

export const restaurantAPI = {
  createFoodListing: (data: FoodListingRequest) =>
    api.post<FoodListing>('/restaurant/food/list', data),
  getMyHistory: () =>
    api.get<FoodListing[]>('/restaurant/food/my-history'),
};

export const ngoAPI = {
  getAvailableFood: (params: NearbyFoodParams) =>
    api.get<FoodListing[]>('/ngo/food/available-nearby', { params }),
  claimFood: (id: number, data: DonationTaskRequest) =>
    api.post<DonationTask>(`/ngo/food/claim/${id}`, data),
};
```

### 4. WebSocket Service Example

```typescript
// src/services/websocket.ts
import io, { Socket } from 'socket.io-client';

class WebSocketService {
  private socket: Socket | null = null;

  connect(userId: string) {
    this.socket = io('http://localhost:8080', {
      transports: ['websocket'],
    });

    this.socket.emit('subscribe', { userId });

    return this.socket;
  }

  onNotification(callback: (notification: any) => void) {
    if (this.socket) {
      this.socket.on('notification', callback);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const websocketService = new WebSocketService();
```

### 5. Component Example

```typescript
// src/components/FoodListingCard.tsx
import React from 'react';
import { Card, CardContent, Typography, Button } from '@mui/material';

interface FoodListingCardProps {
  listing: FoodListing;
  onClaim?: (id: number) => void;
}

const FoodListingCard: React.FC<FoodListingCardProps> = ({ 
  listing, 
  onClaim 
}) => {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6">{listing.foodType}</Typography>
        <Typography>Quantity: {listing.quantity} {listing.quantityUnit}</Typography>
        <Typography>Expires: {new Date(listing.expiryTime).toLocaleString()}</Typography>
        <Typography>Restaurant: {listing.restaurant.organizationName}</Typography>
        
        {onClaim && (
          <Button 
            variant="contained" 
            color="primary"
            onClick={() => onClaim(listing.id)}
          >
            Claim Food
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default FoodListingCard;
```

## Key Features to Implement

### 1. Authentication Flow
- Login/Register forms
- JWT token management
- Protected routes
- Role-based UI rendering

### 2. Restaurant Dashboard
- Food listing creation form
- Active listings management
- Donation history
- Notification center

### 3. NGO Dashboard
- Available food browsing
- Map-based search
- Claim management
- Pickup scheduling

### 4. Real-time Features
- Live notifications
- Real-time status updates
- WebSocket connection management

### 5. Map Integration
- Interactive map for location-based search
- Restaurant/NGO location markers
- Distance calculations
- Route planning

## Mobile App Considerations

### 1. Native Features
- GPS integration
- Push notifications
- Camera for food photos
- Offline support

### 2. Performance
- Image optimization
- Caching strategies
- Lazy loading
- Background sync

### 3. User Experience
- Touch-friendly interface
- Gesture support
- Offline mode
- Quick actions

## Testing

### 1. Unit Tests
```typescript
// src/components/__tests__/FoodListingCard.test.tsx
import { render, screen } from '@testing-library/react';
import FoodListingCard from '../FoodListingCard';

test('renders food listing information', () => {
  const mockListing = {
    id: 1,
    foodType: 'Fresh Vegetables',
    quantity: 10,
    quantityUnit: 'kg',
    // ... other properties
  };

  render(<FoodListingCard listing={mockListing} />);
  
  expect(screen.getByText('Fresh Vegetables')).toBeInTheDocument();
  expect(screen.getByText('Quantity: 10 kg')).toBeInTheDocument();
});
```

### 2. Integration Tests
- API integration testing
- WebSocket connection testing
- End-to-end user flows

## Deployment

### 1. Web Application
- Static hosting (Netlify, Vercel)
- CDN configuration
- Environment variables
- Build optimization

### 2. Mobile Application
- App Store/Play Store deployment
- Code signing
- Version management
- OTA updates

This frontend structure provides a solid foundation for building a complete user interface that seamlessly integrates with the Spring Boot backend.