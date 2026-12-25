package com.advith.moviebooking.service;

import com.advith.moviebooking.dto.BookingRequest;
import com.advith.moviebooking.entity.Booking;
import com.advith.moviebooking.entity.Seat;
import com.advith.moviebooking.entity.Show;
import com.advith.moviebooking.repository.BookingRepository;
import com.advith.moviebooking.repository.SeatRepository;
import com.advith.moviebooking.repository.ShowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final SeatRepository seatRepository;
    private final ShowRepository showRepository;

    @Transactional
    public Booking book(BookingRequest request, String userEmail) {
        Show show = showRepository.findById(request.showId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Show not found"));

        // lock the seats: anyone else wanting them must wait here
        List<Seat> seats = seatRepository.findAndLock(show.getId(), request.seatNumbers());

        if (seats.size() != request.seatNumbers().size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Seat not found");
        }
        if (seats.stream().anyMatch(Seat::isBooked)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Seat already booked");
        }

        seats.forEach(seat -> seat.setBooked(true));

        Booking booking = new Booking();
        booking.setUserEmail(userEmail);
        booking.setShow(show);
        booking.setSeats(seats);
        booking.setTotalAmount(show.getPrice().multiply(BigDecimal.valueOf(seats.size())));
        booking.setBookedAt(LocalDateTime.now());
        return bookingRepository.save(booking);
    }
    public List<Booking> getMyBookings(String userEmail) {
        return bookingRepository.findByUserEmailOrderByIdDesc(userEmail);
    }
}