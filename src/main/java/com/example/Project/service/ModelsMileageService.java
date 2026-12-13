package com.example.Project.service;

import jakarta.annotation.PostConstruct;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ModelsMileageService {
    private final Map<String, Integer> mileageCache = new HashMap<>();
    private final List<String> modelNames = new ArrayList<>();

    @PostConstruct
    public void init() {
        loadMileageData();
    }

    private void loadMileageData() {
        try {
            ClassPathResource resource = new ClassPathResource("data/cars_mileage.csv");

            try (BufferedReader br = new BufferedReader(
                    new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {

                String line = br.readLine(); // Skip header

                while ((line = br.readLine()) != null) {
                    String[] parts = line.split(",", -1);
                    if (parts.length >= 2) {
                        String name = parts[0].trim();
                        try {
                            int mileage = Integer.parseInt(parts[1].trim());
                            if (mileageCache.put(name.toLowerCase(), mileage) == null) {
                                modelNames.add(name);
                            }
                        } catch (NumberFormatException e) {
                            System.err.println("Invalid mileage value in CSV: " + line);
                        }
                    }
                }
            }
            System.out.println("Loaded " + mileageCache.size() + " car models from CSV");

        } catch (IOException e) {
            System.err.println("Error loading mileage data from CSV: " + e.getMessage());
            throw new RuntimeException("Failed to load car mileage data", e);
        }
    }

    public int mileageFromModel(String model) {
        if (model == null) {
            return -1;
        }
        return mileageCache.getOrDefault(model.toLowerCase(), -1);
    }

    /** Model names as written in the CSV, in file order. */
    public List<String> modelNames() {
        return Collections.unmodifiableList(modelNames);
    }
}
