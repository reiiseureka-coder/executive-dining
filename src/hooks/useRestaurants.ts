import { useEffect, useState } from "react";
import { getRestaurants, type RestaurantListing } from "../lib/restaurants";

export function useRestaurants() {
  const [listing, setListing] = useState<RestaurantListing | null>(null);

  useEffect(() => {
    let active = true;
    void getRestaurants().then((result) => {
      if (active) setListing(result);
    });
    return () => {
      active = false;
    };
  }, []);

  return listing;
}
