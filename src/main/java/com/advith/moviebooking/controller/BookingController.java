package com.advith.moviebooking.controller;

import java.util.List;
import java.security.Principal;
import com.advith.moviebooking.dto.BookingRequest;
import com.advith.moviebooking.entity.Booking;
import com.advith.moviebooking.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Booking book(@Valid @RequestBody BookingRequest request, Principal principal) {
        return bookingService.book(request, principal.getName());
    }
    @GetMapping
    public List<Booking> getMyBookings(Principal principal) {
        return bookingService.getMyBookings(principal.getName());
    }
}