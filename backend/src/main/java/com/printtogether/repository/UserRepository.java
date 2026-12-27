package com.printtogether.repository;

import com.printtogether.entity.User;
import com.printtogether.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByMobile(String mobile);
    boolean existsByMobile(String mobile);
    List<User> findByRoleOrderByCreatedAtDesc(UserRole role);
}
