#!/bin/bash

echo "Starting Food Waste Donation System..."
echo

echo "Checking Java version..."
if ! java -version 2>&1 | head -n 1 | grep -q "java"; then
    echo "ERROR: Java is not installed or not in PATH"
    echo "Please install Java 17+ and try again"
    exit 1
fi

echo
echo "Building the application..."
if ! mvn clean compile; then
    echo "ERROR: Maven build failed"
    echo "Please check your Maven installation and dependencies"
    exit 1
fi

echo
echo "Starting the application..."
echo "The server will be available at http://localhost:8080"
echo "Press Ctrl+C to stop the server"
echo

mvn spring-boot:run