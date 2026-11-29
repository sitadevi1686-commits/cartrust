// Demo listings. Columns mirror the CarDekho used-car dataset (name, year, selling_price, km_driven,
// fuel, seller_type, transmission, owner). `fair_price` is what the backend price model will return;
// swap this file for an API call once the model is served. Ids 3, 5 and 8 are planted "tampered" listings.
export const LISTINGS = [
  { id: "gal-2011-mum", car: "gallardo", year: 2011, selling_price: 1.32e7, fair_price: 1.36e7, km_driven: 41500, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "Second Owner", city: "Mumbai", paint: "#e9b31b" },
  { id: "gal-2013-blr", car: "gallardo", year: 2013, selling_price: 1.69e7, fair_price: 1.48e7, km_driven: 28000, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "First Owner", city: "Bengaluru", paint: "#e9e7e1" },
  { id: "gal-2010-del", car: "gallardo", year: 2010, selling_price: 1.21e7, fair_price: 1.24e7, km_driven: 4200, fuel: "Petrol", seller_type: "Individual", transmission: "Manual", owner: "Third Owner", city: "New Delhi", paint: "#e2561d" },
  { id: "gtr-2017-pun", car: "gtr", year: 2017, selling_price: 2.48e7, fair_price: 2.45e7, km_driven: 36800, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "First Owner", city: "Pune", paint: "#e9e7e1" },
  { id: "gtr-2015-hyd", car: "gtr", year: 2015, selling_price: 1.29e7, fair_price: 2.05e7, km_driven: 52000, fuel: "Petrol", seller_type: "Individual", transmission: "Automatic", owner: "Second Owner", city: "Hyderabad", paint: "#6c7075" },
  { id: "gtr-2016-che", car: "gtr", year: 2016, selling_price: 2.21e7, fair_price: 2.2e7, km_driven: 268000, fuel: "Petrol", seller_type: "Individual", transmission: "Automatic", owner: "Fourth & Above Owner", city: "Chennai", paint: "#0d0e10" },
  { id: "sen-2019-mum", car: "senna", year: 2019, selling_price: 9.8e7, fair_price: 9.6e7, km_driven: 6100, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "First Owner", city: "Mumbai", paint: "#c8261b" },
  { id: "sen-2020-gur", car: "senna", year: 2020, selling_price: 6.1e7, fair_price: 9.9e7, km_driven: 5200, fuel: "Petrol", seller_type: "Individual", transmission: "Automatic", owner: "First Owner", city: "Gurugram", paint: "#173d8c" },
  { id: "sen-2019-blr", car: "senna", year: 2019, selling_price: 1.08e8, fair_price: 9.5e7, km_driven: 8900, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "Second Owner", city: "Bengaluru", paint: "#1f5a3e" },
];

// Photo-only Porsche listings (garage only; no 3D showroom). "p911-ts-2020-mum" is a planted fake.
export const PORSCHE_LISTINGS = [
  { id: "p911-gt3-2021-del", car: "porsche", model: "911 GT3", image: "/porsche/911-gt3.avif", year: 2021, selling_price: 2.45e7, fair_price: 2.55e7, km_driven: 14000, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "First Owner", city: "New Delhi" },
  { id: "p911-ts-2020-mum", car: "porsche", model: "911 Turbo S", image: "/porsche/911-turbo-s.avif", year: 2020, selling_price: 1.95e7, fair_price: 2.9e7, km_driven: 21000, fuel: "Petrol", seller_type: "Individual", transmission: "Automatic", owner: "First Owner", city: "Mumbai" },
  { id: "p911-c4gts-2022-blr", car: "porsche", model: "911 Carrera 4 GTS", image: "/porsche/911-carrera-4-gts.avif", year: 2022, selling_price: 1.98e7, fair_price: 1.78e7, km_driven: 11500, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "First Owner", city: "Bengaluru" },
  { id: "ptay-4s-2021-pun", car: "porsche", model: "Taycan 4S", image: "/porsche/taycan-4s.avif", year: 2021, selling_price: 1.12e7, fair_price: 1.1e7, km_driven: 31000, fuel: "Electric", seller_type: "Dealer", transmission: "Automatic", owner: "Second Owner", city: "Pune" },
  { id: "pmac-gts-2019-hyd", car: "porsche", model: "Macan GTS", image: "/porsche/macan-gts.avif", year: 2019, selling_price: 6.8e6, fair_price: 7e6, km_driven: 118000, fuel: "Petrol", seller_type: "Individual", transmission: "Automatic", owner: "Third Owner", city: "Hyderabad" },
  { id: "pcay-gts-2018-che", car: "porsche", model: "Cayenne GTS", image: "/porsche/cayenne-gts.avif", year: 2018, selling_price: 7.2e6, fair_price: 7.4e6, km_driven: 62000, fuel: "Petrol", seller_type: "Dealer", transmission: "Automatic", owner: "Second Owner", city: "Chennai" },
  // 3D Porsche listings (showroom-ready). "gt3r-2024-che" is a planted fake.
  { id: "p930-1977-mum", car: "p930", year: 1977, selling_price: 1.72e7, fair_price: 1.65e7, km_driven: 86000, fuel: "Petrol", seller_type: "Individual", transmission: "Manual", owner: "Fourth & Above Owner", city: "Mumbai", paint: "#c8261b" },
  { id: "p996-2000-blr", car: "p996", year: 2000, selling_price: 3.8e6, fair_price: 3.6e6, km_driven: 142000, fuel: "Petrol", seller_type: "Dealer", transmission: "Manual", owner: "Second Owner", city: "Bengaluru", paint: "#6c7075" },
  { id: "gt3r-2024-che", car: "gt3r", year: 2024, selling_price: 5.2e7, fair_price: 7.9e7, km_driven: 2100, fuel: "Petrol", seller_type: "Individual", transmission: "Automatic", owner: "First Owner", city: "Chennai" },
];

export const ALL_LISTINGS = [...LISTINGS, ...PORSCHE_LISTINGS];
