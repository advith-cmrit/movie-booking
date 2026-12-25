package com.advith.moviebooking.service;

import com.advith.moviebooking.dto.ShowRequest;
import com.advith.moviebooking.entity.Seat;
import com.advith.moviebooking.entity.Show;
import com.advith.moviebooking.repository.SeatRepository;
import com.advith.moviebooking.repository.ShowRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ShowService {

    private final ShowRepository showRepository;
    private final SeatRepository seatRepository;
    private final MovieService movieService;

    @Transactional
    public Show addShow(ShowRequest request) {
        Show show = new Show();
        show.setMovie(movieService.getMovie(request.movieId()));
        show.setShowTime(request.showTime());
        show.setPrice(request.price());
        showRepository.save(show);

        List<Seat> seats = new ArrayList<>();
        for (int r = 0; r < request.rows(); r++) {
            for (int n = 1; n <= request.seatsPerRow(); n++) {
                Seat seat = new Seat();
                seat.setShow(show);
                seat.setSeatNumber((char) ('A' + r) + String.valueOf(n));
                seats.add(seat);
            }
        }
        seatRepository.saveAll(seats);
        return show;
    }

    public List<Show> getShows(Long movieId) {
        return showRepository.findByMovieId(movieId);
    }

    public List<Seat> getSeats(Long showId) {
        return seatRepository.findByShowIdOrderById(showId);
    }
}