package com.trajectory.autofill;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The Indian cities from the v1.3 location suggestions (frontend utils/locations.ts), plus their older or
 * common spellings (Bangalore → Bengaluru). Used to spot a city in pasted text (SRS 6.7.1).
 * If the frontend list changes, change this one too.
 */
final class KnownPlaces {

    /** Spelling in text → the name the form uses. Longer names first, so "Navi Mumbai" wins over "Mumbai". */
    private static final Map<String, String> SPELLINGS = new LinkedHashMap<>();

    static {
        for (String city : List.of("Chhatrapati Sambhajinagar", "Thiruvananthapuram", "Tiruchirappalli",
                "Visakhapatnam", "Navi Mumbai", "Bhubaneswar", "Coimbatore", "Vijayawada", "Chandigarh", "Bengaluru",
                "Hyderabad", "Ahmedabad", "Kozhikode", "Mangaluru", "Dehradun", "Guwahati",
                "Ludhiana", "Varanasi", "Hubballi", "Gurugram", "Vadodara", "Lucknow", "Chennai", "Kolkata", "Madurai",
                "Mumbai", "Mohali", "Indore", "Nagpur", "Mysuru", "Nashik", "Ranchi", "Raipur", "Kanpur", "Jaipur",
                "Bhopal", "Noida", "Delhi", "Thane", "Kochi", "Surat", "Patna", "Pune", "Goa")) {
            SPELLINGS.put(city, city);
        }
        SPELLINGS.put("Bangalore", "Bengaluru");
        SPELLINGS.put("Gurgaon", "Gurugram");
        SPELLINGS.put("Bombay", "Mumbai");
        SPELLINGS.put("Calcutta", "Kolkata");
        SPELLINGS.put("Madras", "Chennai");
        SPELLINGS.put("Trivandrum", "Thiruvananthapuram");
        SPELLINGS.put("Cochin", "Kochi");
        SPELLINGS.put("Mysore", "Mysuru");
        SPELLINGS.put("Mangalore", "Mangaluru");
        SPELLINGS.put("Baroda", "Vadodara");
        SPELLINGS.put("Vizag", "Visakhapatnam");
        SPELLINGS.put("Aurangabad", "Chhatrapati Sambhajinagar");
        SPELLINGS.put("Calicut", "Kozhikode");
        SPELLINGS.put("Trichy", "Tiruchirappalli");
        SPELLINGS.put("Hubli", "Hubballi");
    }

    private static final Pattern ANY_PLACE;

    static {
        List<String> names = new ArrayList<>(SPELLINGS.keySet());
        names.sort((a, b) -> b.length() - a.length());
        StringBuilder alternatives = new StringBuilder();
        for (String name : names) {
            if (!alternatives.isEmpty()) {
                alternatives.append('|');
            }
            alternatives.append(Pattern.quote(name).replace(" ", "\\E\\s+\\Q"));
        }
        ANY_PLACE = Pattern.compile("\\b(" + alternatives + ")\\b", Pattern.CASE_INSENSITIVE);
    }

    private KnownPlaces() {
    }

    /** Every known city mentioned in the text, as the form spells it, each once, in order. */
    static Set<String> citiesIn(String text) {
        Set<String> found = new LinkedHashSet<>();
        Matcher m = ANY_PLACE.matcher(text);
        while (m.find()) {
            String spelled = m.group(1).replaceAll("\\s+", " ");
            for (Map.Entry<String, String> entry : SPELLINGS.entrySet()) {
                if (entry.getKey().equalsIgnoreCase(spelled)) {
                    found.add(entry.getValue());
                    break;
                }
            }
        }
        return found;
    }
}
