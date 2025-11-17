import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import './RoomSlider.css'

interface Room {
  id: string
  country: string
  city: string
  area: string
  title?: string
  priceMonthly: number
  shortStayAllowed: boolean
  ratingAvg?: number
  ratingCount?: number
  roomType?: string
  photos?: string[]
  amenities?: string[]
}

interface RoomsResponse {
  items: Room[]
  total: number
  page: number
  pageSize: number
}

// Map IP geolocation country codes to app country codes
const countryCodeMap: Record<string, string> = {
  'AE': 'UAE',
  'SA': 'KSA',
  'QA': 'QATAR',
  'OM': 'OMAN',
  'BH': 'BAHRAIN',
  'KW': 'KUWAIT',
  'LB': 'LEBANON',
  'YE': 'YEMEN',
  'EG': 'EGYPT'
}

const supportedCountries = ['UAE', 'KSA', 'QATAR', 'OMAN', 'BAHRAIN', 'KUWAIT', 'LEBANON', 'YEMEN', 'EGYPT']

// Get user's country from IP
async function getUserCountryFromIP(): Promise<string> {
  try {
    // Using ipapi.co free API
    const response = await fetch('https://ipapi.co/json/')
    const data = await response.json()
    
    if (data.country_code) {
      const mappedCountry = countryCodeMap[data.country_code]
      if (mappedCountry && supportedCountries.includes(mappedCountry)) {
        return mappedCountry
      }
    }
  } catch (error) {
    console.error('Failed to get location from IP:', error)
  }
  
  // Default to Dubai (UAE) if detection fails or country not supported
  return 'UAE'
}

export function RoomSlider() {
  const navigate = useNavigate()
  const [userCountry, setUserCountry] = useState<string>('UAE')

  useEffect(() => {
    getUserCountryFromIP().then(setUserCountry)
  }, [])

  const { data, isLoading } = useQuery({
    queryKey: ['rooms-slider', userCountry],
    queryFn: async () => {
      const res = await api.get<RoomsResponse>('/rooms', {
        params: {
          country: userCountry,
          page: 1,
          pageSize: 20 // Get more rooms to randomize
        }
      })
      
      // Shuffle and take first 4 for the row
      const shuffled = [...res.data.items].sort(() => Math.random() - 0.5)
      return {
        ...res.data,
        items: shuffled.slice(0, 4)
      }
    },
    enabled: !!userCountry
  })

  const rooms = data?.items || []

  if (isLoading) {
    return (
      <div className="room-slider-container">
        <h2 className="room-slider-title">Featured Rooms</h2>
        <div className="room-slider-loading">Loading rooms...</div>
      </div>
    )
  }

  if (!rooms || rooms.length === 0) {
    return null
  }

  return (
    <div className="room-slider-container">
      <h2 className="room-slider-title">
        {userCountry === 'UAE' ? 'Featured Rooms in Dubai' : `Featured Rooms in ${userCountry}`}
      </h2>
      <div className="room-slider-grid">
        {rooms.map((room) => (
          <div 
            key={room.id} 
            className="room-slide"
            onClick={() => navigate(`/rooms/${room.id}`)}
          >
            {room.photos && room.photos.length > 0 ? (
              <div className="room-slide-image">
                <img src={room.photos[0]} alt={room.title || room.city} />
                {room.shortStayAllowed && (
                  <div className="room-slide-badge">Short Stay</div>
                )}
              </div>
            ) : (
              <div className="room-slide-image room-slide-image-placeholder">
                <span>No Image</span>
              </div>
            )}
            
            <div className="room-slide-content">
              <h3 className="room-slide-title">
                {room.title || `${room.city}, ${room.area}`}
              </h3>
              <div className="room-slide-location">
                📍 {room.country} • {room.roomType || 'Room'}
              </div>
              
              {room.amenities && room.amenities.length > 0 && (
                <div className="room-slide-amenities">
                  {room.amenities.slice(0, 3).map((amenity, idx) => (
                    <span key={idx} className="room-slide-amenity-tag">{amenity}</span>
                  ))}
                  {room.amenities.length > 3 && (
                    <span className="room-slide-amenity-tag">+{room.amenities.length - 3}</span>
                  )}
                </div>
              )}
              
              {room.ratingAvg && (
                <div className="room-slide-rating">
                  ⭐ {room.ratingAvg.toFixed(1)}
                  {room.ratingCount && room.ratingCount > 0 && (
                    <span> ({room.ratingCount} reviews)</span>
                  )}
                </div>
              )}
              
              <div className="room-slide-price">
                {room.priceMonthly} AED <span>/month</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

