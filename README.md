# Movie Ticket Booking System

A full-stack web app to browse movies, choose seats and book tickets, with JWT login and protection against double booking.

## Tech Stack
Java 21, Spring Boot, Spring Data JPA, Spring Security, JWT, MySQL, JUnit, HTML, CSS, JavaScript

## Features
- Register and login with JWT; passwords stored as BCrypt hashes
- Role-based access: admins add movies and shows, users book seats
- Seats are created automatically for each show
- Pessimistic locking prevents double booking, tested with 10 simultaneous requests

## APIs
| Method | URL | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/movies | Public |
| POST | /api/movies | Admin |
| GET | /api/shows?movieId=1 | Public |
| POST | /api/shows | Admin |
| GET | /api/shows/{id}/seats | Public |
| POST | /api/bookings | Logged-in user |

## How to Run
1. Create a MySQL database named `movie_booking`
2. Create `secret.properties` next to `pom.xml`:
   ```properties
   spring.datasource.password=your_password
   app.jwt.secret=at_least_40_random_characters
   ```
3. Run `MovieBookingApplication`
4. 4. Open `http://localhost:8080`