package com.nexora.controller;

import com.nexora.dto.RecurringIssueResponse;
import com.nexora.dto.ReportSummaryResponse;
import com.nexora.dto.TechnicianWorkloadResponse;
import com.nexora.service.ReportService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/summary")
    public ReportSummaryResponse summary() {
        return reportService.summary();
    }

    @GetMapping("/workload")
    public List<TechnicianWorkloadResponse> workload() {
        return reportService.workload();
    }

    @GetMapping("/recurring")
    public List<RecurringIssueResponse> recurring(@RequestParam(defaultValue = "2") long minCount) {
        return reportService.recurring(minCount);
    }
}
