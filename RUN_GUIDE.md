# How to Run the Food Waste Donation System

## Prerequisites

1. **Java 17+** installed
2. **PostgreSQL** with PostGIS extension
3. **Maven** 3.6+ installed
4. **Git** (to clone the project)

## Step 1: Database Setup

### Install PostgreSQL and PostGIS

#### Windows:
```bash
# Download and install PostgreSQL from https://www.postgresql.org/download/windows/
# During installation, make sure to include PostGIS extension
```

#### macOS:
```bash
# Using Homebrew
brew install postgresql
brew install postgis
brew services start postgresql
```

#### Ubuntu/Debian:
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo apt install postgresql-15-postgis-3  # Adjust version as needed
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Create Database

1. Connect to PostgreSQL:
```bash
psql -U postgres
```

2. Create the database and enable PostGIS:
```sql
CREATE DATABASE foodwaste_db;
CREATE USER foodwaste_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE foodwaste_db TO foodwaste_user;
\c foodwaste_db;
CREATE EXTENSION IF NOT EXISTS postgis;
\q
```

## Step 2: Configure Application

1. Navigate to the project directory:
```bash
cd "d:/Food waste"
```

2. Update the database configuration in `src/main/resources/application.properties`:
```properties
# Update these lines with your database credentials
spring.datasource.url=jdbc:postgresql://localhost:5432/foodwaste_db
spring.datasource.username=foodwaste_user
spring.datasource.password=your_password
```

## Step 3: Build and Run the Application

### Option 1: Using Maven Command Line

1. Clean and compile the project:
```bash
mvn clean compile
```

2. Run the application:
```bash
mvn spring-boot:run
```

### Option 2: Using IDE (IntelliJ/Eclipse)

1. Open the project in your IDE
2. Navigate to `FoodWasteDonationApplication.java`
3. Right-click and select "Run" or "Debug"

### Option 3: Create Executable JAR

1. Build the JAR file:
```bash
mvn clean package
```

2. Run the JAR:
```bash
java -jar target/food-waste-donation-0.0.1-SNAPSHOT.jar
```

## Step 4: Verify the Application

1. The application should start on port 8080
2. Check the console output for successful startup
3. Test the health endpoint:
```bash
curl http://localhost:8080/api/auth/register
```

## Step 5: Test the System

### 1. Register Users

#### Register a Restaurant:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "restaurant@example.com",
    "password": "password123",
    "role": "RESTAURANT",
    "address": "123 Main St, New York",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "organizationName": "Good Food Restaurant",
    "phoneNumber": "1234567890"
  }'
```

#### Register an NGO:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ngo@example.com",
    "password": "password123",
    "role": "NGO",
    "address": "456 Charity Ave, New York",
    "latitude": 40.7580,
    "longitude": -73.9855,
    "organizationName": "Helping Hands NGO",
    "phoneNumber": "0987654321"
  }'
```

#### Register an Admin:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "admin123",
    "role": "ADMIN",
    "address": "789 Admin St, New York",
    "latitude": 40.7614,
    "longitude": -73.9776,
    "organizationName": "System Administration",
    "phoneNumber": "5555555555"
  }'
```

### 2. Login and Get JWT Token

```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "restaurant@example.com",
    "password": "password123"
  }'
```

Copy the `token` from the response for subsequent requests.

### 3. Create a Food Listing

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
    "description": "Mixed vegetables in good condition"
  }'
```

### 4. Find Available Food Nearby

```bash
curl "http://localhost:8080/api/food/available-nearby?latitude=40.7580&longitude=-73.9855&radiusKm=5"
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify PostgreSQL is running
   - Check database credentials in application.properties
   - Ensure PostGIS extension is enabled

2. **Port Already in Use**
   - Change server port in application.properties:
   ```properties
   server.port=8081
   ```

3. **Java Version Mismatch**
   - Verify Java 17+ is installed:
   ```bash
   java -version
   ```

4. **Maven Build Failures**
   - Clean and rebuild:
   ```bash
   mvn clean install -U
   ```

### Logs and Debugging

- Application logs are displayed in the console
- For detailed SQL logs, check application.properties:
```properties
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true
```

## Development Setup

### Using Docker (Optional)

If you prefer using Docker for the database:

1. Create a `docker-compose.yml` file:
```yaml
version: '3.8'
services:
  postgres:
    image: postgis/postgis:15-3.3
    environment:
      POSTGRES_DB: foodwaste_db
      POSTGRES_USER: foodwaste_user
      POSTGRES_PASSWORD: your_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

2. Start the database:
```bash
docker-compose up -d
```

## Next Steps

Once the application is running:

1. Access the API endpoints using tools like Postman or curl
2. Connect a frontend application to the REST APIs
3. Set up WebSocket connections for real-time notifications
4. Monitor the admin dashboard for system statistics

## Support

For issues:
1. Check the console logs for error messages
2. Verify all prerequisites are installed
3. Ensure database configuration is correct
4. Check if ports are available and not blocked by firewall