const Hotel = require('../models/Hotel');

const sampleHotels = [
  // GOA (3 options)
  {
    name: 'Taj Holiday Village Resort & Spa (Simulated)',
    city: 'Goa',
    location: 'Sinquerim Beach, North Goa',
    description: 'Terracotta-roofed beachfront cottages surrounded by lush tropical gardens along Candolim-Sinquerim shoreline.',
    image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    pricePerNight: 4500,
    availableRooms: 10,
    roomTypes: [
      { name: 'Superior Garden Cottage', pricePerNight: 4500, capacity: 2 },
      { name: 'Luxury Sea View Villa', pricePerNight: 7200, capacity: 3 },
    ],
    amenities: ['Breakfast Included', 'Beach Access', 'Infinity Pool', 'Free Wi-Fi', 'Spa'],
    checkInTime: '14:00',
    checkOutTime: '11:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },
  {
    name: 'Alila Diwa Goa Boutique Retreat (Simulated)',
    city: 'Goa',
    location: 'Majorda, South Goa',
    description: 'Serene contemporary Goan architecture overlooking lush paddy fields, 5 minutes from Majorda beach.',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    pricePerNight: 3900,
    availableRooms: 14,
    roomTypes: [
      { name: 'Terrace Room', pricePerNight: 3900, capacity: 2 },
      { name: 'Family Loft Suite', pricePerNight: 6200, capacity: 4 },
    ],
    amenities: ['Breakfast Included', 'Outdoor Pool', 'Free Wi-Fi', 'Fitness Center', 'Airport Shuttle'],
    checkInTime: '15:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Free cancellation up to 48 hours prior (Simulated)',
    isSimulated: true,
  },
  {
    name: 'Zostel & Coastal Suites Vagator (Simulated)',
    city: 'Goa',
    location: 'Vagator Cliff, North Goa',
    description: 'Clean, vibrant boutique coastal stay minutes from Vagator Sunset Point and Chapora Fort.',
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
    rating: 4.4,
    pricePerNight: 2800,
    availableRooms: 18,
    roomTypes: [
      { name: 'Deluxe Balcony Room', pricePerNight: 2800, capacity: 2 },
      { name: 'Studio Suite', pricePerNight: 4100, capacity: 2 },
    ],
    amenities: ['Free Wi-Fi', 'Breakfast Included', 'Pool', 'Co-working Lounge'],
    checkInTime: '13:00',
    checkOutTime: '11:00',
    cancellationPolicy: 'Non-refundable within 24 hours (Simulated)',
    isSimulated: true,
  },

  // MUMBAI (2 options)
  {
    name: 'The Oberoi Nariman Point (Simulated)',
    city: 'Mumbai',
    location: 'Marine Drive, South Mumbai',
    description: 'Iconic luxury seafront hotel offering panoramic views of the Arabian Sea and Queen’s Necklace.',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    pricePerNight: 8500,
    availableRooms: 8,
    roomTypes: [
      { name: 'Luxury City View Room', pricePerNight: 8500, capacity: 2 },
      { name: 'Premier Ocean View', pricePerNight: 11800, capacity: 2 },
    ],
    amenities: ['Breakfast Included', 'Ocean View', 'Heated Pool', '24x7 Concierge', 'Spa'],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },
  {
    name: 'Ginger Bandra Kurla Business Stay (Simulated)',
    city: 'Mumbai',
    location: 'Bandra Kurla Complex, Mumbai',
    description: 'Smart modern business hotel near BKC convention center and Mumbai Domestic Terminal.',
    image: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
    rating: 4.3,
    pricePerNight: 4400,
    availableRooms: 22,
    roomTypes: [
      { name: 'Smart Luxe Queen', pricePerNight: 4400, capacity: 2 },
      { name: 'Executive Twin', pricePerNight: 5300, capacity: 2 },
    ],
    amenities: ['Breakfast Included', 'Free Wi-Fi', 'Gym', 'Workspace Desk'],
    checkInTime: '14:00',
    checkOutTime: '11:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },

  // DELHI (2 options)
  {
    name: 'The Imperial Connaught Heritage (Simulated)',
    city: 'Delhi',
    location: 'Janpath, Connaught Place, New Delhi',
    description: 'Classic colonial-era sanctuary located in the heart of New Delhi with tranquil landscaped gardens.',
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    pricePerNight: 7800,
    availableRooms: 9,
    roomTypes: [
      { name: 'Heritage Room', pricePerNight: 7800, capacity: 2 },
      { name: 'Royal Suite', pricePerNight: 12500, capacity: 3 },
    ],
    amenities: ['Breakfast Included', 'Pool', 'Free Wi-Fi', 'Fine Dining', 'Spa'],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },
  {
    name: 'Bloomrooms Aerocity Transit Hotel (Simulated)',
    city: 'Delhi',
    location: 'Aerocity, Near IGI Airport, New Delhi',
    description: 'Bright, minimalist transit hotel 7 minutes from Delhi T3 terminal with high-speed Wi-Fi and cafe.',
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    rating: 4.4,
    pricePerNight: 3800,
    availableRooms: 25,
    roomTypes: [
      { name: 'Standard Queen', pricePerNight: 3800, capacity: 2 },
      { name: 'Studio King', pricePerNight: 4800, capacity: 2 },
    ],
    amenities: ['Breakfast Included', 'Free Wi-Fi', 'Airport Proximity', '24hr Cafe'],
    checkInTime: '14:00',
    checkOutTime: '11:00',
    cancellationPolicy: 'Free cancellation up to 12 hours prior (Simulated)',
    isSimulated: true,
  },

  // BANGALORE (2 options)
  {
    name: 'ITC Gardenia Indiranagar Corridor (Simulated)',
    city: 'Bangalore',
    location: 'Residency Road, Bengaluru',
    description: 'LEED Platinum green luxury hotel surrounded by Bangalore’s signature rain trees and dining hubs.',
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    pricePerNight: 6900,
    availableRooms: 11,
    roomTypes: [
      { name: 'Towers Exclusive', pricePerNight: 6900, capacity: 2 },
      { name: 'Garden Suite', pricePerNight: 9800, capacity: 3 },
    ],
    amenities: ['Breakfast Included', 'Pool', 'Free Wi-Fi', 'EV Charging', 'Spa'],
    checkInTime: '15:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },
  {
    name: 'Treebo TechPark Koramangala (Simulated)',
    city: 'Bangalore',
    location: 'Koramangala 4th Block, Bengaluru',
    description: 'Modern urban stay popular with founders and remote engineers, steps from cafes and co-working spaces.',
    image: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=800&q=80',
    rating: 4.3,
    pricePerNight: 3200,
    availableRooms: 19,
    roomTypes: [
      { name: 'Oak Standard', pricePerNight: 3200, capacity: 2 },
      { name: 'Maple Deluxe', pricePerNight: 4100, capacity: 2 },
    ],
    amenities: ['Breakfast Included', 'Free Wi-Fi', 'Work Desk', 'Parking'],
    checkInTime: '12:00',
    checkOutTime: '11:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },

  // HYDERABAD (1 option)
  {
    name: 'Novotel HITEC City Convention Stay (Simulated)',
    city: 'Hyderabad',
    location: 'HITEC City, Madhapur, Hyderabad',
    description: 'Contemporary business resort adjacent to Cyber Towers with outdoor pool and high-speed fiber Wi-Fi.',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    rating: 4.6,
    pricePerNight: 4900,
    availableRooms: 16,
    roomTypes: [
      { name: 'Superior King', pricePerNight: 4900, capacity: 2 },
      { name: 'Premier Executive', pricePerNight: 6600, capacity: 2 },
    ],
    amenities: ['Breakfast Included', 'Pool', 'Free Wi-Fi', 'Gym', 'Lounge'],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },

  // CHENNAI (1 option)
  {
    name: 'Taj Fisherman’s Cove Marina (Simulated)',
    city: 'Chennai',
    location: 'Covelong Beach / ECR, Chennai',
    description: 'Coastal retreat built on the ramparts of a historic Dutch fort overlooking the Bay of Bengal.',
    image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    pricePerNight: 4800,
    availableRooms: 12,
    roomTypes: [
      { name: 'Sea View Cottage', pricePerNight: 4800, capacity: 2 },
      { name: 'Villa Suite', pricePerNight: 7500, capacity: 3 },
    ],
    amenities: ['Breakfast Included', 'Beachfront', 'Pool', 'Free Wi-Fi', 'Spa'],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    cancellationPolicy: 'Free cancellation up to 24 hours prior (Simulated)',
    isSimulated: true,
  },
];

async function seedHotels() {
  const count = await Hotel.countDocuments();
  if (count > 0) {
    console.log(`[Seed] Hotels already seeded (${count} items)`);
    return;
  }
  await Hotel.insertMany(sampleHotels);
  console.log(`[Seed] Inserted ${sampleHotels.length} simulated hotels`);
}

module.exports = { seedHotels, sampleHotels };
