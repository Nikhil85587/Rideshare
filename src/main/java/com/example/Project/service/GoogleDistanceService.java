package com.example.Project.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Driving distance between two points, via the Google Directions API. */
@Service
public class GoogleDistanceService {

    /** Thrown when Google can't give a distance; callers must not treat it as 0 or -1 km. */
    public static class DistanceUnavailableException extends Exception {
        public DistanceUnavailableException(String message) {
            super(message);
        }
        public DistanceUnavailableException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    private static final int MAX_CACHE_ENTRIES = 10_000;

    @Value("${google.maps.apikey}")
    private String apiKey;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ObjectMapper mapper = new ObjectMapper();
    private final Map<String, Double> cache = new ConcurrentHashMap<>();

    /** Driving distance in km. */
    public double dist(double fromLat, double fromLng, double toLat, double toLng) throws DistanceUnavailableException {
        String origin = String.format(Locale.ROOT, "%.6f,%.6f", fromLat, fromLng);
        String destination = String.format(Locale.ROOT, "%.6f,%.6f", toLat, toLng);
        if (origin.equals(destination)) {
            return 0.0;
        }
        String cacheKey = origin + "|" + destination;
        Double cached = cache.get(cacheKey);
        if (cached != null) {
            return cached;
        }

        String url = "https://maps.googleapis.com/maps/api/directions/json"
                + "?origin=" + origin
                + "&destination=" + destination
                + "&mode=driving"
                + "&key=" + URLEncoder.encode(apiKey, StandardCharsets.UTF_8);

        JsonNode root;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            root = mapper.readTree(response.body());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new DistanceUnavailableException("Interrupted while calling Google Directions API", e);
        } catch (Exception e) {
            throw new DistanceUnavailableException("Could not reach Google Directions API", e);
        }

        String status = root.path("status").asText();
        if (!"OK".equals(status)) {
            String detail = root.path("error_message").asText("");
            throw new DistanceUnavailableException("Google Directions API returned " + status
                    + (detail.isEmpty() ? "" : ": " + detail));
        }
        JsonNode meters = root.path("routes").path(0).path("legs").path(0).path("distance").path("value");
        if (!meters.isNumber()) {
            throw new DistanceUnavailableException("Google Directions API response had no distance");
        }

        double km = meters.asDouble() / 1000.0;
        if (cache.size() >= MAX_CACHE_ENTRIES) {
            cache.clear();
        }
        cache.put(cacheKey, km);
        return km;
    }
}
