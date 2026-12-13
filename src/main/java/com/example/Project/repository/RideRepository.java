package com.example.Project.repository;

import com.example.Project.models.Ride;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface RideRepository extends MongoRepository<Ride,String> {
    Optional<Ride> findRideById(String s);

    List<Ride> findByUsersContaining(String userId);
    List<Ride> findByStatusAndUsersContaining(String status, String userId);
}
