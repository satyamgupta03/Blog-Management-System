package com.blogmanager.service;

import com.blogmanager.dto.response.ReportResponse;
import com.blogmanager.dto.response.ReportResponse.ActiveUser;
import com.blogmanager.dto.response.ReportResponse.AverageComments;
import com.blogmanager.dto.response.ReportResponse.AuthorStats;
import com.blogmanager.dto.response.ReportResponse.CategoryBlogCount;
import com.blogmanager.dto.response.ReportResponse.CommentedBlog;
import com.blogmanager.dto.response.ReportResponse.MonthlyBlogCount;
import com.blogmanager.dto.response.ReportResponse.RecentBlog;
import com.blogmanager.dto.response.ReportResponse.TrendingBlog;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.domain.Sort;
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
public class ReportService {

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final int MONTH_RANGE = 12;
    private static final int DEFAULT_LIMIT = 10;

    private final MongoTemplate mongoTemplate;

    // ─────────────────────────────────────────────────────────────────────────────
    // 1. Total Blogs Per Category
    // ─────────────────────────────────────────────────────────────────────────────
    public List<CategoryBlogCount> blogsPerCategory() {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("categories").exists(true).ne(List.of())),
                Aggregation.unwind("categories"),
                Aggregation.group("categories").count().as("count"),
                Aggregation.sort(Sort.by(Sort.Direction.DESC, "count")),
                Aggregation.project("count").and("_id").as("category")
        );
        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        List<CategoryBlogCount> out = new ArrayList<>();
        for (Document d : docs) {
            Object cat = d.get("category");
            if (cat == null) continue;
            out.add(CategoryBlogCount.builder()
                    .category(cat.toString())
                    .count(longValue(d.get("count")))
                    .build());
        }
        return out;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 2. Top Authors (by blog count, views, and likes)
    // ─────────────────────────────────────────────────────────────────────────────
    public List<AuthorStats> topAuthors(int limit) {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.group("authorId")
                        .count().as("blogCount")
                        .sum("viewCount").as("totalViews")
                        .sum("likeCount").as("totalLikes")
                        .first("authorUsername").as("authorUsername"),
                Aggregation.sort(Sort.by(Sort.Direction.DESC, "blogCount")),
                Aggregation.limit(limit),
                Aggregation.project("blogCount", "totalViews", "totalLikes", "authorUsername")
                        .and("_id").as("authorId")
        );
        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        List<AuthorStats> out = new ArrayList<>();
        for (Document d : docs) {
            Object id = d.get("authorId");
            if (id == null) continue;
            out.add(AuthorStats.builder()
                    .authorId(id.toString())
                    .authorUsername((String) d.get("authorUsername"))
                    .blogCount(longValue(d.get("blogCount")))
                    .totalViews(longValue(d.get("totalViews")))
                    .totalLikes(longValue(d.get("totalLikes")))
                    .build());
        }
        return out;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 3. Most Commented Blogs
    // ─────────────────────────────────────────────────────────────────────────────
    public List<CommentedBlog> mostCommentedBlogs(int limit) {
        // $lookup with let/pipeline to bridge String postId ↔ ObjectId _id
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.group("postId").count().as("commentCount"),
                Aggregation.sort(Sort.by(Sort.Direction.DESC, "commentCount")),
                Aggregation.limit(limit),
                new AggregationOperation() {
                    @Override
                    public Document toDocument(AggregationOperationContext context) {
                        return new Document("$lookup",
                                new Document("from", "posts")
                                        .append("let", new Document("pid", "$_id"))
                                        .append("pipeline", List.of(
                                                new Document("$match", new Document("$expr",
                                                        new Document("$eq", List.of("$_id",
                                                                new Document("$toObjectId", "$$pid")))))))
                                        .append("as", "post"));
                    }
                },
                Aggregation.unwind("post"),
                Aggregation.project()
                        .and("_id").as("postId")
                        .and("post.title").as("title")
                        .and("post.slug").as("slug")
                        .and("post.authorUsername").as("authorUsername")
                        .and("post.viewCount").as("viewCount")
                        .and("commentCount").as("commentCount")
        );
        List<Document> docs = mongoTemplate.aggregate(agg, "comments", Document.class).getMappedResults();
        List<CommentedBlog> out = new ArrayList<>();
        for (Document d : docs) {
            out.add(CommentedBlog.builder()
                    .postId(stringValue(d.get("postId")))
                    .title(stringValue(d.get("title")))
                    .slug(stringValue(d.get("slug")))
                    .authorUsername(stringValue(d.get("authorUsername")))
                    .commentCount(longValue(d.get("commentCount")))
                    .viewCount(longValue(d.get("viewCount")))
                    .build());
        }
        return out;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 4. Monthly Published Blogs (last 12 months)
    // ─────────────────────────────────────────────────────────────────────────────
    public List<MonthlyBlogCount> monthlyPublishedBlogs() {
        LocalDateTime start = YearMonth.now().minusMonths(MONTH_RANGE - 1L).atDay(1).atStartOfDay();
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("publishedAt").gte(start)),
                monthProjectOperation("publishedAt"),
                Aggregation.group("month").count().as("count"),
                Aggregation.sort(Sort.by(Sort.Direction.ASC, "_id"))
        );
        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        return fillMissingMonths(docs);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 5. Active Users (by comments + blogs, weighted activity score)
    // ─────────────────────────────────────────────────────────────────────────────
    public List<ActiveUser> activeUsers(int limit) {
        // Count comments per author
        Map<String, Long> commentsByUser = new LinkedHashMap<>();
        for (Document d : mongoTemplate.aggregate(
                Aggregation.newAggregation(
                        Aggregation.group("authorId").count().as("count")
                ), "comments", Document.class).getMappedResults()) {
            Object id = d.get("_id");
            if (id != null) commentsByUser.put(id.toString(), longValue(d.get("count")));
        }

        // Count blogs + first username per author
        List<AuthorStats> authors = topAuthors(1000);
        Map<String, String> usernameById = new LinkedHashMap<>();
        Map<String, Long> blogsByUser = new LinkedHashMap<>();
        for (AuthorStats a : authors) {
            usernameById.put(a.getAuthorId(), a.getAuthorUsername());
            blogsByUser.put(a.getAuthorId(), a.getBlogCount());
        }

        // Merge all user ids
        Map<String, Long> allIds = new LinkedHashMap<>();
        commentsByUser.forEach((k, v) -> allIds.merge(k, 0L, Long::sum));
        blogsByUser.forEach((k, v) -> allIds.merge(k, 0L, Long::sum));

        List<ActiveUser> out = new ArrayList<>();
        for (Map.Entry<String, Long> e : allIds.entrySet()) {
            String uid = e.getKey();
            long comments = commentsByUser.getOrDefault(uid, 0L);
            long blogs = blogsByUser.getOrDefault(uid, 0L);
            long score = comments * 2L + blogs * 3L;
            out.add(ActiveUser.builder()
                    .userId(uid)
                    .username(usernameById.getOrDefault(uid, uid))
                    .commentCount(comments)
                    .blogCount(blogs)
                    .activityScore(score)
                    .build());
        }
        out.sort((a, b) -> Long.compare(b.getActivityScore(), a.getActivityScore()));
        return out.size() > limit ? out.subList(0, limit) : out;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 6. Average Comments Per Blog
    // ─────────────────────────────────────────────────────────────────────────────
    public AverageComments averageCommentsPerBlog() {
        long totalBlogs = mongoTemplate.count(
                new org.springframework.data.mongodb.core.query.Query(), "posts");
        long totalComments = mongoTemplate.count(
                new org.springframework.data.mongodb.core.query.Query(), "comments");
        double average = totalBlogs > 0 ? (double) totalComments / (double) totalBlogs : 0.0;
        return AverageComments.builder()
                .totalBlogs(totalBlogs)
                .totalComments(totalComments)
                .average(Math.round(average * 100.0) / 100.0)
                .build();
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 7. Trending Blogs (weighted score: views + likes*2 + comments*3)
    // ─────────────────────────────────────────────────────────────────────────────
    public List<TrendingBlog> trendingBlogs(int limit) {
        // Comment counts per post
        Map<String, Long> commentCounts = new LinkedHashMap<>();
        for (Document d : mongoTemplate.aggregate(
                Aggregation.newAggregation(
                        Aggregation.group("postId").count().as("count")
                ), "comments", Document.class).getMappedResults()) {
            Object id = d.get("_id");
            if (id != null) commentCounts.put(id.toString(), longValue(d.get("count")));
        }

        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("status").is("PUBLISHED")),
                Aggregation.project("title", "slug", "authorUsername", "viewCount", "likeCount")
                        .and("_id").as("postId")
        );
        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();

        List<TrendingBlog> out = new ArrayList<>();
        for (Document d : docs) {
            String pid = stringValue(d.get("postId"));
            long views = longValue(d.get("viewCount"));
            long likes = longValue(d.get("likeCount"));
            long comments = commentCounts.getOrDefault(pid, 0L);
            double score = views + likes * 2.0 + comments * 3.0;
            out.add(TrendingBlog.builder()
                    .postId(pid)
                    .title(stringValue(d.get("title")))
                    .slug(stringValue(d.get("slug")))
                    .authorUsername(stringValue(d.get("authorUsername")))
                    .viewCount(views)
                    .likeCount(likes)
                    .commentCount(comments)
                    .trendingScore(Math.round(score * 100.0) / 100.0)
                    .build());
        }
        out.sort((a, b) -> Double.compare(b.getTrendingScore(), a.getTrendingScore()));
        return out.size() > limit ? out.subList(0, limit) : out;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 8. Recently Published Blogs
    // ─────────────────────────────────────────────────────────────────────────────
    public List<RecentBlog> recentlyPublishedBlogs(int limit) {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("status").is("PUBLISHED").and("publishedAt").ne(null)),
                Aggregation.sort(Sort.by(Sort.Direction.DESC, "publishedAt")),
                Aggregation.limit(limit),
                Aggregation.project("title", "slug", "authorUsername", "coverImageUrl", "publishedAt", "viewCount")
                        .and("_id").as("postId")
        );
        List<Document> docs = mongoTemplate.aggregate(agg, "posts", Document.class).getMappedResults();
        List<RecentBlog> out = new ArrayList<>();
        for (Document d : docs) {
            out.add(RecentBlog.builder()
                    .postId(stringValue(d.get("postId")))
                    .title(stringValue(d.get("title")))
                    .slug(stringValue(d.get("slug")))
                    .authorUsername(stringValue(d.get("authorUsername")))
                    .coverImageUrl(stringValue(d.get("coverImageUrl")))
                    .publishedAt(dateValue(d.get("publishedAt")))
                    .viewCount(longValue(d.get("viewCount")))
                    .build());
        }
        return out;
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Summary (all reports combined)
    // ─────────────────────────────────────────────────────────────────────────────
    public ReportResponse.ReportsSummary getAllReports() {
        return ReportResponse.ReportsSummary.builder()
                .blogsPerCategory(blogsPerCategory())
                .topAuthors(topAuthors(DEFAULT_LIMIT))
                .mostCommentedBlogs(mostCommentedBlogs(DEFAULT_LIMIT))
                .monthlyPublishedBlogs(monthlyPublishedBlogs())
                .activeUsers(activeUsers(DEFAULT_LIMIT))
                .averageCommentsPerBlog(averageCommentsPerBlog())
                .trendingBlogs(trendingBlogs(DEFAULT_LIMIT))
                .recentlyPublishedBlogs(recentlyPublishedBlogs(DEFAULT_LIMIT))
                .build();
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────────

    private AggregationOperation monthProjectOperation(String dateField) {
        return new AggregationOperation() {
            @Override
            public Document toDocument(AggregationOperationContext context) {
                return new Document("$project",
                        new Document("month",
                                new Document("$dateToString",
                                        new Document("format", "%Y-%m").append("date", "$" + dateField))));
            }
        };
    }

    private List<MonthlyBlogCount> fillMissingMonths(List<Document> docs) {
        Map<String, Long> byMonth = new LinkedHashMap<>();
        for (Document d : docs) {
            Object m = d.get("_id");
            if (m == null) continue;
            byMonth.put(m.toString(), longValue(d.get("count")));
        }
        List<MonthlyBlogCount> out = new ArrayList<>();
        YearMonth current = YearMonth.now();
        for (int i = MONTH_RANGE - 1; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            String key = ym.format(MONTH_FMT);
            out.add(MonthlyBlogCount.builder()
                    .month(key)
                    .count(byMonth.getOrDefault(key, 0L))
                    .build());
        }
        return out;
    }

    private static long longValue(Object o) {
        if (o == null) return 0L;
        if (o instanceof Number n) return n.longValue();
        return Long.parseLong(o.toString());
    }

    private static String stringValue(Object o) {
        return o == null ? null : o.toString();
    }

    private static LocalDateTime dateValue(Object o) {
        if (o == null) return null;
        if (o instanceof java.util.Date d) {
            return d.toInstant().atZone(java.time.ZoneId.systemDefault()).toLocalDateTime();
        }
        if (o instanceof LocalDateTime ldt) return ldt;
        return null;
    }
}
