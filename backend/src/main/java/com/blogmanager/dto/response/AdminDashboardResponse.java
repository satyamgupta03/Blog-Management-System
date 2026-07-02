package com.blogmanager.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardResponse {

    private long totalUsers;
    private long totalBlogs;
    private long publishedBlogs;
    private long draftBlogs;
    private List<CategoryCount> topCategories;
    private List<AuthorCount> mostActiveAuthors;
    private List<MonthlyCount> monthlyBlogPosts;
    private List<MonthlyCount> monthlyUserRegistrations;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryCount {
        private String category;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthorCount {
        private String authorId;
        private String authorUsername;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyCount {
        private String month;
        private long count;
    }
}
