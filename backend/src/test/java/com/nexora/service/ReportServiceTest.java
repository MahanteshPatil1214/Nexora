package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.nexora.dto.ReportSummaryResponse;
import com.nexora.entity.Priority;
import com.nexora.entity.RequestStatus;
import com.nexora.repository.RequestRepository;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    @Mock
    private RequestRepository requestRepository;

    private ReportService reportService;

    @BeforeEach
    void setUp() {
        reportService = new ReportService(requestRepository);
    }

    @Test
    void summary_includesEveryStatusAndTotalsThem() {
        when(requestRepository.countByStatus()).thenReturn(List.of(
                new Object[]{RequestStatus.OPEN, 4L},
                new Object[]{RequestStatus.IN_PROGRESS, 2L},
                new Object[]{RequestStatus.CLOSED, 5L}
        ));
        when(requestRepository.countByPriority()).thenReturn(List.of());
        when(requestRepository.countByCategory()).thenReturn(List.of());

        ReportSummaryResponse response = reportService.summary();

        assertThat(response.total()).isEqualTo(11);
        assertThat(response.byStatus()).containsExactlyEntriesOf(expectedStatuses(4, 0, 2, 0, 5, 0, 0, 0));
        assertThat(response.byStatus().keySet())
                .containsExactly("OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED", "CANCELLED", "REOPENED");
    }

    @Test
    void summary_returnsZerosWhenThereAreNoRequests() {
        when(requestRepository.countByStatus()).thenReturn(List.of());
        when(requestRepository.countByPriority()).thenReturn(List.of());
        when(requestRepository.countByCategory()).thenReturn(List.of());

        ReportSummaryResponse response = reportService.summary();

        assertThat(response.total()).isZero();
        assertThat(response.byStatus()).hasSize(RequestStatus.values().length);
        assertThat(response.byStatus().values()).allMatch(count -> count == 0L);
        assertThat(response.byPriority()).hasSize(Priority.values().length);
        assertThat(response.byPriority().values()).allMatch(count -> count == 0L);
        assertThat(response.byCategory()).isEmpty();
    }

    @Test
    void summary_includesPriorityAndCategoryCounts() {
        when(requestRepository.countByStatus()).thenReturn(List.<Object[]>of(new Object[]{RequestStatus.OPEN, 7L}));
        when(requestRepository.countByPriority()).thenReturn(List.of(
                new Object[]{Priority.HIGH, 3L},
                new Object[]{Priority.CRITICAL, 1L}
        ));
        when(requestRepository.countByCategory()).thenReturn(List.of(
                new Object[]{3L, "Electrical", "Facilities", 5L},
                new Object[]{1L, "Network", "IT", 2L}
        ));

        ReportSummaryResponse response = reportService.summary();

        assertThat(response.byPriority()).containsExactly(
                org.assertj.core.data.MapEntry.entry("LOW", 0L),
                org.assertj.core.data.MapEntry.entry("MEDIUM", 0L),
                org.assertj.core.data.MapEntry.entry("HIGH", 3L),
                org.assertj.core.data.MapEntry.entry("CRITICAL", 1L)
        );
        assertThat(response.byCategory()).containsExactly(
                new ReportSummaryResponse.CategoryCount(3L, "Electrical", "Facilities", 5L),
                new ReportSummaryResponse.CategoryCount(1L, "Network", "IT", 2L)
        );
    }

    private static java.util.Map<String, Long> expectedStatuses(long open, long assigned, long inProgress,
                                                                 long resolved, long closed, long rejected,
                                                                 long cancelled, long reopened) {
        java.util.Map<String, Long> map = new java.util.LinkedHashMap<>();
        map.put("OPEN", open);
        map.put("ASSIGNED", assigned);
        map.put("IN_PROGRESS", inProgress);
        map.put("RESOLVED", resolved);
        map.put("CLOSED", closed);
        map.put("REJECTED", rejected);
        map.put("CANCELLED", cancelled);
        map.put("REOPENED", reopened);
        return map;
    }
}
