package com.trajectory.details;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.YearMonth;

import static org.assertj.core.api.Assertions.assertThat;

class YearMonthConverterTest {

    private final YearMonthConverter converter = new YearMonthConverter();

    @Test
    @DisplayName("a month is stored as the first of the month and read back (BR-21)")
    void roundTrip() {
        assertThat(converter.convertToDatabaseColumn(YearMonth.of(2026, 3))).isEqualTo(LocalDate.of(2026, 3, 1));
        assertThat(converter.convertToEntityAttribute(LocalDate.of(2026, 3, 1))).isEqualTo(YearMonth.of(2026, 3));
        assertThat(converter.convertToDatabaseColumn(null)).isNull();
        assertThat(converter.convertToEntityAttribute(null)).isNull();
    }
}
