package com.agri.market.service;

import com.agri.market.dto.CropSummaryDTO;
import com.agri.market.dto.DailyPricePointDTO;
import com.agri.market.entity.Crop;
import com.agri.market.entity.DailyCropPrice;
import com.agri.market.repository.CropRepository;
import com.agri.market.repository.DailyCropPriceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class MarketPriceService {

    @Autowired
    private CropRepository cropRepository;

    @Autowired
    private DailyCropPriceRepository dailyCropPriceRepository;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("MMM dd");

    /**
     * Fetch last 7 days of price points for a specific crop, formatted for Recharts.
     */
    public List<DailyPricePointDTO> getWeeklyTrend(String cropId) {
        List<DailyCropPrice> records = dailyCropPriceRepository.findTop7ByCrop_IdOrderByPriceDateDesc(cropId);
        
        // Reverse so chronological order (oldest to newest) flows left-to-right on Recharts
        Collections.reverse(records);

        return records.stream().map(record -> new DailyPricePointDTO(
            record.getPriceDate().format(DATE_FORMATTER),
            record.getPrice(),
            record.getArrivalTons()
        )).toList();
    }

    /**
     * Get all crops with today's price, yesterday's price, change %, and 7-day trend.
     */
    public List<CropSummaryDTO> getAllCropsSummary() {
        List<Crop> crops = cropRepository.findAll();
        List<CropSummaryDTO> summaries = new ArrayList<>();

        for (Crop crop : crops) {
            CropSummaryDTO dto = new CropSummaryDTO();
            dto.setId(crop.getId());
            dto.setNameEn(crop.getNameEn());
            dto.setNameKn(crop.getNameKn());
            dto.setCategory(crop.getCategory());
            dto.setMarketEn(crop.getMarketEn());
            dto.setDistrictEn(crop.getDistrictEn());
            dto.setUnit(crop.getUnit());

            List<DailyCropPrice> recentPrices = dailyCropPriceRepository.findTop7ByCrop_IdOrderByPriceDateDesc(crop.getId());

            if (!recentPrices.isEmpty()) {
                DailyCropPrice todayRecord = recentPrices.get(0);
                dto.setTodayPrice(todayRecord.getPrice());

                if (recentPrices.size() > 1) {
                    DailyCropPrice yesterdayRecord = recentPrices.get(1);
                    dto.setYesterdayPrice(yesterdayRecord.getPrice());

                    // Calculate % change: ((today - yesterday) / yesterday) * 100
                    if (yesterdayRecord.getPrice().compareTo(BigDecimal.ZERO) > 0) {
                        BigDecimal diff = todayRecord.getPrice().subtract(yesterdayRecord.getPrice());
                        BigDecimal percentChange = diff.divide(yesterdayRecord.getPrice(), 4, RoundingMode.HALF_UP)
                                .multiply(new BigDecimal(100))
                                .setScale(2, RoundingMode.HALF_UP);
                        dto.setChange(percentChange.doubleValue());
                    }
                } else {
                    dto.setYesterdayPrice(todayRecord.getPrice());
                    dto.setChange(0.0);
                }

                // Min and max over recent days
                BigDecimal min = recentPrices.stream().map(DailyCropPrice::getPrice).min(BigDecimal::compareTo).orElse(todayRecord.getPrice());
                BigDecimal max = recentPrices.stream().map(DailyCropPrice::getPrice).max(BigDecimal::compareTo).orElse(todayRecord.getPrice());
                dto.setMinPrice(min);
                dto.setMaxPrice(max);

                // Format weekly list for Recharts
                List<DailyCropPrice> chronological = new ArrayList<>(recentPrices);
                Collections.reverse(chronological);
                dto.setWeeklyPrices(chronological.stream().map(r -> new DailyPricePointDTO(
                    r.getPriceDate().format(DATE_FORMATTER),
                    r.getPrice(),
                    r.getArrivalTons()
                )).toList());
            }

            summaries.add(dto);
        }

        return summaries;
    }

    /**
     * Seeds initial 10 Karnataka APMC crops and ensures the last 7 consecutive days exist up to today.
     */
    @Transactional
    public void seedInitialDataIfEmpty() {
        if (cropRepository.count() == 0) {
            System.out.println("--> Seeding Karnataka APMC crop master data into MySQL...");

            // Seed Crops
            Crop rice = new Crop("rice-paddy", "Paddy / Rice (Sona Masuri)", "ಭತ್ತ / ಅಕ್ಕಿ (ಸೋನಾ ಮಸೂರಿ)", "Cereal", "Raichur APMC", "Raichur", "₹ / Quintal");
            Crop ragi = new Crop("ragi", "Ragi (Finger Millet)", "ರಾಗಿ", "Millet", "Mandya APMC", "Mandya", "₹ / Quintal");
            Crop tomato = new Crop("tomato", "Tomato (Hybrid)", "ಟೊಮೇಟೊ", "Vegetable", "Kolar APMC", "Kolar", "₹ / Quintal");
            Crop onion = new Crop("onion", "Onion (Bellary Red)", "ಈರುಳ್ಳಿ", "Vegetable", "Hubballi APMC", "Dharwad", "₹ / Quintal");
            Crop cotton = new Crop("cotton", "Cotton (DCH-32)", "ಹತ್ತಿ", "Commercial", "Ranebennur APMC", "Haveri", "₹ / Quintal");
            Crop maize = new Crop("maize", "Maize (Yellow Corn)", "ಮೆಕ್ಕೆಜೋಳ", "Cereal", "Davanagere APMC", "Davanagere", "₹ / Quintal");
            Crop arecanut = new Crop("arecanut", "Arecanut (Rashi)", "ಅಡಿಕೆ (ರಾಶಿ)", "Commercial", "Shivamogga APMC", "Shivamogga", "₹ / Quintal");
            Crop tur = new Crop("tur-dal", "Tur / Red Gram (Maruti)", "ತೊಗರಿ ಬೇಳೆ", "Pulse", "Kalaburagi APMC", "Kalaburagi", "₹ / Quintal");

            cropRepository.saveAll(List.of(rice, ragi, tomato, onion, cotton, maize, arecanut, tur));
        }

        ensurePast7DaysData();
        System.out.println("--> Verified last 7 consecutive days are populated up to today!");
    }

    /**
     * Guarantees that the last 7 consecutive days (today minus 6 days up to today)
     * exist in the database without any calendar gaps.
     */
    @Transactional
    public void ensurePast7DaysData() {
        LocalDate today = LocalDate.now();
        List<Crop> crops = cropRepository.findAll();
        Random random = new Random();

        for (Crop crop : crops) {
            List<DailyCropPrice> recent = dailyCropPriceRepository.findTop7ByCrop_IdOrderByPriceDateDesc(crop.getId());
            BigDecimal runningPrice = recent.isEmpty() ? getDefaultPriceForCrop(crop.getId()) : recent.get(0).getPrice();

            for (int i = 6; i >= 0; i--) {
                LocalDate targetDate = today.minusDays(i);
                if (!dailyCropPriceRepository.existsByCrop_IdAndPriceDate(crop.getId(), targetDate)) {
                    double change = (random.nextDouble() * 4.0) - 1.8;
                    runningPrice = runningPrice.multiply(BigDecimal.valueOf(1 + (change / 100.0))).setScale(2, RoundingMode.HALF_UP);
                    BigDecimal arrival = BigDecimal.valueOf(80 + random.nextInt(120));
                    dailyCropPriceRepository.save(new DailyCropPrice(crop, targetDate, runningPrice, arrival));
                }
            }
        }
    }

    private BigDecimal getDefaultPriceForCrop(String cropId) {
        return switch (cropId) {
            case "rice-paddy" -> BigDecimal.valueOf(2650);
            case "ragi" -> BigDecimal.valueOf(3420);
            case "tomato" -> BigDecimal.valueOf(2550);
            case "onion" -> BigDecimal.valueOf(2320);
            case "cotton" -> BigDecimal.valueOf(7300);
            case "maize" -> BigDecimal.valueOf(2260);
            case "arecanut" -> BigDecimal.valueOf(48500);
            case "tur-dal" -> BigDecimal.valueOf(10700);
            default -> BigDecimal.valueOf(2500);
        };
    }
}
