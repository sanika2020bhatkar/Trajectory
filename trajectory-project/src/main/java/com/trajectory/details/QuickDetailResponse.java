package com.trajectory.details;

public record QuickDetailResponse(Long id, String label, String value, int position) {

    static QuickDetailResponse from(QuickDetail detail) {
        return new QuickDetailResponse(detail.getId(), detail.getLabel(), detail.getValue(), detail.getPosition());
    }
}
