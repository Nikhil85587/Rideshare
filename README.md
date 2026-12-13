<div align="center">

# Ride-Sharing Microservice API

### A production-ready, secure ride-sharing platform built with Spring Boot and MongoDB

[![Java](https://img.shields.io/badge/Java-25-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.7-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![MongoDB](https://img.shields.io/badge/MongoDB-Latest-green.svg)](https://www.mongodb.com/)
[![License](https://img.shields.io/badge/License-Educational-blue.svg)](#license)

[Features](#-features) • [Installation](#-installation) • [API Docs](#-api-documentation) • [Testing](#-testing)

</div>

---

## Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [Prerequisites](#-prerequisites)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [API Documentation](#-api-documentation)
  - [Authentication](#authentication-endpoints)
  - [Ride Management](#ride-management-endpoints)
- [Security](#-security)
- [Cost Calculation](#-cost-calculation)
- [Testing](#-testing)
- [Troubleshooting](#-troubleshooting)
- [Project Structure](#-project-structure)

## Features

<table>
<tr>
<td width="50%">

### Security & Authentication

- JWT-based authentication system
- Email OTP verification
- BCrypt password hashing
- Female-only ride safety feature

</td>
<td width="50%">

### Ride Management

- Smart route matching algorithm
- Real-time cost calculation
- Geographic validation (2.5km radius)
- Multi-passenger support

</td>
</tr>
<tr>
<td width="50%">

### Cost Distribution

- Fair cost-sharing algorithm
- Distance-based calculations
- Detour cost adjustment
- Car-specific fuel efficiency

</td>
<td width="50%">

### Technical Stack

- RESTful API architecture
- MongoDB data persistence
- Google Maps API integration
- Email notification system

</td>
</tr>
</table>

## Architecture

```
                    ┌─────────────────┐
                    │   REST API      │
                    └────────┬────────┘
                             │
            ┌────────────────▼────────────────┐
            │   Spring Boot Application       │
            │                                 │
            │  ┌───────────────────────────┐  │
            │  │  Security Layer (JWT)     │  │
            │  └───────────────────────────┘  │
            │                                 │
            │  ┌──────────────┐               │
            │  │ Controllers  │               │
            │  ├──────────────┤               │
            │  │ • Auth       │               │
            │  │ • Ride       │               │
            │  │ • App        │               │
            │  └──────┬───────┘               │
            │         │                       │
            │  ┌──────▼───────────────────┐   │
            │  │      Services            │   │
            │  ├──────────────────────────┤   │
            │  │ • User                   │   │
            │  │ • Ride                   │   │
            │  │ • Cost Calc              │   │
            │  │ • Google Distance        │   │
            │  │ • Mail                   │   │
            │  └──────┬───────────────────┘   │
            │         │                       │
            │  ┌──────▼───────────────────┐   │
            │  │ Repositories (MongoDB)   │   │
            │  └──────────────────────────┘   │
            │                                 │
            └─────────┬──────────┬────────────┘
                      │          │
              ┌───────▼──┐   ┌───▼──────────┐
              │ MongoDB  │   │ Google Maps  │
              │ Database │   │     API      │
              └──────────┘   └──────────────┘
```

## Prerequisites

Ensure you have the following installed:

- **Java Development Kit (JDK)**: Version 25 or higher
- **Apache Maven**: Version 3.6 or higher
- **Node.js**: Version 20 or higher, to build the React frontend
- **MongoDB**: Version 4.4 or higher (local or cloud instance)
- **Git**: For version control
- **Google Maps API Key**: With the Directions API enabled
- **SMTP Server Access**: For email OTP functionality

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Project
```

### 2. Build the Frontend

The React app in `frontend/` builds straight into `src/main/resources/static/`, which
Spring Boot serves. That folder is build output and is not committed, so build it first:

```bash
cd frontend
npm install
npm run build
cd ..
```

### 3. Build the Backend

```bash
mvn clean install
```

### 4. Car Mileage Data

`src/main/resources/data/cars_mileage.csv` lists the car models drivers can pick, in this format:

```csv
model,mileage_kmpl
Maruti Alto,22
Maruti Swift,20
Honda City,16
```

The frontend loads this list from `GET /rides/models`, so adding a row here adds a car to the app.

## Configuration

`src/main/resources/application.properties` contains no secrets. It reads them from
environment variables, or from a git-ignored `secrets.properties` file in the project root:

```bash
cp secrets.properties.example secrets.properties   # then fill in the values
```

| Name                  | Purpose                                              |
| --------------------- | ---------------------------------------------------- |
| `MONGODB_URI`         | MongoDB connection string                            |
| `GOOGLE_MAPS_API_KEY` | Google key with the Directions API enabled           |
| `MAIL_USERNAME`       | Gmail address that sends OTP emails                  |
| `MAIL_PASSWORD`       | Gmail app password                                   |
| `JWT_SECRET`          | Base64 of at least 64 random bytes (`openssl rand -base64 64`) |

Environment variables with the same names override `secrets.properties`.

Other settings in `application.properties`:

| Property                    | Default    | Meaning                                  |
| --------------------------- | ---------- | ---------------------------------------- |
| `fare.fuel-price-per-litre` | `100`      | Fuel price (₹/litre) used for fares      |
| `ride.max-passengers`       | `5`        | Max people per ride, driver included     |
| `jwt.expiration-ms`         | `86400000` | Token lifetime (24 hours)                |

## Running the Application

### Option 1: Maven

```bash
mvn spring-boot:run
```

### Option 2: Executable JAR

```bash
mvn clean package
java -jar target/Project-0.0.1-SNAPSHOT.jar
```

### Option 3: IDE (IntelliJ IDEA)

1. Import project as Maven project
2. Wait for dependencies to resolve
3. Locate main application class
4. Run the application

Open http://localhost:8080 for the app (run `npm run build` in `frontend/` first).

### Frontend Development

For hot reload while working on the UI, run the backend on :8080, then:

```bash
cd frontend
npm run dev
```

Open http://localhost:5173. Vite forwards `/auth` and `/rides` calls to the backend.

## Frontend

React 19 + TypeScript, built with Vite. No CSS framework: the design tokens and styles are in
`frontend/src/styles/`.

| Route        | Page                                                                    |
| ------------ | ----------------------------------------------------------------------- |
| `/login`     | Sign in                                                                 |
| `/register`  | Create an account                                                       |
| `/verify`    | Enter the emailed OTP, or request a new one                             |
| `/`          | Find a ride: pick points on the map, see matches, join                  |
| `/offer`     | Offer a ride: route, number of people, car model                        |
| `/my-rides`  | Every ride you've offered or joined                                     |
| `/ride/:id`  | One ride: live seats while open, the fare split once complete           |
| `/account`   | Profile, sign out, delete account                                       |

`AppController` forwards each of these paths to `index.html`, so reloading a page works. Add new
routes in both places (and to `SecurityConfig`).

- **Maps**: Leaflet with OpenStreetMap tiles, shown in greyscale to match the UI.
- **Place names**: OpenStreetMap's Nominatim service, limited to 1 request per second and cached in the browser, as its usage policy requires.
- **Theme**: follows the device's light or dark setting; the toggle in the top bar overrides it.
- **Photos**: real photographs from Wikimedia Commons, in `frontend/public/photos/`. Each is credited where it appears:

| File                   | Photo                               | Author             | Licence      |
| ---------------------- | ----------------------------------- | ------------------ | ------------ |
| `underpass-night.jpg`  | Mekhri Circle underpass, Bengaluru  | Prateek Karandikar | CC BY-SA 3.0 |
| `expressway-night.jpg` | Ahmedabad–Vadodara Expressway       | Ridham Nagralawala | CC0          |
| `signal-dusk.jpg`      | Egipura signal, Bengaluru           | psubhashish        | CC BY-SA 3.0 |
| `expressway-day.jpg`   | Samruddhi Expressway, Maharashtra   | Amitbalani         | CC0          |

## API Documentation

### Authentication Endpoints

#### Register User

```http
POST /auth/register
```

**Query Parameters:**

| Parameter | Type   | Required | Description                  |
| --------- | ------ | -------- | ---------------------------- |
| username  | string | Yes      | Unique username              |
| email     | string | Yes      | Valid email for OTP          |
| password  | string | Yes      | Password (max 12 characters) |
| gender    | string | Yes      | "male" or "female"           |

#### Verify OTP

```http
POST /auth/verify
```

**Query Parameters:**

| Parameter | Type    | Required | Description               |
| --------- | ------- | -------- | ------------------------- |
| userId    | string  | Yes      | User ID from registration |
| otp       | integer | Yes      | 4-digit OTP from email    |

The OTP expires after 5 minutes and allows 5 wrong attempts.

#### Resend OTP

```http
POST /auth/resend-otp
```

| Parameter | Type   | Required | Description                         |
| --------- | ------ | -------- | ----------------------------------- |
| userId    | string | Yes      | User ID from registration           |

Sends a new OTP (at most once every 60 seconds) and resets the attempt count.

#### Login

```http
POST /auth/login
```

**Query Parameters:**

| Parameter | Type   | Required | Description         |
| --------- | ------ | -------- | ------------------- |
| username  | string | Yes      | Registered username |
| password  | string | Yes      | User password       |

**Response:**

```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiJqb2huZG9lIiwiaWF0IjoxNjE2MjM5MDIyfQ.signature",
  "userId": "507f1f77bcf86cd799439011"
}
```

#### Get User Details

```http
GET /auth/getdetailes
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| userId    | string | Yes      | User ID     |

#### Delete Account

```http
POST /auth/deleteaccount
```

**Query Parameters:**

| Parameter | Type   | Required | Description               |
| --------- | ------ | -------- | ------------------------- |
| username  | string | Yes      | Username                  |
| password  | string | Yes      | Password for verification |

---

### Ride Management Endpoints

#### Create Ride

```http
POST /rides/
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter       | Type    | Required | Description                       |
| --------------- | ------- | -------- | --------------------------------- |
| totalPassengers | integer | Yes      | Max passengers (including driver) |
| fromlatitude    | double  | Yes      | Start latitude (-90 to 90)        |
| fromlongitude   | double  | Yes      | Start longitude (-180 to 180)     |
| tolatitude      | double  | Yes      | Destination latitude              |
| tolongitude     | double  | Yes      | Destination longitude             |
| model           | string  | Yes      | Car model from CSV                |

#### Car Models

```http
GET /rides/models
```

Returns `{ "models": [...], "maxPassengers": 5 }`, the car models from `cars_mileage.csv` and the ride size limit.

#### Ride Members

```http
GET /rides/members?rideId=<id>
```

The people in a ride, in join order (the first is the driver): `userId`, `username`, `role`, and `you`. Members only.

#### Find Available Rides

```http
GET /rides/find
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter     | Type    | Required | Description                  |
| ------------- | ------- | -------- | ---------------------------- |
| fromlatitude  | double  | Yes      | User's start latitude        |
| fromlongitude | double  | Yes      | User's start longitude       |
| tolatitude    | double  | Yes      | User's destination latitude  |
| tolongitude   | double  | Yes      | User's destination longitude |
| safety        | boolean | Yes      | Filter for female-only rides |

**Response:**

```json
[
  {
    "id": "507f1f77bcf86cd799439022",
    "from": [{ "latitude": 40.7128, "longitude": -74.006 }],
    "to": [{ "latitude": 40.7589, "longitude": -73.9851 }],
    "totalPassengers": 3,
    "status": "ONGOING",
    "model": "toyota_camry",
    "users": ["507f1f77bcf86cd799439011"]
  }
]
```

#### Join Ride

```http
PUT /rides/add
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter     | Type   | Required | Description                  |
| ------------- | ------ | -------- | ---------------------------- |
| rideId        | string | Yes      | ID of ride to join           |
| fromlatitude  | double | Yes      | Passenger's start latitude   |
| fromlongitude | double | Yes      | Passenger's start longitude  |
| tolatitude    | double | Yes      | Passenger's destination lat  |
| tolongitude   | double | Yes      | Passenger's destination long |

#### Get Ride Details

```http
GET /rides/
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| rideId    | string | Yes      | Ride ID     |

#### Get My Rides

```http
GET /rides/mine
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

Returns all rides where the authenticated user is a participant.

#### Calculate Costs

```http
GET /rides/cost
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| rideId    | string | Yes      | Ride ID     |

**Response:**

```json
{
  "passenger_shashank": 225.38,
  "passenger_keyur": -225.38
}
```

`Note`: Positive values indicate amount to pay, negative values indicate amount to receive

#### Complete Ride

```http
PUT /rides/update/status
```

**Headers:**

```
Authorization: Bearer <jwt_token>
```

**Query Parameters:**

| Parameter | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| rideId    | string | Yes      | Ride ID     |

## Security

### Authentication Flow

1. **Registration** → OTP sent to email
2. **Email Verification** → Account activated
3. **Login** → JWT token issued (24h validity)
4. **Protected Routes** → Token required in Authorization header

### JWT Token Usage

Include the token in request headers:

```
Authorization: Bearer eyJhbGciOiJIUzUxMiJ9...
```

### Password Security

- Passwords are hashed using BCrypt
- Maximum length: 12 characters
- Stored securely in MongoDB

### Safety Features

- **Female-only Rides**: Female users can filter for women-only rides
- **Geographic Validation**: Matches within 2.5km radius
- **Single Ride Constraint**: Users cannot join multiple ongoing rides
- **Capacity Management**: Prevents ride overbooking

## Cost Calculation

### Algorithm Overview

Fuel-cost sharing. Fuel cost per km = fuel price ÷ car mileage (km/l, from the CSV).

1. **Shortest route**: the app tries every valid pickup/drop-off order (each passenger is picked up before being dropped off) and keeps the shortest driving route from the driver's start to the driver's end.
2. **Base cost**: the driver's own route (start → end) costs `own km × ₹/km`. Everyone in the car, driver included, pays an equal share.
3. **Detour cost**: the extra distance (`shortest route − own route`) costs `extra km × ₹/km`. Passengers split it in proportion to the detour each one causes (how much shorter the best route would be without them).
4. **Settlement**: each passenger pays their base share plus detour share; the driver receives the total, shown as a negative amount. All amounts sum to zero.

## Project Structure

```
src/main/java/com/example/Project/
├── controller/
│   ├── AuthController.java          # Authentication endpoints
│   ├── RideController.java          # Ride management endpoints
│   └── AppController.java           # Serves the React app for its page routes
├── models/
│   ├── User.java                    # User entity model
│   ├── Ride.java                    # Ride entity model
│   ├── Location.java                # Geographic location model
│   ├── Gender.java                  # Gender enumeration
│   └── Status.java                  # Ride status enumeration
├── repository/
│   ├── UserRepository.java          # User data access
│   └── RideRepository.java          # Ride data access
├── service/
│   ├── UserService.java             # User business logic
│   ├── RideService.java             # Ride management logic
│   ├── CalcCostService.java         # Cost calculation algorithm
│   ├── GoogleDistanceService.java   # Google Maps integration
│   ├── ModelsMileageService.java    # Car mileage data service
│   ├── GeoService.java              # Geographic calculations
│   └── MailService.java             # Email notification service
├── security/
│   ├── SecurityConfig.java          # Spring Security configuration
│   ├── JwtUtil.java                 # JWT token utilities
│   └── JwtAuthenticationFilter.java # JWT request filter
└── resources/
    ├── application.properties       # Application configuration
    ├── data/
    │   └── cars_mileage.csv         # Car fuel efficiency data
    └── static/                      # React build output (npm run build), not committed

frontend/
├── public/photos/                   # Wikimedia Commons photographs
└── src/
    ├── App.tsx                      # Routes
    ├── components/                  # Window, rows, maps, top bar
    ├── lib/                         # API client, auth, theme, place lookup
    ├── pages/                       # One file per screen
    └── styles/                      # Tokens, components, layout
```

</div>
