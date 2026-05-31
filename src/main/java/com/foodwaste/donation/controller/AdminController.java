package com.foodwaste.donation.controller;

import com.foodwaste.donation.entity.DonationTask;
import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.DonationTaskStatus;
import com.foodwaste.donation.enums.FoodListingStatus;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.service.DonationTaskService;
import com.foodwaste.donation.service.FoodListingService;
import com.foodwaste.donation.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AdminController {

    @Autowired
    private UserService userService;

    @Autowired
    private FoodListingService foodListingService;

    @Autowired
    private DonationTaskService donationTaskService;

    // ─────────────────────────────────────────────────────────────
    //  System Stats
    // ─────────────────────────────────────────────────────────────

    @GetMapping("/stats")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getStats() {
        Map<String, Object> stats = new HashMap<>();

        List<User> restaurants = userService.getUsersByRole(UserRole.RESTAURANT);
        List<User> ngos        = userService.getUsersByRole(UserRole.NGO);
        stats.put("totalRestaurants", restaurants.size());
        stats.put("totalNgos", ngos.size());
        stats.put("pendingNgoApprovals", userService.getPendingNgos().size());

        List<FoodListing> availableFood   = foodListingService.getAvailableFoodListings();
        List<FoodListing> allFoodListings = foodListingService.getAllFoodListings();
        stats.put("availableFoodListings", availableFood.size());

        double totalFoodSaved = allFoodListings.stream()
                .filter(l -> l.getStatus() == FoodListingStatus.DELIVERED)
                .mapToDouble(l -> l.getQuantity() != null ? l.getQuantity() : 0)
                .sum();
        stats.put("totalFoodSaved", totalFoodSaved);
        stats.put("co2SavedKg", totalFoodSaved * 2.5);

        List<DonationTask> allTasks = donationTaskService.getAllDonationTasks();
        long confirmedCount = allTasks.stream()
                .filter(t -> t.getStatus() == DonationTaskStatus.CONFIRMED
                          || t.getStatus() == DonationTaskStatus.COMPLETED)
                .count();
        stats.put("confirmedDonations", confirmedCount);
        stats.put("pendingDonations",
                allTasks.stream().filter(t -> t.getStatus() == DonationTaskStatus.PENDING).count());

        return ResponseEntity.ok(stats);
    }

    // ─────────────────────────────────────────────────────────────
    //  Users
    // ─────────────────────────────────────────────────────────────

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    // ─────────────────────────────────────────────────────────────
    //  NGO Approval Workflow
    // ─────────────────────────────────────────────────────────────

    /**
     * GET /api/admin/ngo/pending
     * Returns all NGO accounts awaiting admin approval.
     */
    @GetMapping("/ngo/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getPendingNgos() {
        return ResponseEntity.ok(userService.getPendingNgos());
    }

    /**
     * POST /api/admin/ngo/{id}/approve
     * Approves an NGO account so they can log in.
     */
    @PostMapping("/ngo/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> approveNgo(@PathVariable Long id) {
        try {
            User approved = userService.approveNgo(id);
            return ResponseEntity.ok(Map.of(
                    "message", "NGO '" + approved.getOrganizationName() + "' approved successfully.",
                    "userId", approved.getId()
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * DELETE /api/admin/ngo/{id}/reject
     * Rejects and removes an NGO registration.
     */
    @DeleteMapping("/ngo/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> rejectNgo(@PathVariable Long id) {
        try {
            userService.rejectNgo(id);
            return ResponseEntity.ok(Map.of("message", "NGO registration rejected and removed."));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────
    //  Food Listings & Donation Tasks
    // ─────────────────────────────────────────────────────────────

    @GetMapping("/food-listings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<FoodListing>> getAllFoodListings() {
        return ResponseEntity.ok(foodListingService.getAllFoodListings());
    }

    @GetMapping("/donation-tasks")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<DonationTask>> getAllDonationTasks() {
        return ResponseEntity.ok(donationTaskService.getAllDonationTasks());
    }
}