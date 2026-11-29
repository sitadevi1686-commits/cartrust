// The three 3D models (CC-BY-4.0, credited in the site footer). `paint` = material names recoloured in the showroom.
export const CARS = {
  gallardo: {
    make: "Lamborghini", model: "Gallardo LP560-4", body: "Coupé", url: "/models/gallardo.glb",
    paint: ["gallardo_paint"], newPrice: 2.6e7, maintenanceBase: 650000, typicalKmYear: 5000,
    credit: { title: "Lamborghini Gallardo lp560", author: "Black Snow", href: "https://sketchfab.com/3d-models/lamborghini-gallardo-lp560-86691e28bae34cffa896b148c895e58d" },
  },
  gtr: {
    make: "Nissan", model: "GT-R R35 NISMO", body: "Coupé", url: "/models/gtr.glb",
    paint: ["nismo_gtr_paint"], newPrice: 3.2e7, maintenanceBase: 420000, typicalKmYear: 8000,
    credit: { title: "Nissan GTR R35 Nismo", author: "DRIVER-FIRE", href: "https://sketchfab.com/3d-models/nissan-gtr-r35-nismo-3ada6685647f46d99f53e3d41251d2d4" },
  },
  senna: {
    make: "McLaren", model: "Senna", body: "Hypercar", url: "/models/senna.glb",
    paint: ["sennapaintmain", "sennapaint"], newPrice: 1.15e8, maintenanceBase: 1400000, typicalKmYear: 2500,
    credit: { title: "McLaren Senna Free", author: "Black Snow", href: "https://sketchfab.com/3d-models/mclaren-senna-free-ea3e43a6eb004853a87fe9c58422eb96" },
  },
};

export const PAINTS = [
  { name: "Rosso Signal", hex: "#c8261b" },
  { name: "Giallo", hex: "#e9b31b" },
  { name: "Arancio", hex: "#e2561d" },
  { name: "Bianco", hex: "#e9e7e1" },
  { name: "Grigio", hex: "#6c7075" },
  { name: "Nero", hex: "#0d0e10" },
  { name: "Blu", hex: "#173d8c" },
  { name: "Verde", hex: "#1f5a3e" },
];
