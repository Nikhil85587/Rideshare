package com.example.Project.controller;


import com.example.Project.models.*;
import com.example.Project.repository.RideRepository;
import com.example.Project.repository.UserRepository;
import com.example.Project.service.CalcCostService;
import com.example.Project.service.GoogleDistanceService.DistanceUnavailableException;
import com.example.Project.service.ModelsMileageService;
import com.example.Project.service.RideService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/rides")
public class RideController {
    @Autowired
    private RideRepository rideRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private RideService rideService;
    @Autowired
    private CalcCostService calcCostService;
    @Autowired
    private ModelsMileageService modelsMileageService;

    @Value("${ride.max-passengers:5}")
    private int maxPassengers;

    /** All /rides endpoints require a valid JWT (see SecurityConfig), so the principal is the user id. */
    private static String currentUserId() {
        return (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }

    private static boolean validCoordinates(double fromLat, double fromLng, double toLat, double toLng) {
        return Math.abs(fromLat) <= 90 && Math.abs(toLat) <= 90
                && Math.abs(fromLng) <= 180 && Math.abs(toLng) <= 180;
    }

    @GetMapping("/")
    public ResponseEntity<?> getRide(@RequestParam String rideId){
        String userId = currentUserId();
        Ride r = rideRepository.findRideById(rideId).orElse(null);
        if(r == null){
            return ResponseEntity.badRequest().body("Ride not found");
        }
        if(!r.getUsers().contains(userId)){
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("User not in this ride. Access denied");
        }
        return ResponseEntity.ok(r);
    }

    /** Car models the fare calculation knows (from data/cars_mileage.csv), plus the ride size limit. */
    @GetMapping("/models")
    public ResponseEntity<?> getModels() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("models", modelsMileageService.modelNames());
        body.put("maxPassengers", maxPassengers);
        return ResponseEntity.ok(body);
    }

    /** People in a ride, in join order: the first is the driver. Only visible to members. */
    @GetMapping("/members")
    public ResponseEntity<?> getMembers(@RequestParam String rideId) {
        String userId = currentUserId();
        Ride r = rideRepository.findRideById(rideId).orElse(null);
        if (r == null) {
            return ResponseEntity.badRequest().body("Ride not found");
        }
        if (!r.getUsers().contains(userId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("User not in this ride. Access denied");
        }
        List<Map<String, Object>> members = new ArrayList<>();
        for (int i = 0; i < r.getUsers().size(); i++) {
            String id = r.getUsers().get(i);
            User u = userRepository.findById(id).orElse(null);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("userId", id);
            m.put("username", u != null ? u.getUsername() : null);
            m.put("role", i == 0 ? "driver" : "passenger");
            m.put("you", id.equals(userId));
            members.add(m);
        }
        return ResponseEntity.ok(members);
    }

    @PostMapping("/")
    public ResponseEntity<?> CreateRide(@RequestParam int totalPassengers, @RequestParam double fromlatitude, @RequestParam double fromlongitude, @RequestParam double tolatitude, @RequestParam double tolongitude, @RequestParam String model) {
        String userId = currentUserId();
        User uu = userRepository.findById(userId).orElse(null);

        if(uu==null){
            return ResponseEntity.badRequest().body("User Not Found");
        }
        if(rideService.inOngoingRide(userId)){
            return ResponseEntity.badRequest().body("User in an already In Ongoing Ride");
        }
        if(totalPassengers < 2 || totalPassengers > maxPassengers){
            return ResponseEntity.badRequest().body("Total passengers (including you) must be between 2 and " + maxPassengers);
        }
        if(modelsMileageService.mileageFromModel(model) <= 0){
            return ResponseEntity.badRequest().body("Unknown car model: " + model);
        }
        if(!validCoordinates(fromlatitude, fromlongitude, tolatitude, tolongitude)){
            return ResponseEntity.badRequest().body("Enter valid Coordinates");
        }

        List<Location> fr = new ArrayList<>();
        fr.add(new Location(fromlatitude,fromlongitude));
        List<Location> too = new ArrayList<>();
        too.add(new Location(tolatitude,tolongitude));
        Ride ride = new Ride(fr,too,totalPassengers, Status.ONGOING,model);
        ride.addUser(userId);
        rideRepository.save(ride);
        return ResponseEntity.ok(ride);
    }

    @GetMapping("/find")
    public ResponseEntity<?> findRides(@RequestParam double fromlatitude,
                                       @RequestParam double fromlongitude,
                                       @RequestParam double tolatitude,
                                       @RequestParam double tolongitude,
                                       @RequestParam Boolean safety) {
        String userId = currentUserId();
        User currentUser = userRepository.findById(userId).orElse(null);

        if (Boolean.TRUE.equals(safety)) {
            if (currentUser == null || currentUser.getGender() == null ||
                    !Gender.FEMALE.equals(currentUser.getGender())) {
                return ResponseEntity.badRequest()
                        .body("Safety feature is only available for female users");
            }
        }
        return rideService.findRides(userId, fromlatitude, fromlongitude, tolatitude, tolongitude, safety);
    }

    /** The user's rides, each showing that user's own start and end point. Empty list if none. */
    @GetMapping("/mine")
    public ResponseEntity<?> getMyRides() {
        String userId = currentUserId();
        List<Ride> rides = rideRepository.findByUsersContaining(userId);
        for (Ride r : rides) {
            int k = r.getUsers().indexOf(userId);
            if (k < 0 || k >= r.getFrom().size() || k >= r.getTo().size()) {
                continue;
            }
            List<Location> from = new ArrayList<>();
            from.add(r.getFrom().get(k));
            r.setFrom(from);
            List<Location> to = new ArrayList<>();
            to.add(r.getTo().get(k));
            r.setTo(to);
        }
        return ResponseEntity.ok(rides);
    }

    @PutMapping("/add")
    public ResponseEntity<?> addUserToRide(@RequestParam String rideId,@RequestParam double fromlatitude, @RequestParam double fromlongitude, @RequestParam double tolatitude, @RequestParam double tolongitude ){
        String userId = currentUserId();
        Ride r = rideRepository.findRideById(rideId).orElse(null);
        if(r==null){
            return ResponseEntity.badRequest().body("Ride Not Found");
        }
        if(r.getStatus() != Status.ONGOING){
            return ResponseEntity.badRequest().body("Ride is no longer accepting passengers");
        }
        if(!validCoordinates(fromlatitude, fromlongitude, tolatitude, tolongitude)){
            return ResponseEntity.badRequest().body("Enter valid Coordinates");
        }
        if(rideService.inOngoingRide(userId)){
            return ResponseEntity.badRequest().body("User in an already In Ongoing Ride");
        }
        int a = r.addUser(userId);
        if(a == 0){
            return ResponseEntity.badRequest().body("User already in ride");
        }
        if (a == -1) {
            return ResponseEntity.badRequest().body("Ride is full");
        }
        r.getFrom().add(new Location(fromlatitude,fromlongitude));
        r.getTo().add(new Location(tolatitude,tolongitude));
        if(r.getUsers().size()==r.getTotalPassengers()){
            r.setStatus(Status.COMPLETED);
        }
        rideRepository.save(r);
        return ResponseEntity.ok(r);
    }

    /** Fare per username: positive = pays, negative = receives (the driver). */
    @GetMapping("/cost")
    public ResponseEntity<?> getCosts(@RequestParam String rideId) {
        String userId = currentUserId();
        Ride r = rideRepository.findRideById(rideId).orElse(null);
        if(r==null){
            return ResponseEntity.badRequest().body("Ride Not Found");
        }
        List<String> userIds = r.getUsers();
        if(!userIds.contains(userId)){
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("User Not in ride");
        }

        double[] cost;
        try {
            cost = calcCostService.callcost(r.getFrom(), r.getTo(), r.getModel());
        } catch (DistanceUnavailableException e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body("Could not calculate route distances right now. Please try again later.");
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body("Cannot calculate fare: " + e.getMessage());
        }

        Map<String, Double> costs = new LinkedHashMap<>();
        int deletedCount = 0;
        for (int i = 0; i < cost.length && i < userIds.size(); i++) {
            User u = userRepository.findById(userIds.get(i)).orElse(null);
            String name = (u != null) ? u.getUsername() : "Deleted user " + (++deletedCount);
            costs.put(name, cost[i]);
        }
        return ResponseEntity.ok(costs);
    }


    /** Only the ride's creator (the driver) can mark it completed. */
    @PutMapping("/update/status")
    public ResponseEntity<?> manualComplete(@RequestParam String rideId){
        String userId = currentUserId();
        Ride r = rideRepository.findRideById(rideId).orElse(null);
        if(r==null){
            return ResponseEntity.badRequest().body("Ride Not Found");
        }
        if(r.getUsers().isEmpty() || !r.getUsers().get(0).equals(userId)){
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Only the ride creator can complete this ride");
        }
        r.setStatus(Status.COMPLETED);
        rideRepository.save(r);
        return ResponseEntity.ok(r);
    }
}
