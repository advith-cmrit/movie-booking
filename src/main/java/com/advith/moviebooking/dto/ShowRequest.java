package com.advith.moviebooking.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ShowRequest(
        @NotNull Long movieId,
        @NotNull @Future LocalDateTime showTime,
        @NotNull @Positive BigDecimal price,
        @Min(1) @Max(26) int rows,
        @Min(1) @Max(20) int seatsPerRow
) {
}