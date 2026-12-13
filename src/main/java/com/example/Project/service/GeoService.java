package com.example.Project.service;

public class GeoService {

    private static final double EARTH_RADIUS = 6371.0; // KM

    public static double distance(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        lat1 = Math.toRadians(lat1);
        lat2 = Math.toRadians(lat2);

        double a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1) * Math.cos(lat2) *
                        Math.sin(dLon/2) * Math.sin(dLon/2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return EARTH_RADIUS * c;
    }

    public static boolean isWithin(double lat1, double lon1, double lat2, double lon2) {
        return distance(lat1, lon1, lat2, lon2) <= 2.5;
    }
}
