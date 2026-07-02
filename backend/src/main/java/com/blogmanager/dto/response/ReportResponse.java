package com.blogmanager.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public final class ReportResponse {

    private ReportResponse() {}

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryBlogCount {
        private String category;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthorStats {
        private String authorId;
        private String authorUsername;
        private long blogCount;
        private long totalViews;
        private long totalLikes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CommentedBlog {
        private String postId;
        private String title;
        private String slug;
        private String authorUsername;
        private long commentCount;
        private long viewCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyBlogCount {
        private String month;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActiveUser {
        private String userId;
        private String username;
        private long commentCount;
        private long blogCount;
        private long activityScore;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AverageComments {
        private long totalBlogs;
        private long totalComments;
        private double average;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TrendingBlog {
        private String postId;
        private String title;
        private String slug;
        private String authorUsername;
        private long viewCount;
        private long likeCount;
        private long commentCount;
        private double trendingScore;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecentBlog {
        private String postId;
        private String title;
        private String slug;
        private String authorUsername;
        private String coverImageUrl;
        private LocalDateTime publishedAt;
        private long viewCount;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReportsSummary {
        private List<CategoryBlogCount> blogsPerCategory;
        private List<AuthorStats> topAuthors;
        private List<CommentedBlog> mostCommentedBlogs;
        private List<MonthlyBlogCount> monthlyPublishedBlogs;
        private List<ActiveUser> activeUsers;
        private AverageComments averageCommentsPerBlog;
        private List<TrendingBlog> trendingBlogs;
        private List<RecentBlog> recentlyPublishedBlogs;
    }
}
