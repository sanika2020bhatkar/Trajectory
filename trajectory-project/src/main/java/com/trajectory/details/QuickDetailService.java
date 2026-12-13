package com.trajectory.details;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.MyDetailsLimitReachedException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Quick details: label + value pairs in the user's own order (FR-DET-02, BR-16, BR-19, BR-20). */
@Service
public class QuickDetailService {

    static final int MAX_QUICK_DETAILS = 50;

    private final QuickDetailRepository repository;
    private final UserRepository userRepository;

    public QuickDetailService(QuickDetailRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<QuickDetailResponse> list(Long userId) {
        return toResponses(repository.findAllByUserIdOrderByPositionAscIdAsc(userId));
    }

    /** Adds a quick detail at the end (BR-19). */
    @Transactional
    public QuickDetailResponse create(Long userId, QuickDetailRequest request) {
        Clean clean = clean(request);
        long count = repository.countByUserId(userId);
        if (count >= MAX_QUICK_DETAILS) {
            throw new MyDetailsLimitReachedException("You can keep up to 50 quick details. Delete one to add another.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        QuickDetail saved = repository.save(new QuickDetail(user, clean.label(), clean.value(), (int) count));
        return QuickDetailResponse.from(saved);
    }

    @Transactional
    public QuickDetailResponse update(Long userId, Long id, QuickDetailRequest request) {
        QuickDetail detail = findOwned(userId, id);
        Clean clean = clean(request);
        detail.setLabel(clean.label());
        detail.setValue(clean.value());
        return QuickDetailResponse.from(detail);
    }

    /** Deletes one, then closes the gap so positions stay 0, 1, 2, ... */
    @Transactional
    public void delete(Long userId, Long id) {
        QuickDetail detail = findOwned(userId, id);
        repository.delete(detail);
        List<QuickDetail> rest = repository.findAllByUserIdOrderByPositionAscIdAsc(userId).stream()
                .filter(other -> !other.getId().equals(id))
                .toList();
        renumber(rest);
    }

    /** Saves a new order. The list must hold each of the user's IDs exactly once. */
    @Transactional
    public List<QuickDetailResponse> reorder(Long userId, QuickDetailOrderRequest request) {
        List<QuickDetail> current = repository.findAllByUserIdOrderByPositionAscIdAsc(userId);
        Map<Long, QuickDetail> byId = current.stream()
                .collect(Collectors.toMap(QuickDetail::getId, Function.identity()));
        List<Long> ids = request.ids();
        boolean sameItems = ids.size() == current.size()
                && ids.stream().noneMatch(Objects::isNull)
                && new HashSet<>(ids).size() == ids.size()
                && byId.keySet().containsAll(ids);
        if (!sameItems) {
            throw new ValidationFailedException(List.of(new FieldErrorDetail("ids",
                    "The new order must list each of your quick details exactly once. Reload the page and try again.")));
        }
        List<QuickDetail> ordered = ids.stream().map(byId::get).toList();
        renumber(ordered);
        return toResponses(ordered);
    }

    private QuickDetail findOwned(Long userId, Long id) {
        // Another user's quick detail looks exactly like a missing one (BR-01).
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Quick detail not found."));
    }

    private static void renumber(List<QuickDetail> ordered) {
        for (int i = 0; i < ordered.size(); i++) {
            ordered.get(i).setPosition(i);
        }
    }

    /** Trims both fields and refuses government IDs and passwords (BR-20). */
    private static Clean clean(QuickDetailRequest request) {
        String label = request.label().strip();
        String value = request.value().strip();
        List<FieldErrorDetail> errors = new ArrayList<>();
        SensitiveDataGuard.checkLabel("label", label, errors);
        SensitiveDataGuard.checkValue("value", value, errors);
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
        return new Clean(label, value);
    }

    private static List<QuickDetailResponse> toResponses(List<QuickDetail> details) {
        return details.stream().map(QuickDetailResponse::from).toList();
    }

    private record Clean(String label, String value) {
    }
}
