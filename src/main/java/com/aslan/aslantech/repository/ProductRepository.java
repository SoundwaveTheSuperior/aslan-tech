package com.aslan.aslantech.repository;

import com.aslan.aslantech.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {

}