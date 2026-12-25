package com.advith.moviebooking.controller;

import com.advith.moviebooking.dto.ShowRequest;
import com.advith.moviebooking.entity.Seat;
import com.advith.moviebooking.entity.Show;
import com.advith.moviebooking.service.ShowService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/shows")
@RequiredArgsConstructor
public class ShowController {

    private final ShowService showService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Show addShow(@Valid @RequestBody ShowRequest request) {
        return showService.addShow(request);
    }

    @GetMapping
    public List<Show> getShows(@RequestParam Long movieId) {
        return showService.getShows(movieId);
    }

    @GetMapping("/{id}/seats")
    public List<Seat> getSeats(@PathVariable Long id) {
        return showService.getSeats(id);
    }
}