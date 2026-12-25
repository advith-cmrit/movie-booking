package com.advith.moviebooking.repository;

import com.advith.moviebooking.entity.Seat;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface SeatRepository extends JpaRepository<Seat, Long> {

    List<Seat> findByShowIdOrderById(Long showId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Seat s where s.show.id = :showId and s.seatNumber in :seatNumbers order by s.id")
    List<Seat> findAndLock(@Param("showId") Long showId,
                           @Param("seatNumbers") Collection<String> seatNumbers);
}