package com.foodwaste.donation.repository;

import com.foodwaste.donation.entity.DonationTask;
import com.foodwaste.donation.entity.FoodListing;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.DonationTaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DonationTaskRepository extends JpaRepository<DonationTask, Long> {
    
    List<DonationTask> findByNgo(User ngo);
    
    List<DonationTask> findByListing(FoodListing listing);
    
    List<DonationTask> findByStatus(DonationTaskStatus status);
    
    Optional<DonationTask> findByListingAndStatus(FoodListing listing, DonationTaskStatus status);
    
    List<DonationTask> findByNgoAndStatus(User ngo, DonationTaskStatus status);
}