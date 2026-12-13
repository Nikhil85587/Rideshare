package com.example.Project.models;


import lombok.Data;
import lombok.NonNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;



@Document(collection = "Rides")
@Data
@RequiredArgsConstructor
public class Ride {
    @Id
    private String id;
    @NonNull
    private List<Location> from;
    @NonNull
    private List<Location> to;
    private final int totalPassengers;
    @NonNull
    private Status status;
    private final String model;
    private List<String> users = new ArrayList<>();

    public int addUser(String user) {
        if(users.contains(user)){
            return 0;
        }
        if(users.size()==totalPassengers){
            return -1;
        }
        users.add(user);
        return 1;
    }
    public void deleteUser(String user){
        if(!users.isEmpty() && users.contains(user)){
            users.remove(user);
        }
    }
}
