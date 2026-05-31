# Load Testing for Food Waste Donation System

This directory contains load testing scripts using k6 to test the performance and scalability of the Food Waste Donation System.

## Prerequisites

1. **Install k6**: https://k6.io/docs/getting-started/installation
2. **Start the backend application**: Make sure the Spring Boot application is running on `localhost:8080`
3. **Database setup**: Ensure PostgreSQL is running and accessible

## Running Load Tests

### Basic Load Test
```bash
# Navigate to the load-test directory
cd load-test

# Run the load test
k6 run k6.js
```

### With Custom Options
```bash
# Run with specific virtual users
k6 run --vus 20 --duration 10m k6.js

# Run with output to file
k6 run --out json=results.json k6.js

# Run with HTML report
k6 run --out html=report.html k6.js
```

## Test Scenarios

The load test covers the following scenarios:

### 1. Authentication Flow
- User registration (setup phase)
- User login
- JWT token validation

### 2. Restaurant Flow
- Create food listings
- View food listing history
- Get specific food listing details

### 3. NGO Flow
- Search for available food nearby
- View donation tasks
- Claim available food
- View notifications

### 4. Public Endpoints
- Access public food listings
- Search food by location

## Load Test Configuration

### Stages
- **Ramp-up**: 2 minutes to reach 10 virtual users
- **Steady**: 5 minutes at 10 virtual users
- **Peak**: 2 minutes to reach 50 virtual users
- **Peak Load**: 5 minutes at 50 virtual users
- **Ramp-down**: 2 minutes to 0 virtual users

### Thresholds
- **Response Time**: 95% of requests should be below 500ms
- **Error Rate**: Should be less than 10%

### Metrics Collected
- Request duration
- Request count
- Error rate
- Authentication success/failure
- API endpoint performance

## Test Data

The test uses predefined test users:
- **Restaurant**: restaurant1@test.com
- **NGO**: ngo1@test.com

## Performance Targets

### Response Time Targets
- Authentication endpoints: < 200ms
- Food listing operations: < 300ms
- Search operations: < 500ms
- Notification operations: < 200ms

### Throughput Targets
- Concurrent users: 50
- Requests per second: 100+
- Database connections: < 80% of pool size

## Analyzing Results

### Key Metrics to Monitor
1. **Response Times**
   - Average response time per endpoint
   - 95th percentile response times
   - Maximum response times

2. **Error Rates**
   - HTTP error codes
   - Authentication failures
   - Database connection errors

3. **Throughput**
   - Requests per second
   - Concurrent users handled
   - Database query performance

4. **Resource Usage**
   - CPU utilization
   - Memory usage
   - Database connection pool usage

### k6 Output Interpretation

```bash
# Example output interpretation
✓ login successful............................. 100%
✓ token received............................. 100%
✓ food listing created...................... 98%
✓ nearby food retrieved.................... 100%
✓ food claimed............................ 85%

http_req_duration.............. avg=245ms  min=12ms  med=198ms  max=1234ms p(90)=400ms p(95)=500ms
http_req_failed.................. 5.12% ✓ 94.88% ✗ 5.12%
```

## Common Performance Issues

### Database Bottlenecks
- Slow queries on geospatial searches
- Connection pool exhaustion
- Index missing on frequently queried fields

### Authentication Issues
- JWT token validation overhead
- Session management problems
- Password hashing CPU usage

### Memory Leaks
- Unreleased database connections
- Large object retention
- WebSocket connection accumulation

## Optimization Recommendations

### Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX CONCURRENTLY idx_food_listings_status_expiry 
ON food_listings(status, expiry_time);

CREATE INDEX CONCURRENTLY idx_users_location 
ON users(latitude, longitude);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM food_listings 
WHERE status = 'AVAILABLE' AND expiry_time > NOW();
```

### Application Optimization
```java
// Add caching for frequently accessed data
@Cacheable(value = "foodListings", key = "#latitude + #longitude")
public List<FoodListing> getAvailableFoodListingsNearby(
    Double latitude, Double longitude, Double radiusKm) {
    // Implementation
}
```

### Connection Pool Configuration
```properties
# application.properties
spring.datasource.hikari.maximum-pool-size=50
spring.datasource.hikari.minimum-idle=10
spring.datasource.hikari.idle-timeout=300000
spring.datasource.hikari.connection-timeout=20000
```

## Continuous Integration

### GitHub Actions Example
```yaml
name: Load Tests
on: [push, pull_request]
jobs:
  load-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup k6
        run: |
          sudo gpg -k /usr/share/keyrings/k6-archive.gpg --dearmor /usr/share/keyrings/k6-archive.keyring | sudo dd of=/usr/share/keyrings/k6-archive.gpg
          echo "deb [signed-by=/usr/share/keyrings/k6-archive.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
          sudo apt-get update
          sudo apt-get install k6
      - name: Start backend
        run: |
          docker-compose up -d
          sleep 30
      - name: Run load test
        run: k6 run --out json=results.json load-test/k6.js
      - name: Upload results
        uses: actions/upload-artifact@v2
        with:
          name: load-test-results
          path: results.json
```

## Troubleshooting

### Common Issues
1. **Connection Refused**: Ensure backend is running on port 8080
2. **High Error Rate**: Check database connectivity and configuration
3. **Slow Response Times**: Monitor database performance and query optimization
4. **Memory Issues**: Check for memory leaks and connection pool settings

### Debug Mode
```bash
# Run with debug output
k6 run --verbose k6.js

# Run with specific scenario
k6 run --http-debug k6.js
```

This load testing setup helps ensure the Food Waste Donation System can handle real-world usage patterns and scales effectively under load.