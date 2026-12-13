package com.trajectory.autofill;

import com.trajectory.common.exception.AutofillLimitReachedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;

/**
 * The daily limit on link auto-fills (BR-17). "Today" comes from the app's clock (Asia/Kolkata by default).
 * Kept apart from AutofillService so the count is saved in its own short transaction, before the page is opened.
 */
@Service
public class AutofillUsageService {

    private final AutofillUsageRepository repository;
    private final Clock clock;
    private final int dailyLimit;

    public AutofillUsageService(AutofillUsageRepository repository, Clock clock,
                                @Value("${app.autofill.daily-limit:10}") int dailyLimit) {
        this.repository = repository;
        this.clock = clock;
        this.dailyLimit = dailyLimit;
    }

    public int getDailyLimit() {
        return dailyLimit;
    }

    /**
     * Counts one link fill and returns how many are left today. Over the limit, the exception rolls the
     * transaction back, so the count stays at the limit. The row lock from the INSERT makes a second request
     * at the same moment wait until this one is done.
     */
    @Transactional
    public int recordLinkFill(Long userId) {
        LocalDate today = LocalDate.now(clock);
        repository.addOne(userId, today);
        int used = repository.findCount(userId, today).orElse(0);
        if (used > dailyLimit) {
            throw new AutofillLimitReachedException("You've used today's " + dailyLimit
                    + " link auto-fills. Paste the job description instead, or try a link again tomorrow.");
        }
        return dailyLimit - used;
    }

    @Transactional(readOnly = true)
    public int linkFillsLeftToday(Long userId) {
        int used = repository.findCount(userId, LocalDate.now(clock)).orElse(0);
        return Math.max(0, dailyLimit - used);
    }
}
