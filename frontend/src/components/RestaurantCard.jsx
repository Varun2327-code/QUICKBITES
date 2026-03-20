import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Star, Clock, MapPin } from 'lucide-react';

const RestaurantCard = ({ restaurant, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.08 }}
  >
    {/* whole card clickable */}
    <Link
      to={`/menu/${restaurant._id}`}
      className="
        block overflow-hidden rounded-3xl
        shadow-lg hover:shadow-2xl
        transition-transform duration-500
        hover:-translate-y-2 cursor-pointer
      "
    >
      {/* ---------- top image ---------- */}
      <div className="relative group">
        <img
          src={restaurant.image || '/placeholder-restaurant.jpg'}
          alt={restaurant.name}
          className="
            w-full h-56 object-cover
            transition-transform duration-500 group-hover:scale-105
          "
          onError={(e) => (e.target.src = '/placeholder-restaurant.jpg')}
        />

        {restaurant.features?.includes('Promoted') && (
          <span className="absolute top-4 left-4 bg-green-600 text-white text-xs font-semibold px-2 py-1 rounded-md z-10">
            Promoted
          </span>
        )}
      </div>

      {/* ---------- white info panel ---------- */}
      <div className="bg-white pt-3 pb-4 px-4 space-y-2 rounded-b-3xl">
        <h3 className="text-lg font-semibold truncate group-hover:text-green-700">
          {restaurant.name}
        </h3>
        <p className="text-xs text-gray-500 truncate">
          {restaurant.cuisine.join(', ')}
        </p>

        {/* rating + time */}
        <div className="flex justify-between text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <Star className="w-4 h-4 text-yellow-400" />
            {restaurant.rating.toFixed(1)}
            <span className="text-xs">({restaurant.totalReviews})</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {restaurant.deliveryTime}
          </span>
        </div>

        {/* area + price */}
        <div className="flex justify-between text-xs text-gray-500">
          <span className="flex items-center gap-1 truncate max-w-[55%]">
            <MapPin className="w-3 h-3" />
            {restaurant.location.area}
          </span>
          <span>{restaurant.priceRange}</span>
        </div>
      </div>
    </Link>
  </motion.div>
);

export default RestaurantCard;
