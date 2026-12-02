package com.agri.market.service;

import com.agri.market.dto.FarmerProfileDTO;
import com.agri.market.dto.SchemeMatchDTO;
import com.agri.market.entity.GovScheme;
import com.agri.market.repository.GovSchemeRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class SchemeAdvisorService {
    private final GovSchemeRepository repository;

    public SchemeAdvisorService(GovSchemeRepository repository) {
        this.repository = repository;
    }

    public List<SchemeMatchDTO> getAllSchemes() {
        List<GovScheme> all = repository.findAll();
        return all.stream().map(scheme -> {
            SchemeMatchDTO dto = baseDto(scheme);
            dto.setMatchStatus("ELIGIBLE");
            dto.setMatchScore(75);
            dto.setQualifyReasons(scheme.getLevel() + " scheme");
            dto.setMissingDocs(Collections.emptyList());
            return dto;
        }).collect(Collectors.toList());
    }

    public List<SchemeMatchDTO> recommendSchemes(FarmerProfileDTO profile) {
        List<GovScheme> all = repository.findAll();
        List<SchemeMatchDTO> matches = new ArrayList<>();
        for (GovScheme scheme : all) {
            matches.add(evaluateScheme(scheme, profile));
        }
        return matches.stream()
                .sorted((a, b) -> Integer.compare(b.getMatchScore(), a.getMatchScore()))
                .collect(Collectors.toList());
    }

    public Map<String, Object> answerRagQuery(String rawQuery, String farmerState) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        List<String> tokens = Arrays.stream(query.toLowerCase().replaceAll("[^a-z0-9\\s]", " ").split("\\s+"))
                .filter(tok -> tok.length() > 2)
                .collect(Collectors.toList());

        List<GovScheme> all = repository.findAll();
        record ScoredScheme(GovScheme scheme, double score) {}

        List<ScoredScheme> ranked = new ArrayList<>();
        String lowerQuery = query.toLowerCase();
        String lowerState = farmerState == null ? "" : farmerState.trim().toLowerCase();

        for (GovScheme s : all) {
            String haystack = String.join(" ",
                    safe(s.getTitle()),
                    safe(s.getCategory()),
                    safe(s.getLevel()),
                    safe(s.getAllowedStates()),
                    safe(s.getShortSummary()),
                    safe(s.getBenefitAmount()),
                    safe(s.getRequiredDocuments()),
                    safe(s.getApplicationSteps()),
                    safe(s.getFullEligibilityText())
            ).toLowerCase();

            double score = 0;
            for (String tok : tokens) {
                if (haystack.contains(tok)) {
                    score += 1.0;
                }
            }
            if (!lowerQuery.isEmpty() && safe(s.getTitle()).toLowerCase().contains(lowerQuery)) {
                score += 3.0;
            }
            if (!lowerState.isEmpty() && safe(s.getAllowedStates()).toLowerCase().contains(lowerState)) {
                score += 0.5;
            }
            if (score > 0) {
                ranked.add(new ScoredScheme(s, score));
            }
        }

        ranked.sort((a, b) -> Double.compare(b.score(), a.score()));
        List<ScoredScheme> top = ranked.stream().limit(3).collect(Collectors.toList());

        Map<String, Object> result = new LinkedHashMap<>();
        if (top.isEmpty()) {
            result.put("answer", "No exact scheme match was found for your query. Try keywords like PM-KISAN, solar pump, drip irrigation, crop insurance, KCC loan, or your state name.");
            result.put("sources", Collections.emptyList());
            return result;
        }

        GovScheme best = top.get(0).scheme();
        StringBuilder sb = new StringBuilder();
        sb.append("Top match: ").append(best.getTitle())
          .append(" (").append(safe(best.getLevel()));
        if (best.getBenefitAmount() != null && !best.getBenefitAmount().isBlank()) {
            sb.append(", ").append(best.getBenefitAmount());
        }
        sb.append("). ");
        if (best.getFullEligibilityText() != null && !best.getFullEligibilityText().isBlank()) {
            sb.append(best.getFullEligibilityText()).append(" ");
        } else if (best.getShortSummary() != null) {
            sb.append(best.getShortSummary()).append(" ");
        }
        if (best.getRequiredDocuments() != null && !best.getRequiredDocuments().isBlank()) {
            sb.append("Required documents: ").append(best.getRequiredDocuments()).append(". ");
        }
        if (best.getApplicationSteps() != null && !best.getApplicationSteps().isBlank()) {
            sb.append("Application steps: ").append(best.getApplicationSteps());
        }

        List<Map<String, String>> sources = new ArrayList<>();
        for (ScoredScheme item : top) {
            Map<String, String> src = new LinkedHashMap<>();
            src.put("schemeCode", item.scheme().getSchemeCode());
            src.put("title", item.scheme().getTitle());
            src.put("applyUrl", item.scheme().getApplyUrl());
            src.put("benefitAmount", item.scheme().getBenefitAmount());
            sources.add(src);
        }

        result.put("answer", sb.toString().trim());
        result.put("sources", sources);
        return result;
    }

    private SchemeMatchDTO baseDto(GovScheme scheme) {
        SchemeMatchDTO dto = new SchemeMatchDTO();
        dto.setSchemeCode(scheme.getSchemeCode());
        dto.setTitle(scheme.getTitle());
        dto.setLevel(scheme.getLevel());
        dto.setCategory(scheme.getCategory());
        dto.setShortSummary(scheme.getShortSummary());
        dto.setBenefitAmount(scheme.getBenefitAmount());
        dto.setApplicationSteps(scheme.getApplicationSteps());
        dto.setApplyUrl(scheme.getApplyUrl());
        dto.setDeadlineText(scheme.getDeadlineText());
        return dto;
    }

    private SchemeMatchDTO evaluateScheme(GovScheme scheme, FarmerProfileDTO profile) {
        SchemeMatchDTO dto = baseDto(scheme);
        int score = 40;
        boolean eligible = true;
        List<String> reasons = new ArrayList<>();
        List<String> blockers = new ArrayList<>();
        List<String> missingDocs = new ArrayList<>();

        String farmerState = safe(profile.getState()).trim().toLowerCase();
        Set<String> allowedStates = splitLower(scheme.getAllowedStates());
        if (!allowedStates.isEmpty() && !allowedStates.contains("all") && !allowedStates.contains("nationwide")) {
            if (farmerState.isEmpty() || !allowedStates.contains(farmerState)) {
                eligible = false;
                blockers.add("State restricted to " + scheme.getAllowedStates());
            } else {
                score += 25;
                reasons.add("Available in " + profile.getState());
            }
        } else {
            score += 15;
            reasons.add("Pan-India Central scheme");
        }

        if (scheme.getMinLandAcres() != null && scheme.getMinLandAcres() > 0) {
            double acres = profile.getLandAreaAcres() != null ? profile.getLandAreaAcres() : 0.0;
            if (acres < scheme.getMinLandAcres()) {
                eligible = false;
                blockers.add("Requires at least " + scheme.getMinLandAcres() + " acres");
            } else {
                score += 10;
                reasons.add("Meets landholding criteria");
            }
        }

        String reqOwnership = safe(scheme.getLandOwnership()).trim().toLowerCase();
        String farmerOwnership = safe(profile.getLandOwnership()).trim().toLowerCase();
        if (!reqOwnership.isEmpty() && !reqOwnership.equals("all") && !farmerOwnership.isEmpty() && !reqOwnership.equals(farmerOwnership)) {
            eligible = false;
            blockers.add("Requires " + scheme.getLandOwnership() + " land");
        }

        Set<String> allowedCrops = splitLower(scheme.getCropCategories());
        List<String> farmerCrops = profile.getCropsCultivated() != null ? profile.getCropsCultivated() : Collections.emptyList();
        if (!allowedCrops.isEmpty() && !allowedCrops.contains("all")) {
            boolean anyMatch = farmerCrops.stream()
                    .filter(Objects::nonNull)
                    .map(c -> c.trim().toLowerCase())
                    .anyMatch(allowedCrops::contains);
            if (!anyMatch) {
                eligible = false;
                blockers.add("For " + scheme.getCropCategories() + " growers");
            } else {
                score += 15;
                reasons.add("Matches your crop");
            }
        }

        Set<String> allowedIrr = splitLower(scheme.getIrrigationTypes());
        String farmerIrr = safe(profile.getIrrigationType()).trim().toLowerCase();
        if (!allowedIrr.isEmpty() && !allowedIrr.contains("all") && !farmerIrr.isEmpty() && allowedIrr.contains(farmerIrr)) {
            score += 5;
        }

        if (scheme.getMaxIncome() != null && profile.getAnnualIncome() != null) {
            if (profile.getAnnualIncome() > scheme.getMaxIncome()) {
                eligible = false;
                blockers.add("Income exceeds ₹" + scheme.getMaxIncome().longValue());
            } else {
                score += 5;
            }
        }

        if (Boolean.TRUE.equals(scheme.getWomenPriority())) {
            if (Boolean.TRUE.equals(profile.getIsWomenHeaded())) {
                score += 10;
                reasons.add("Priority for Women farmers/SHG");
            } else {
                eligible = false;
                blockers.add("Women SHG / Women farmer priority scheme");
            }
        }

        Set<String> farmerDocs = profile.getRequiredDocuments() != null
                ? profile.getRequiredDocuments().stream().filter(Objects::nonNull).map(d -> d.trim().toLowerCase()).collect(Collectors.toSet())
                : Collections.emptySet();
        if (scheme.getRequiredDocuments() != null && !scheme.getRequiredDocuments().isBlank()) {
            for (String reqDoc : scheme.getRequiredDocuments().split(",")) {
                String clean = reqDoc.trim();
                if (!clean.isEmpty() && !farmerDocs.contains(clean.toLowerCase())) {
                    missingDocs.add(clean);
                }
            }
        }

        String status;
        if (!eligible) {
            status = "NOT_ELIGIBLE";
            score = Math.min(score, 35);
        } else if (!missingDocs.isEmpty()) {
            status = "PARTIALLY_ELIGIBLE";
            score = Math.max(55, Math.min(90, score - missingDocs.size() * 5));
        } else {
            status = "ELIGIBLE";
            score = Math.min(100, score + 10);
        }

        dto.setMissingDocs(missingDocs);
        dto.setMatchScore(score);
        dto.setMatchStatus(status);
        dto.setQualifyReasons(eligible ? String.join(" • ", reasons) : String.join(" • ", blockers));
        return dto;
    }

    private Set<String> splitLower(String csv) {
        if (csv == null || csv.isBlank()) return Collections.emptySet();
        return Arrays.stream(csv.split(","))
                .map(s -> s.trim().toLowerCase())
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }
}
