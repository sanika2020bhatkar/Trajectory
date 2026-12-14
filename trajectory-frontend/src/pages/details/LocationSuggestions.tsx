import { useEffect, useState } from 'react'
import { listLocations } from '../../api/applications'
import { mergeLocations, SUGGESTED_LOCATIONS } from '../../utils/locations'

// The place suggestions for a Location box, the same as on the application form (FR-APP-12):
// the places this user typed before first, then the built-in city list. Any place can still be typed.
// Use it as <input list={id} /> next to <LocationSuggestions id={id} />.
function LocationSuggestions({ id }: { id: string }) {
    const [places, setPlaces] = useState<string[]>(SUGGESTED_LOCATIONS)

    useEffect(() => {
        let ignore = false
        listLocations()
            .then((own) => {
                if (!ignore) setPlaces(mergeLocations(own))
            })
            .catch(() => {}) // the built-in list is still there
        return () => {
            ignore = true
        }
    }, [])

    return (
        <datalist id={id}>
            {places.map((place) => (
                <option key={place} value={place} />
            ))}
        </datalist>
    )
}

export default LocationSuggestions
