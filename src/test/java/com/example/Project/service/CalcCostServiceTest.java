package com.example.Project.service;

import com.example.Project.models.Location;
import com.example.Project.service.GoogleDistanceService.DistanceUnavailableException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Uses straight-line (haversine) distance in place of Google, mileage 20 km/l, fuel ₹100/l => ₹5/km. */
class CalcCostServiceTest {
    private static final double RUPEES_PER_KM = 5.0;

    private CalcCostService service;
    private GoogleDistanceService gd;

    @BeforeEach
    void setUp() throws Exception {
        gd = mock(GoogleDistanceService.class);
        when(gd.dist(anyDouble(), anyDouble(), anyDouble(), anyDouble())).thenAnswer(inv ->
                GeoService.distance(inv.getArgument(0), inv.getArgument(1), inv.getArgument(2), inv.getArgument(3)));
        ModelsMileageService mm = mock(ModelsMileageService.class);
        when(mm.mileageFromModel(anyString())).thenReturn(-1);
        when(mm.mileageFromModel("Car")).thenReturn(20);

        service = new CalcCostService();
        ReflectionTestUtils.setField(service, "gd", gd);
        ReflectionTestUtils.setField(service, "mm", mm);
        ReflectionTestUtils.setField(service, "fuelPricePerLitre", 100.0);
    }

    private static List<Location> locs(double... latLng) {
        List<Location> out = new ArrayList<>();
        for (int i = 0; i < latLng.length; i += 2) {
            out.add(new Location(latLng[i], latLng[i + 1]));
        }
        return out;
    }

    private static double sum(double[] v) {
        double s = 0;
        for (double x : v) s += x;
        return s;
    }

    @Test
    void driverAloneOwesNothing() throws Exception {
        double[] c = service.callcost(locs(0, 0), locs(0, 1), "Car");
        assertArrayEquals(new double[]{0.0}, c);
    }

    @Test
    void passengerOnTheRouteSplitsTheFuelEqually() throws Exception {
        // Passenger rides the middle half of the driver's route: no detour at all.
        double[] c = service.callcost(locs(0, 0, 0, 0.25), locs(0, 1, 0, 0.75), "Car");
        double own = GeoService.distance(0, 0, 0, 1);
        double expected = Math.round(own * RUPEES_PER_KM / 2 * 100) / 100.0;
        assertEquals(expected, c[1], 0.01, "passenger pays half the fuel");
        assertEquals(-expected, c[0], 0.01, "driver receives it");
    }

    @Test
    void passengersPayAndDriverReceivesForEveryRideSize() throws Exception {
        Random rnd = new Random(42);
        for (int n = 2; n <= 5; n++) {
            for (int trial = 0; trial < 5; trial++) {
                double[] fromArr = new double[2 * n];
                double[] toArr = new double[2 * n];
                for (int i = 0; i < 2 * n; i++) {
                    fromArr[i] = rnd.nextDouble() * 0.2;
                    toArr[i] = 0.8 + rnd.nextDouble() * 0.2;
                }
                List<Location> from = locs(fromArr);
                List<Location> to = locs(toArr);
                double[] c = service.callcost(from, to, "Car");

                assertEquals(n, c.length);
                assertEquals(0.0, sum(c), 1e-6, "amounts sum to zero");
                assertTrue(c[0] < 0, "driver receives");
                for (int p = 1; p < n; p++) {
                    assertTrue(c[p] > 0, "passenger " + p + " pays");
                }

                // Passengers pay (own * (n-1)/n + extra) * rate, so recover the extra km and
                // compare it with a brute-force search over every pickup/drop-off order.
                double own = GeoService.distance(fromArr[0], fromArr[1], toArr[0], toArr[1]);
                double paid = -c[0];
                double extraFromFare = paid / RUPEES_PER_KM - own * (n - 1) / n;
                double extraBrute = Math.max(0, bruteForceShortest(from, to) - own);
                assertEquals(extraBrute, extraFromFare, 0.01 * n, "uses the shortest route (n=" + n + ")");
            }
        }
    }

    @Test
    void unknownCarModelIsRejected() {
        assertThrows(IllegalArgumentException.class,
                () -> service.callcost(locs(0, 0, 0, 0.1), locs(0, 1, 0, 0.9), "Spaceship"));
    }

    @Test
    void googleFailureIsReportedNotTreatedAsADistance() throws Exception {
        when(gd.dist(anyDouble(), anyDouble(), anyDouble(), anyDouble()))
                .thenThrow(new DistanceUnavailableException("OVER_QUERY_LIMIT"));
        assertThrows(DistanceUnavailableException.class,
                () -> service.callcost(locs(0, 0, 0, 0.1), locs(0, 1, 0, 0.9), "Car"));
    }

    // ---- brute force reference: try every order of passenger events ----

    private static double bruteForceShortest(List<Location> from, List<Location> to) {
        int n = from.size();
        return brute(from, to, from.get(0), new int[n], 0);
    }

    /** state[p]: 0 waiting, 1 on board, 2 dropped off. */
    private static double brute(List<Location> from, List<Location> to, Location at, int[] state, int depth) {
        int n = from.size();
        if (depth == 2 * (n - 1)) {
            return d(at, to.get(0));
        }
        double best = Double.POSITIVE_INFINITY;
        for (int p = 1; p < n; p++) {
            if (state[p] == 2) continue;
            Location next = state[p] == 0 ? from.get(p) : to.get(p);
            state[p]++;
            best = Math.min(best, d(at, next) + brute(from, to, next, state, depth + 1));
            state[p]--;
        }
        return best;
    }

    private static double d(Location a, Location b) {
        return GeoService.distance(a.getLatitude(), a.getLongitude(), b.getLatitude(), b.getLongitude());
    }
}
