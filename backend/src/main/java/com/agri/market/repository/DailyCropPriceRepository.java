package com.agri.market.repository;

import com.agri.market.entity.DailyCropPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * Repository interface for DailyCropPrice entity.
 * Handles the "last 7 days" query needed for Recharts!
 */
@Repository
public interface DailyCropPriceRepository extends JpaRepository<DailyCropPrice, Long> {

    /**
     * Query the most recent 7 days of price data for a specific crop.
     * Spring Data JPA automatically turns this method name into:
     * SELECT * FROM daily_crop_prices WHERE crop_id = ? ORDER BY price_date DESC LIMIT 7
     */
    List<DailyCropPrice> findTop7ByCrop_IdOrderByPriceDateDesc(String cropId);

    /**
     * Check if a price has already been saved for this crop today.
     * Prevents duplicate entries when the 24-hour job runs.
     */
    boolean existsByCrop_IdAndPriceDate(String cropId, LocalDate priceDate);
}
