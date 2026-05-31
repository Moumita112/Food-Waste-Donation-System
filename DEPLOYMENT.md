# Deployment Guide

## Docker Deployment (Recommended)

### Prerequisites
- Docker and Docker Compose installed
- At least 4GB RAM available
- Ports 80, 443, 5432, 6379, 8080 available

### Quick Start with Docker

1. **Clone and navigate to the project:**
```bash
cd "d:/Food waste"
```

2. **Build and start all services:**
```bash
docker-compose up -d
```

3. **Check the status:**
```bash
docker-compose ps
```

4. **View logs:**
```bash
docker-compose logs -f app
```

5. **Stop the services:**
```bash
docker-compose down
```

### Docker Services

- **PostgreSQL**: Port 5432, contains the database with PostGIS
- **Redis**: Port 6379, for caching
- **Spring Boot App**: Port 8080, the main application
- **Nginx**: Ports 80/443, reverse proxy (optional)

## Manual Deployment

### 1. Database Setup

#### PostgreSQL Installation
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo apt install postgresql-15-postgis-3

# macOS
brew install postgresql
brew install postgis
brew services start postgresql

# Windows
# Download from https://www.postgresql.org/download/windows/
```

#### Database Configuration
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

-- Create indexes
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_location ON users(latitude, longitude);
CREATE INDEX idx_food_listings_status ON food_listings(status);
```

### 2. Application Deployment

#### Build the Application
```bash
mvn clean package -DskipTests
```

#### Run the JAR
```bash
java -jar target/food-waste-donation-0.0.1-SNAPSHOT.jar
```

#### Configure Environment Variables
```bash
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/foodwaste_db
export SPRING_DATASOURCE_USERNAME=foodwaste_user
export SPRING_DATASOURCE_PASSWORD=your_password
export JWT_SECRET=your_secret_key
```

## Cloud Deployment

### AWS Deployment

#### EC2 Instance Setup
1. Launch EC2 instance (t3.medium or larger)
2. Install Docker and Docker Compose
3. Clone the repository
4. Run `docker-compose up -d`

#### RDS Setup
1. Create PostgreSQL RDS instance
2. Enable PostGIS extension
3. Update connection string in docker-compose.yml

#### ECS Deployment
1. Create ECR repository
2. Build and push Docker image
3. Create ECS task definition
4. Deploy ECS service

### Google Cloud Platform

#### Cloud Run Deployment
```bash
# Build and push to Google Container Registry
gcloud builds submit --tag gcr.io/PROJECT-ID/foodwaste-app

# Deploy to Cloud Run
gcloud run deploy foodwaste-app --image gcr.io/PROJECT-ID/foodwaste-app --platform managed
```

#### Cloud SQL Setup
1. Create PostgreSQL instance
2. Enable PostGIS extension
3. Configure connection

### Azure Deployment

#### Container Instances
```bash
# Create resource group
az group create --name foodwaste-rg --location eastus

# Deploy container
az container create \
  --resource-group foodwaste-rg \
  --name foodwaste-app \
  --image your-registry/foodwaste-app:latest \
  --ports 8080
```

## Production Configuration

### 1. Security

#### SSL/TLS Setup
```nginx
# nginx.conf
server {
    listen 443 ssl;
    server_name yourdomain.com;
    
    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    
    location / {
        proxy_pass http://app:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### Environment Variables
```bash
# Production environment variables
export SPRING_PROFILES_ACTIVE=prod
export JWT_SECRET=your_very_secure_secret_key_here
export SPRING_DATASOURCE_URL=jdbc:postgresql://prod-db:5432/foodwaste_db
export SPRING_DATASOURCE_PASSWORD=secure_password
```

### 2. Monitoring

#### Health Checks
```bash
# Application health endpoint
curl http://localhost:8080/actuator/health
```

#### Logging Configuration
```properties
# application-prod.properties
logging.level.org.springframework=WARN
logging.level.com.foodwaste.donation=INFO
logging.file.name=/var/log/foodwaste/application.log
```

### 3. Performance Optimization

#### Database Connection Pool
```properties
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.idle-timeout=300000
```

#### Caching
```properties
spring.cache.type=redis
spring.redis.host=redis
spring.redis.port=6379
```

## Scaling

### Horizontal Scaling

#### Load Balancer Setup
```yaml
# docker-compose.scale.yml
version: '3.8'
services:
  app:
    build: .
    deploy:
      replicas: 3
    environment:
      SPRING_PROFILES_ACTIVE=prod
```

#### Database Scaling
- Read replicas for read operations
- Connection pooling optimization
- Query optimization

### Vertical Scaling

#### Resource Allocation
```yaml
# docker-compose.prod.yml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 4G
        reservations:
          cpus: '1.0'
          memory: 2G
```

## Backup and Recovery

### Database Backup
```bash
# Automated backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker exec postgres pg_dump -U foodwaste_user foodwaste_db > backup_$DATE.sql
```

### Application Backup
```bash
# Backup application data
docker run --rm -v foodwaste_data:/data -v $(pwd):/backup alpine tar czf /backup/app_data_$(date +%Y%m%d).tar.gz -C /data .
```

## Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check database status
docker-compose logs postgres

# Test connection
docker exec -it postgres psql -U foodwaste_user -d foodwaste_db
```

#### Application Not Starting
```bash
# Check application logs
docker-compose logs app

# Check resource usage
docker stats
```

#### Performance Issues
```bash
# Monitor database queries
docker exec postgres psql -U foodwaste_user -d foodwaste_db -c "SELECT * FROM pg_stat_activity;"

# Check application metrics
curl http://localhost:8080/actuator/metrics
```

### Health Monitoring

#### Application Health
```bash
# Health check endpoint
curl -f http://localhost:8080/actuator/health || echo "Application is down"
```

#### Database Health
```bash
# Database connection test
docker exec postgres pg_isready -U foodwaste_user
```

## Maintenance

### Regular Tasks

1. **Database Maintenance**
   - Weekly vacuum and analyze
   - Index optimization
   - Backup verification

2. **Application Updates**
   - Rolling updates
   - Health checks during deployment
   - Rollback procedures

3. **Security Updates**
   - Regular dependency updates
   - Security patching
   - Vulnerability scanning

This deployment guide provides comprehensive options for deploying the Food Waste Donation System in various environments, from local development to production cloud deployments.