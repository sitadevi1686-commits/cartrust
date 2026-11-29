import { LISTINGS } from "../data/listings";
/** Replace this boundary with /predict when the trained model is served. */
export async function getListings() {
  return LISTINGS;
}
