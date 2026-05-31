@echo off
echo Starting Food Waste Donation System...
echo.

echo Checking Java version...
java -version
if %errorlevel% neq 0 (
    echo ERROR: Java is not installed or not in PATH
    echo Please install Java 17+ and try again
    pause
    exit /b 1
)

echo.
echo Building the application...
mvn clean compile
if %errorlevel% neq 0 (
    echo ERROR: Maven build failed
    echo Please check your Maven installation and dependencies
    pause
    exit /b 1
)

echo.
echo Starting the application...
echo The server will be available at http://localhost:8080
echo Press Ctrl+C to stop the server
echo.

mvn spring-boot:run

pause