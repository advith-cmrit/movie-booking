package com.advith.moviebooking.dto;

import jakarta.validation.constraints.*;
import java.util.Set;

public record BookingRequest(
        @NotNull Long showId,
        @NotEmpty Set<String> seatNumbers
) {
}