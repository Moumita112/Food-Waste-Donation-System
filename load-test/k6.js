import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Test configuration
export const options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up to 10 users over 2 minutes
    { duration: '5m', target: 10 }, // Stay at 10 users for 5 minutes
    { duration: '2m', target: 50 }, // Ramp up to 50 users over 2 minutes
    { duration: '5m', target: 50 }, // Stay at 50 users for 5 minutes
    { duration: '2m', target: 0 },  // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate should be less than 10%
  },
};

const BASE_URL = 'http://localhost:8080/api';

// Custom metrics
let errorRate = new Rate('errors');

// Test data
const users = [
  {
    email: 'restaurant1@test.com',
    password: 'password',
    role: 'RESTAURANT',
    organizationName: 'Test Restaurant 1',
    address: '123 Test St, New York',
    latitude: 40.7128,
    longitude: -74.0060,
    phoneNumber: '1234567890'
  },
  {
    email: 'ngo1@test.com',
    password: 'password',
    role: 'NGO',
    organizationName: 'Test NGO 1',
    address: '456 Charity Ave, New York',
    latitude: 40.7580,
    longitude: -73.9855,
    phoneNumber: '0987654321'
  }
];

export function setup() {
  // Register test users if they don't exist
  users.forEach(user => {
    const registerResponse = http.post(`${BASE_URL}/auth/register`, user);
    if (registerResponse.status !== 200 && !registerResponse.body.includes('already exists')) {
      console.log(`Failed to register user ${user.email}: ${registerResponse.body}`);
    }
  });
}

export default function () {
  // Randomly select a user type
  const user = users[Math.floor(Math.random() * users.length)];
  
  // Login
  const loginResponse = http.post(`${BASE_URL}/auth/login`, {
    email: user.email,
    password: user.password
  });
  
  const loginSuccess = check(loginResponse, {
    'login successful': (r) => r.status === 200,
    'token received': (r) => r.json('token') !== undefined,
  });
  
  if (!loginSuccess) {
    errorRate.add(1);
    sleep(1);
    return;
  }
  
  const token = loginResponse.json('token');
  const headers = { Authorization: `Bearer ${token}` };
  
  // Perform actions based on user role
  if (user.role === 'RESTAURANT') {
    testRestaurantFlow(headers);
  } else if (user.role === 'NGO') {
    testNgoFlow(headers);
  }
  
  sleep(1);
}

function testRestaurantFlow(headers) {
  // Create food listing
  const foodListing = {
    foodType: `Test Food ${Math.random().toString(36).substr(2, 9)}`,
    quantity: Math.floor(Math.random() * 20) + 1,
    quantityUnit: 'kg',
    expiryTime: new Date(Date.now() + 86400000).toISOString(), // 24 hours from now
    pickupDeadline: new Date(Date.now() + 43200000).toISOString(), // 12 hours from now
    description: 'Test food listing for load testing'
  };
  
  const createResponse = http.post(`${BASE_URL}/restaurant/food/list`, foodListing, { headers });
  check(createResponse, {
    'food listing created': (r) => r.status === 201 || r.status === 200,
  });
  
  if (createResponse.status === 201 || createResponse.status === 200) {
    const listingId = createResponse.json('id');
    
    // Get food listing history
    const historyResponse = http.get(`${BASE_URL}/restaurant/food/my-history`, { headers });
    check(historyResponse, {
      'history retrieved': (r) => r.status === 200,
      'history has items': (r) => r.json('length') >= 0,
    });
    
    // Get specific food listing
    const getResponse = http.get(`${BASE_URL}/restaurant/food/${listingId}`, { headers });
    check(getResponse, {
      'food listing retrieved': (r) => r.status === 200,
    });
  }
}

function testNgoFlow(headers) {
  // Get available food nearby
  const nearbyResponse = http.get(`${BASE_URL}/ngo/food/available-nearby?latitude=40.7580&longitude=-73.9855&radiusKm=10`, { headers });
  check(nearbyResponse, {
    'nearby food retrieved': (r) => r.status === 200,
  });
  
  // Get donation tasks
  const tasksResponse = http.get(`${BASE_URL}/ngo/donations/my-tasks`, { headers });
  check(tasksResponse, {
    'tasks retrieved': (r) => r.status === 200,
  });
  
  // Try to claim available food if any
  const foodListings = nearbyResponse.json();
  if (foodListings.length > 0) {
    const randomListing = foodListings[Math.floor(Math.random() * foodListings.length)];
    
    if (randomListing.status === 'AVAILABLE') {
      const claimResponse = http.post(`${BASE_URL}/ngo/food/claim/${randomListing.id}`, {
        pickupTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
        pickupEta: new Date(Date.now() + 7200000).toISOString(), // 2 hours from now
        pickupNotes: 'Load test pickup'
      }, { headers });
      
      check(claimResponse, {
        'food claimed': (r) => r.status === 200 || r.status === 201,
      });
    }
  }
  
  // Get notifications
  const notificationsResponse = http.get(`${BASE_URL}/notifications`, { headers });
  check(notificationsResponse, {
    'notifications retrieved': (r) => r.status === 200,
  });
}

export function teardown() {
  console.log('Load test completed');
  console.log(`Error rate: ${errorRate.rate * 100}%`);
}