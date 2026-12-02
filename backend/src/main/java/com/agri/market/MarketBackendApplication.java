package com.agri.market;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Main Entry Point for the Agri-Market Backend.
 * Equivalent to server.js in Node.js.
 * 
 * @EnableScheduling activates Spring's background task executor
 * so our 24-hour market price cron job can run automatically.
 */
@SpringBootApplication
@EnableScheduling
public class MarketBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(MarketBackendApplication.class, args);
        System.out.println("==================================================");
        System.out.println(" Agri-Market Spring Boot Backend running on port 8080!");
        System.out.println(" Ready to serve 7-day crop price trends to React!");
        System.out.println("==================================================");
    }
}
