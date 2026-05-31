# Running the Food Waste Donation System - Complete Guide

## Current Status
The system is fully implemented but requires proper environment setup. The current system doesn't have Java, Maven, or Docker installed.

## Prerequisites Installation

### Option 1: Install Java Development Kit (JDK) 17+

#### Windows
1. Download JDK 17+ from [Oracle](https://www.oracle.com/java/technologies/javase/javase/jdk17-archive-downloads.html) or [OpenJDK](https://adoptium.net/)
2. Run the installer
3. Set JAVA_HOME environment variable:
   ```cmd
   setx JAVA_HOME "C:\Program Files\Java\jdk-17"
   setx PATH "%PATH%;%JAVA_HOME%\bin"
   ```
4. Restart command prompt

#### macOS
```bash
# Using Homebrew
brew install openjdk@17

# Or download from Oracle and install
```

#### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install openjdk-17-jdk
```

### Option 2: Install Maven

#### Windows
1. Download Maven from [Apache Maven](https://maven.apache.org/download.cgi)
2. Extract to a directory (e.g., C:\Program Files\Apache\maven)
3. Add Maven to PATH:
   ```cmd
   setx PATH "%PATH%;C:\Program Files\Apache\maven\bin"
   ```

#### macOS/Linux
```bash
# Ubuntu/Debian
sudo apt install maven

# macOS with Homebrew
brew install maven
```

### Option 3: Install Docker (Recommended)

#### Windows
1. Download Docker Desktop from [Docker Hub](https://www.docker.com/products/docker-desktop/)
2. Install and restart

#### macOS
```bash
brew install --cask docker
```

#### Linux (Ubuntu)
```bash
sudo apt update
sudo apt install docker.io docker-compose
sudo usermod -aG docker $USER
# Log out and log back in
```

## Database Setup

### PostgreSQL with PostGIS

#### Windows
1. Download PostgreSQL from [EnterpriseDB](https://www.enterprisedb.com/downloads/postgres-postgresql-downloads)
2. During installation, include PostGIS extension
3. Set password for postgres user (remember it)

#### macOS
```bash
brew install postgresql
brew install postgis
brew services start postgresql
```

#### Linux
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo apt install postgresql-15-postgis-3
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Database Configuration
```sql
-- Connect to PostgreSQL
psql -U postgres

-- Create database
CREATE DATABASE foodwaste_db;
CREATE USER foodwaste_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE foodwaste_db TO foodwaste_user;
\c foodwaste_db;

-- Enable PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;
```

## Running the Application

### Method 1: Using Docker (Recommended)

1. **Navigate to project directory**:
   ```bash
   cd "d:/Food waste"
   ```

2. **Build and start all services**:
   ```bash
   docker-compose up -d
   ```

3. **Check the status**:
   ```bash
   docker-compose ps
   ```

4. **View logs**:
   ```bash
   docker-compose logs -f app
   ```

5. **Stop services**:
   ```bash
   docker-compose down
   ```

### Method 2: Using Maven (Manual Setup)

1. **Navigate to project directory**:
   ```bash
   cd "d:/Food waste"
   ```

2. **Update application.properties** with your database credentials:
   ```properties
   spring.datasource.url=jdbc:postgresql://localhost:5432/foodwaste_db
   spring.datasource.username=foodwaste_user
   spring.datasource.password=your_password
   ```

3. **Build the project**:
   ```bash
   mvn clean compile
   ```

4. **Run the application**:
   ```bash
   mvn spring-boot:run
   ```

### Method 3: Using Startup Scripts

#### Windows
1. Double-click `startup.bat`
2. Follow on-screen instructions

#### Linux/macOS
1. Make script executable:
   ```bash
   chmod +x startup.sh
   ```

2. Run the script:
   ```bash
   ./startup.sh
   ```

## Testing the Application

### 1. Verify Backend is Running
Open your browser and navigate to:
```
http://localhost:8080/api/auth/register
```
You should see a JSON response or error page (which is expected).

### 2. Test API Endpoints

#### Register a Restaurant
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

#### Login
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "restaurant@example.com",
    "password": "password123"
  }'
```

### 3. Run Load Tests

If you have k6 installed:
```bash
# Install k6 first (https://k6.io/docs/getting-started/installation)
cd load-test
k6 run k6.js
```

## Frontend Setup

### React Web Application

1. **Navigate to web directory**:
   ```bash
   cd frontend/web
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start development server**:
   ```bash
   npm start
   ```

4. **Access the application**:
   ```
   http://localhost:3000
   ```

### React Native Mobile App

1. **Navigate to mobile directory**:
   ```bash
   cd frontend/mobile
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start Metro bundler**:
   ```bash
   npm start
   ```

4. **Run on Android**:
   ```bash
   npm run android
   ```

5. **Run on iOS**:
   ```bash
   npm run ios
   ```

## Troubleshooting

### Common Issues

#### Java Not Found
- Ensure JAVA_HOME is set correctly
- Add Java to PATH environment variable
- Restart terminal/command prompt after installation

#### Maven Not Found
- Add Maven to PATH environment variable
- Verify installation with `mvn --version`

#### Database Connection Failed
- Check PostgreSQL is running
- Verify database credentials in application.properties
- Ensure PostGIS extension is enabled

#### Port Already in Use
- Change server port in application.properties:
  ```properties
  server.port=8081
  ```

#### Docker Issues
- Ensure Docker Desktop is running
- Check Docker logs: `docker-compose logs`
- Try rebuilding: `docker-compose down && docker-compose up --build`

### Performance Issues

#### Slow Database Queries
- Check database indexes
- Monitor connection pool usage
- Consider adding Redis caching

#### Memory Issues
- Increase JVM heap size:
  ```bash
  java -Xmx2g -Xms1g -jar app.jar
  ```

## Production Deployment

### Environment Variables
Set these for production:
```bash
export SPRING_PROFILES_ACTIVE=prod
export JWT_SECRET=your_very_secure_secret
export SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db:5432/foodwaste_db
```

### Health Checks
Monitor application health:
```bash
curl http://localhost:8080/actuator/health
```

## Support

### Logs Location
- Application logs: Console output
- Database logs: PostgreSQL log directory
- Docker logs: `docker-compose logs`

### Getting Help
1. Check this guide first
2. Review error messages carefully
3. Ensure all prerequisites are installed
4. Verify database connectivity

The Food Waste Donation System is now ready to run! Follow these steps to get started with your preferred method.