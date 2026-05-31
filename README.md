# Food Waste Donation System

A comprehensive Spring Boot application that connects restaurants with NGOs to reduce food waste through real-time donations and notifications.

## Features

- **User Management**: Role-based authentication for Restaurants, NGOs, and Admins
- **Food Listings**: Restaurants can post available food items with expiry times
- **Geospatial Search**: NGOs can find nearby food donations using location-based queries
- **Real-time Notifications**: WebSocket-based instant notifications for food availability and claims
- **Donation Tracking**: Complete lifecycle management from listing to delivery confirmation
- **Admin Dashboard**: Statistics and monitoring for system administrators

## Technology Stack

- **Backend**: Spring Boot 3.x
- **Language**: Java 17+
- **Database**: PostgreSQL with PostGIS for geospatial queries
- **Security**: Spring Security with JWT authentication
- **Real-time**: Spring WebSocket with STOMP messaging
- **Geospatial**: Haversine formula for distance calculations

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

### Restaurant Endpoints
- `POST /api/restaurant/food/list` - Create food listing
- `GET /api/restaurant/food/my-history` - Get restaurant's food history
- `GET /api/restaurant/food/{id}` - Get specific food listing
- `PUT /api/restaurant/food/{id}` - Update food listing
- `DELETE /api/restaurant/food/{id}` - Delete food listing

### NGO Endpoints
- `GET /api/ngo/food/available-nearby` - Get available food nearby
- `POST /api/ngo/food/claim/{id}` - Claim food donation
- `GET /api/ngo/donations/my-tasks` - Get NGO's donation tasks
- `GET /api/ngo/donations/{id}` - Get specific donation task
- `PUT /api/ngo/donations/{id}` - Update donation task
- `POST /api/ngo/donations/{id}/confirm` - Confirm donation completion

### Public Food Endpoints
- `GET /api/food/available-nearby` - Get available food by location
- `GET /api/food/available` - Get all available food
- `GET /api/food/{id}` - Get specific food listing

### Admin Endpoints
- `GET /api/admin/stats` - Get system statistics
- `GET /api/admin/users` - Get all users
- `GET /api/admin/food-listings` - Get all food listings
- `GET /api/admin/donation-tasks` - Get all donation tasks

### Notification Endpoints
- `GET /api/notifications` - Get user notifications
- `GET /api/notifications/unread` - Get unread notifications
- `PUT /api/notifications/{id}/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read
- `DELETE /api/notifications/{id}` - Delete notification

### WebSocket Endpoints
- `/ws` - WebSocket connection endpoint
- `/topic/notifications/{userId}` - User-specific notification channel

## Database Schema

### User Entity
- id, email, password, role (RESTAURANT, NGO, ADMIN)
- address, latitude, longitude
- organization_name, phone_number
- created_at, updated_at

### FoodListing Entity
- id, restaurant_id (foreign key)
- food_type, quantity, quantity_unit
- expiry_time, pickup_time, pickup_deadline
- storage_requirements, description
- status (AVAILABLE, CLAIMED, DELIVERED)
- created_at, updated_at

### DonationTask Entity
- id, listing_id (foreign key), ngo_id (foreign key)
- pickup_time, pickup_eta, pickup_notes
- status (PENDING, CONFIRMED, COMPLETED)
- created_at, updated_at

### Notification Entity
- id, user_id (foreign key)
- message, is_read, notification_type
- related_entity_id, created_at

## Geospatial Logic

The system uses the Haversine formula to calculate distances between coordinates:

```
d = 2 * r * arcsin(
    sqrt(
        sin²((φ₂ - φ₁) / 2) + 
        cos(φ₁) * cos(φ₂) * sin²((λ₂ - λ₁) / 2)
    )
)
```

Where:
- r = Earth's radius (6371 km)
- φ = latitude
- λ = longitude

## Installation and Setup

1. **Prerequisites**
   - Java 17+
   - PostgreSQL with PostGIS extension
   - Maven

2. **Database Setup**
   ```sql
   CREATE DATABASE foodwaste_db;
   CREATE EXTENSION postgis;
   ```

3. **Configuration**
   Update `src/main/resources/application.properties`:
   ```properties
   spring.datasource.url=jdbc:postgresql://localhost:5432/foodwaste_db
   spring.datasource.username=your_username
   spring.datasource.password=your_password
   ```

4. **Build and Run**
   ```bash
   mvn clean install
   mvn spring-boot:run
   ```

## Usage Examples

### Register a Restaurant
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "restaurant@example.com",
    "password": "password123",
    "role": "RESTAURANT",
    "address": "123 Main St, City",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "organizationName": "Good Food Restaurant",
    "phoneNumber": "1234567890"
  }'
```

### Create Food Listing
```bash
curl -X POST http://localhost:8080/api/restaurant/food/list \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "foodType": "Fresh Vegetables",
    "quantity": 10,
    "quantityUnit": "kg",
    "expiryTime": "2024-12-31T18:00:00",
    "pickupDeadline": "2024-12-31T17:00:00",
    "description": "Mixed vegetables, good condition"
  }'
```

### Find Available Food Nearby
```bash
curl "http://localhost:8080/api/food/available-nearby?latitude=40.7128&longitude=-74.0060&radiusKm=5"
```

## Real-time Notifications

The system supports real-time notifications using WebSocket connections:

1. Connect to WebSocket endpoint: `ws://localhost:8080/ws`
2. Subscribe to user-specific notifications: `/topic/notifications/{userId}`
3. Receive instant updates for:
   - New food availability
   - Food claim confirmations
   - Donation status changes

## Security Features

- JWT-based authentication
- Role-based authorization
- Password encryption with BCrypt
- CORS configuration for cross-origin requests
- Input validation and sanitization

## Environmental Impact Tracking

The system tracks:
- Total food saved (in kg)
- CO₂ emissions prevented (2.5kg CO₂ per kg of food saved)
- Number of successful donations
- Active restaurants and NGOs

## Future Enhancements

- Mobile app integration
- Advanced analytics dashboard
- Integration with food delivery services
- Machine learning for demand prediction
- Multi-language support
- Image recognition for food categorization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.