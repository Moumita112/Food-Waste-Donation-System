package com.foodwaste.donation.service;

import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserService implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    @org.springframework.context.annotation.Lazy
    private PasswordEncoder passwordEncoder;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));
        return user;
    }

    public User createUser(User user) {
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new RuntimeException("Email already exists");
        }
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    public Optional<User> getUserByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public List<User> getUsersByRole(UserRole role) {
        return userRepository.findByRole(role);
    }

    /** Returns all NGO accounts that are still awaiting admin approval. */
    public List<User> getPendingNgos() {
        return userRepository.findByRoleAndApproved(UserRole.NGO, false);
    }

    /** Approves an NGO account so they can log in. */
    public User approveNgo(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
        if (user.getRole() != UserRole.NGO) {
            throw new RuntimeException("User is not an NGO.");
        }
        user.setApproved(true);
        return userRepository.save(user);
    }

    /** Rejects (deletes) an NGO registration. */
    public void rejectNgo(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
        if (user.getRole() != UserRole.NGO) {
            throw new RuntimeException("User is not an NGO.");
        }
        userRepository.delete(user);
    }

    public List<User> findNearbyNgos(Double latitude, Double longitude, Double radiusKm) {
        // Only return APPROVED NGOs in nearby search
        return userRepository.findNearbyNgos(latitude, longitude, radiusKm, UserRole.NGO)
                .stream().filter(User::isApproved).toList();
    }

    public User updateUser(Long id, User userDetails) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setAddress(userDetails.getAddress());
        user.setLatitude(userDetails.getLatitude());
        user.setLongitude(userDetails.getLongitude());
        user.setOrganizationName(userDetails.getOrganizationName());
        user.setPhoneNumber(userDetails.getPhoneNumber());

        if (userDetails.getPassword() != null && !userDetails.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(userDetails.getPassword()));
        }

        return userRepository.save(user);
    }

    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }
}