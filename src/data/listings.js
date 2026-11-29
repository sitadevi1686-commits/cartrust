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
