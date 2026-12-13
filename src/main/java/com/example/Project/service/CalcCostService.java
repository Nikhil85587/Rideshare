package com.example.Project.service;

import com.example.Project.models.Location;
import com.example.Project.service.GoogleDistanceService.DistanceUnavailableException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;

/**
 * Fuel-cost sharing.
 *
 * User 0 is the driver; users 1..N-1 are passengers. Fuel cost per km = fuel price / car mileage.
 *  - The driver's own route (start to end) costs {@code baseCost}. Everyone in the car, driver
 *    included, pays an equal share of it.
 *  - The extra distance needed to pick up and drop off everyone ({@code shortest route - own route})
 *    costs {@code extraCost}. Passengers split it in proportion to the detour each one causes:
 *    how much shorter the best route would be without them.
 *
 * Result: a positive amount means that user pays; the driver's amount is negative
 * (they receive what the passengers pay). The amounts sum to zero.
 */
@Service
public class CalcCostService {

    @Autowired
    private GoogleDistanceService gd;

    @Autowired
    private ModelsMileageService mm;

    @Value("${fare.fuel-price-per-litre:100}")
    private double fuelPricePerLitre;

    public double[] callcost(List<Location> from, List<Location> to, String model) throws DistanceUnavailableException {
        int n = from.size();
        if (to.size() != n) {
            throw new IllegalStateException("Ride has " + n + " start points but " + to.size() + " end points");
        }
        if (n <= 1) {
            return new double[n];
        }
        int mileage = mm.mileageFromModel(model);
        if (mileage <= 0) {
            throw new IllegalArgumentException("Unknown car model: " + model);
        }
        double rupeesPerKm = fuelPricePerLitre / mileage;

        RoutePlanner planner = new RoutePlanner(from, to);
        int allPassengers = ((1 << n) - 1) & ~1; // bits 1..n-1

        double ownRouteKm = planner.distance(planner.start(0), planner.end(0));
        double totalKm = planner.shortestRoute(allPassengers);
        double extraKm = Math.max(0, totalKm - ownRouteKm);

        // Detour caused by each passenger: how much the best route grows because of them.
        double[] detourKm = new double[n];
        double detourSum = 0;
        for (int p = 1; p < n; p++) {
            double withoutP = planner.shortestRoute(allPassengers & ~(1 << p));
            detourKm[p] = Math.max(0, totalKm - withoutP);
            detourSum += detourKm[p];
        }

        double baseShare = ownRouteKm * rupeesPerKm / n;
        double extraCost = extraKm * rupeesPerKm;

        double[] costs = new double[n];
        double passengersTotal = 0;
        for (int p = 1; p < n; p++) {
            double extraShare = detourSum > 0
                    ? extraCost * detourKm[p] / detourSum
                    : extraCost / (n - 1);
            costs[p] = round2(baseShare + extraShare);
            passengersTotal += costs[p];
        }
        costs[0] = -round2(passengersTotal); // the driver receives everything the passengers pay
        return costs;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    /**
     * Point numbering: user i's start is point 2i, their end is point 2i+1.
     * Distances are fetched lazily and memoised for this calculation.
     */
    private final class RoutePlanner {
        private final double[][] coords;
        private final double[][] memo;

        RoutePlanner(List<Location> from, List<Location> to) {
            int n = from.size();
            coords = new double[2 * n][];
            for (int i = 0; i < n; i++) {
                coords[start(i)] = new double[]{from.get(i).getLatitude(), from.get(i).getLongitude()};
                coords[end(i)] = new double[]{to.get(i).getLatitude(), to.get(i).getLongitude()};
            }
            memo = new double[2 * n][2 * n];
            for (double[] row : memo) {
                Arrays.fill(row, Double.NaN);
            }
        }

        int start(int user) { return 2 * user; }
        int end(int user) { return 2 * user + 1; }

        double distance(int a, int b) throws DistanceUnavailableException {
            if (Double.isNaN(memo[a][b])) {
                memo[a][b] = gd.dist(coords[a][0], coords[a][1], coords[b][0], coords[b][1]);
            }
            return memo[a][b];
        }

        /**
         * Shortest driving route: driver's start, then every passenger in {@code passengers}
         * (a bitmask of user indexes) picked up and later dropped off, in any order, then driver's end.
         */
        double shortestRoute(int passengers) throws DistanceUnavailableException {
            return search(start(0), passengers, 0, Double.POSITIVE_INFINITY);
        }

        /** Depth-first search over pickup/drop-off orders, pruning routes already longer than the best. */
        private double search(int current, int waiting, int onboard, double best) throws DistanceUnavailableException {
            if (waiting == 0 && onboard == 0) {
                return distance(current, end(0));
            }
            for (int p = 1; p < coords.length / 2; p++) {
                int bit = 1 << p;
                int next;
                int nextWaiting = waiting;
                int nextOnboard = onboard;
                if ((waiting & bit) != 0) {          // pick p up
                    next = start(p);
                    nextWaiting &= ~bit;
                    nextOnboard |= bit;
                } else if ((onboard & bit) != 0) {   // drop p off
                    next = end(p);
                    nextOnboard &= ~bit;
                } else {
                    continue;
                }
                double leg = distance(current, next);
                if (leg >= best) {
                    continue;
                }
                double rest = search(next, nextWaiting, nextOnboard, best - leg);
                best = Math.min(best, leg + rest);
            }
            return best;
        }
    }
}
