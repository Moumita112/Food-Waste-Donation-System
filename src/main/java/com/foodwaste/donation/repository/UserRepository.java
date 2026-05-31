package com.foodwaste.donation.repository;

import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    
    Optional<User> findByEmail(String email);
    
    Boolean existsByEmail(String email);
    
    List<User> findByRole(UserRole role);

    /** NGOs waiting for admin approval */
    List<User> findByRoleAndApproved(UserRole role, boolean approved);

    @Query("SELECT u FROM User u WHERE u.role = :role AND " +
           "(6371 * acos(cos(radians(:latitude)) * cos(radians(u.latitude)) * " +
           "cos(radians(u.longitude) - radians(:longitude)) + " +
           "sin(radians(:latitude)) * sin(radians(u.latitude)))) < :radiusKm")
    List<User> findNearbyNgos(@Param("latitude") Double latitude, 
                             @Param("longitude") Double longitude, 
                             @Param("radiusKm") Double radiusKm, 
                             @Param("role") UserRole role);
}