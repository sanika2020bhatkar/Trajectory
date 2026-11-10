package com.trajectory.history;

import com.trajectory.application.ApplicationStatus;
import com.trajectory.application.JobApplication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class StatusHistoryService {

    private final StatusHistoryRepository historyRepository;

    public StatusHistoryService(StatusHistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    @Transactional
    public void record(JobApplication application, ApplicationStatus fromStatus,
                       ApplicationStatus toStatus, String note) {
        historyRepository.save(new StatusHistory(application, fromStatus, toStatus, note));
    }

    @Transactional(readOnly = true)
    public List<HistoryEntry> getTimeline(Long applicationId) {
        return historyRepository.findByApplicationIdOrderByChangedAtAscIdAsc(applicationId).stream()
                .map(HistoryEntry::from)
                .toList();
    }
}