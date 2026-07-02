package com.blogmanager.controller;

import com.blogmanager.dto.response.ApiResponse;
import com.blogmanager.dto.response.ReportResponse;
import com.blogmanager.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "MongoDB aggregation-based analytics reports")
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Get all reports combined (Admin only)")
    public ResponseEntity<ApiResponse<ReportResponse.ReportsSummary>> getSummary() {
        return ResponseEntity.ok(ApiResponse.success(reportService.getAllReports()));
    }

    @GetMapping("/blogs-per-category")
    @Operation(summary = "1. Total blogs per category")
    public ResponseEntity<ApiResponse<List<ReportResponse.CategoryBlogCount>>> blogsPerCategory() {
        return ResponseEntity.ok(ApiResponse.success(reportService.blogsPerCategory()));
    }

    @GetMapping("/top-authors")
    @Operation(summary = "2. Top authors by blog count")
    public ResponseEntity<ApiResponse<List<ReportResponse.AuthorStats>>> topAuthors(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(reportService.topAuthors(limit)));
    }

    @GetMapping("/most-commented-blogs")
    @Operation(summary = "3. Most commented blogs")
    public ResponseEntity<ApiResponse<List<ReportResponse.CommentedBlog>>> mostCommentedBlogs(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(reportService.mostCommentedBlogs(limit)));
    }

    @GetMapping("/monthly-published-blogs")
    @Operation(summary = "4. Monthly published blogs (last 12 months)")
    public ResponseEntity<ApiResponse<List<ReportResponse.MonthlyBlogCount>>> monthlyPublishedBlogs() {
        return ResponseEntity.ok(ApiResponse.success(reportService.monthlyPublishedBlogs()));
    }

    @GetMapping("/active-users")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "5. Active users by activity score (Admin only)")
    public ResponseEntity<ApiResponse<List<ReportResponse.ActiveUser>>> activeUsers(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(reportService.activeUsers(limit)));
    }

    @GetMapping("/average-comments-per-blog")
    @Operation(summary = "6. Average comments per blog")
    public ResponseEntity<ApiResponse<ReportResponse.AverageComments>> averageCommentsPerBlog() {
        return ResponseEntity.ok(ApiResponse.success(reportService.averageCommentsPerBlog()));
    }

    @GetMapping("/trending-blogs")
    @Operation(summary = "7. Trending blogs by weighted score")
    public ResponseEntity<ApiResponse<List<ReportResponse.TrendingBlog>>> trendingBlogs(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(reportService.trendingBlogs(limit)));
    }

    @GetMapping("/recently-published-blogs")
    @Operation(summary = "8. Recently published blogs")
    public ResponseEntity<ApiResponse<List<ReportResponse.RecentBlog>>> recentlyPublishedBlogs(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.success(reportService.recentlyPublishedBlogs(limit)));
    }
}
