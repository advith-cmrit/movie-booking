package com.advith.moviebooking;

import com.advith.moviebooking.dto.BookingRequest;
import com.advith.moviebooking.dto.ShowRequest;
import com.advith.moviebooking.entity.Booking;
import com.advith.moviebooking.entity.Movie;
import com.advith.moviebooking.entity.Show;
import com.advith.moviebooking.repository.*;
import com.advith.moviebooking.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class BookingConcurrencyTest {

    @Autowired MovieService movieService;
    @Autowired ShowService showService;
    @Autowired BookingService bookingService;
    @Autowired MovieRepository movieRepository;
    @Autowired ShowRepository showRepository;
    @Autowired SeatRepository seatRepository;
    @Autowired BookingRepository bookingRepository;

    @Test
    void onlyOneUserCanBookTheSameSeat() throws Exception {
        Movie movie = new Movie();
        movie.setTitle("Test Movie");
        movie.setLanguage("Kannada");
        movie.setDurationMinutes(120);
        movie = movieService.addMovie(movie);
        Show show = showService.addShow(new ShowRequest(movie.getId(),
                LocalDateTime.now().plusDays(1), BigDecimal.valueOf(200), 1, 1));

        int users = 10;
        ExecutorService pool = Executors.newFixedThreadPool(users);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Booking>> results = new ArrayList<>();
        List<Booking> booked = new ArrayList<>();

        try {
            for (int i = 0; i < users; i++) {
                String email = "user" + i + "@test.com";
                results.add(pool.submit(() -> {
                    start.await(); // everyone waits here
                    try {
                        return bookingService.book(
                                new BookingRequest(show.getId(), Set.of("A1")), email);
                    } catch (ResponseStatusException e) {
                        return null; // seat already booked
                    }
                }));
            }
            start.countDown(); // all 10 go together

            for (Future<Booking> result : results) {
                Booking booking = result.get();
                if (booking != null) booked.add(booking);
            }
            System.out.println("Successful bookings: " + booked.size());
            assertEquals(1, booked.size());
        } finally {
            pool.shutdown();
            // remove the test data
            booked.forEach(b -> bookingRepository.deleteById(b.getId()));
            seatRepository.deleteAll(showService.getSeats(show.getId()));
            showRepository.deleteById(show.getId());
            movieRepository.deleteById(movie.getId());
        }
    }
}