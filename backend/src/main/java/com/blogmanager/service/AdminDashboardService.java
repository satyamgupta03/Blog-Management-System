package com.blogmanager.service;

import com.blogmanager.dto.response.AdminDashboardResponse;
import com.blogmanager.dto.response.AdminDashboardResponse.AuthorCount;
import com.blogmanager.dto.response.AdminDashboardResponse.CategoryCount;
import com.blogmanager.dto.response.AdminDashboardResponse.MonthlyCount;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationOperation;
import org.springframework.data.mongodb.core.aggregation.AggregationOperationContext;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminDashboardService {

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final int MONTH_RANGE = 12;

    private final MongoTemplate mongoTemplate;

    public AdminDashboardResponse getDashboard() {
        long totalUsers = mongoTemplate.count(new org.springframework.data.mongodb.core.query.Query(), "users");
        long totalBlogs = mongoTemplate.count(new org.springframework.data.mongodb.core.query.Query(), "posts");
        long publishedBlogs = mongoTemplate.count(
                new org.springframework.data.mongodb.core.query.Query(
                        Criteria.where("status").is("PUBLISHED")), "posts");
        long draftBlogs = mongoTemplate.count(
                new org.springframework.data.mongodb.core.query.Query(
                        Criteria.where("status").is("DRAFT")), "posts");

        return AdminDashboardResponse.builder()
                .totalUsers(totalUsers)
                .totalBlogs(totalBlogs)
                .publishedBlogs(publishedBlogs)
                .draftBlogs(draftBlogs)
                .topCategories(topCategories(10))
                .mostActiveAuthors(mostActiveAuthors(10))
                .monthlyBlogPosts(monthlyBlogPosts())
                .monthlyUserRegistrations(monthlyUserRegistrations())
                .build();
    }

    private List<CategoryCount> topCategories(int limit) {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("categories").exists(true).ne(List.of())),
                Aggregation.unwind("categories"),
                Aggregation.group("categories").count().as("count"),
                Aggregation.sort(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "count")),
                Aggregation.limit(limit),
                Aggregation.project("count").and("_id").as("category")
        );

        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        List<CategoryCount> out = new ArrayList<>();
        for (Document d : docs) {
            Object cat = d.get("category");
            if (cat == null) continue;
            out.add(CategoryCount.builder()
                    .category(cat.toString())
                    .count(((Number) d.get("count")).longValue())
                    .build());
        }
        return out;
    }

    private List<AuthorCount> mostActiveAuthors(int limit) {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.group("authorId")
                        .count().as("count")
                        .first("authorUsername").as("authorUsername"),
                Aggregation.sort(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "count")),
                Aggregation.limit(limit),
                Aggregation.project("count", "authorUsername").and("_id").as("authorId")
        );

        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        List<AuthorCount> out = new ArrayList<>();
        for (Document d : docs) {
            Object id = d.get("authorId");
            if (id == null) continue;
            out.add(AuthorCount.builder()
                    .authorId(id.toString())
                    .authorUsername((String) d.get("authorUsername"))
                    .count(((Number) d.get("count")).longValue())
                    .build());
        }
        return out;
    }

    private List<MonthlyCount> monthlyBlogPosts() {
        LocalDateTime start = YearMonth.now().minusMonths(MONTH_RANGE - 1L).atDay(1).atStartOfDay();
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("createdAt").gte(start)),
                monthProjectOperation(),
                Aggregation.group("month").count().as("count"),
                Aggregation.sort(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.ASC, "_id"))
        );

        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        return fillMissingMonths(docs);
    }

    private List<MonthlyCount> monthlyUserRegistrations() {
        LocalDateTime start = YearMonth.now().minusMonths(MONTH_RANGE - 1L).atDay(1).atStartOfDay();
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("createdAt").gte(start)),
                monthProjectOperation(),
                Aggregation.group("month").count().as("count"),
                Aggregation.sort(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.ASC, "_id"))
        );

        List<Document> docs = mongoTemplate.aggregate(agg, "users", Document.class).getMappedResults();
        return fillMissingMonths(docs);
    }

    private AggregationOperation monthProjectOperation() {
        return new AggregationOperation() {
            @Override
            public Document toDocument(AggregationOperationContext context) {
                return new Document("$project",
                        new Document("month",
                                new Document("$dateToString",
                                        new Document("format", "%Y-%m").append("date", "$createdAt"))));
            }
        };
    }

    private List<MonthlyCount> fillMissingMonths(List<Document> docs) {
        Map<String, Long> byMonth = new LinkedHashMap<>();
        for (Document d : docs) {
            Object m = d.get("_id");
            if (m == null) continue;
            byMonth.put(m.toString(), ((Number) d.get("count")).longValue());
        }

        List<MonthlyCount> out = new ArrayList<>();
        YearMonth current = YearMonth.now();
        for (int i = MONTH_RANGE - 1; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            String key = ym.format(MONTH_FMT);
            out.add(MonthlyCount.builder()
                    .month(key)
                    .count(byMonth.getOrDefault(key, 0L))
                    .build());
        }
        return out;
    }
}
