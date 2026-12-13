package com.example.Project.service;

import com.example.Project.models.Gender;
import com.example.Project.models.Ride;
import com.example.Project.models.Status;
import com.example.Project.models.User;
import com.example.Project.repository.RideRepository;
import com.example.Project.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;


@Service
public class RideService {
    @Autowired
    private RideRepository rideRepository;
    @Autowired
    private UserRepository userRepository;


    public ResponseEntity<?> findRides(String userId, double fromLatitude, double fromLongitude, double toLatitude, double toLongitude, Boolean safety) {
        List<Ride> allRides = rideRepository.findAll();
        List<Ride> finalRides = new ArrayList<>();

        for (Ride r : allRides) {
            boolean userInRide = r.getUsers().contains(userId);
            boolean isOngoing = r.getStatus().equals(Status.ONGOING);

            if (userInRide && isOngoing) {
                continue;
            }

            if (userInRide) {
                continue;
            }

            if (!isOngoing) {
                continue;
            }

            boolean fromMatches = GeoService.isWithin(fromLatitude, fromLongitude,
                    r.getFrom().get(0).getLatitude(),
                    r.getFrom().get(0).getLongitude());

            boolean toMatches = GeoService.isWithin(toLatitude, toLongitude,
                    r.getTo().get(0).getLatitude(),
                    r.getTo().get(0).getLongitude());


            if (fromMatches && toMatches && r.getUsers().size() < r.getTotalPassengers()) {
                finalRides.add(r);
            }
        }
        if(safety) {
            List<Ride> saferides = new ArrayList<>();
            for (Ride r : finalRides) {
                List<String> users = r.getUsers();
                Boolean k = true;
                for (String uid : users) {
                    User u = userRepository.findById(uid).orElse(null);
                    if (u != null && u.getGender() != null && u.getGender().equals(Gender.MALE)) {
                        k = false;
                    }
                }
                if (k){
                    saferides.add(r);
                }
            }
            return ResponseEntity.ok(saferides);
        }

        return ResponseEntity.ok(finalRides);
    }

    public Boolean inOngoingRide(String userId){
        User u = userRepository.findById(userId).orElse(null);
        List<Ride> rides = rideRepository.findByUsersContaining(userId);
        for (Ride r : rides) {
            if (r.getStatus() == Status.ONGOING) {
                return true;
            }
        }
        return false;
    }


}
