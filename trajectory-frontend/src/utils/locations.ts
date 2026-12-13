// The built-in places for the Location suggestions (FR-APP-12). The user's own past
// locations come first (from the API); these follow. Any other place can still be typed.
// Roughly ordered by how often they appear in job posts, so the common ones come first.
export const SUGGESTED_LOCATIONS: string[] = [
    'Remote',
    'Bengaluru',
    'Hyderabad',
    'Pune',
    'Mumbai',
    'Chennai',
    'Gurugram',
    'Noida',
    'Delhi',
    'Kolkata',
    'Ahmedabad',
    'Navi Mumbai',
    'Thane',
    'Kochi',
    'Thiruvananthapuram',
    'Coimbatore',
    'Jaipur',
    'Chandigarh',
    'Mohali',
    'Indore',
    'Bhubaneswar',
    'Nagpur',
    'Mysuru',
    'Mangaluru',
    'Vadodara',
    'Surat',
    'Lucknow',
    'Bhopal',
    'Visakhapatnam',
    'Vijayawada',
    'Goa',
    'Nashik',
    'Chhatrapati Sambhajinagar',
    'Kozhikode',
    'Madurai',
    'Tiruchirappalli',
    'Dehradun',
    'Guwahati',
    'Ranchi',
    'Patna',
    'Raipur',
    'Ludhiana',
    'Kanpur',
    'Varanasi',
    'Hubballi',
]

// The user's places first, then the built-in ones, each place once (ignoring letter case).
export function mergeLocations(own: string[]): string[] {
    const seen = new Set<string>()
    return [...own, ...SUGGESTED_LOCATIONS].filter((place) => {
        const key = place.trim().toLowerCase()
        if (!key || seen.has(key)) return false
        seen.add(key)
        return true
    })
}
