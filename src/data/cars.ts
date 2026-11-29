// 3D models (Sketchfab; licence per credit, shown in the footer and showroom). `paint` = material names recoloured in the showroom.
export const CARS = {
  gallardo: {
    make: "Lamborghini", model: "Gallardo LP560-4", body: "Coupé", url: "/models/gallardo.glb",
    paint: ["gallardo_paint"], newPrice: 2.6e7, maintenanceBase: 650000, typicalKmYear: 5000, engine: "rear",
    credit: { title: "Lamborghini Gallardo lp560", author: "Black Snow", license: "CC BY 4.0", href: "https://sketchfab.com/3d-models/lamborghini-gallardo-lp560-86691e28bae34cffa896b148c895e58d" },
  },
  gtr: {
    make: "Nissan", model: "GT-R R35 NISMO", body: "Coupé", url: "/models/gtr.glb",
    paint: ["nismo_gtr_paint"], newPrice: 3.2e7, maintenanceBase: 420000, typicalKmYear: 8000, engine: "front",
    credit: { title: "Nissan GTR R35 Nismo", author: "DRIVER-FIRE", license: "CC BY 4.0", href: "https://sketchfab.com/3d-models/nissan-gtr-r35-nismo-3ada6685647f46d99f53e3d41251d2d4" },
  },
  senna: {
    make: "McLaren", model: "Senna", body: "Hypercar", url: "/models/senna.glb",
    paint: ["sennapaintmain", "sennapaint"], newPrice: 1.15e8, maintenanceBase: 1400000, typicalKmYear: 2500, engine: "rear",
    credit: { title: "McLaren Senna Free", author: "Black Snow", license: "CC BY 4.0", href: "https://sketchfab.com/3d-models/mclaren-senna-free-ea3e43a6eb004853a87fe9c58422eb96" },
  },
  // Porsche 3D models are non-commercial licences (fine for a hackathon demo, not for a commercial product).
  p930: {
    make: "Porsche", model: "911 Turbo (930)", short: "930 Turbo", body: "Coupé", url: "/models/p930.glb",
    paint: ["paint.001"], newPrice: 1.5e7, maintenanceBase: 450000, typicalKmYear: 1500, engine: "rear",
    credit: { title: "1975 Porsche 911 (930) Turbo", author: "VTX", license: "CC BY-NC-SA 4.0", href: "https://sketchfab.com/3d-models/1975-porsche-911-930-turbo-86b165439ff4483a981629ffc10d4e10" },
  },
  p996: {
    make: "Porsche", model: "911 Carrera (996)", short: "996 Carrera", body: "Coupé", url: "/models/p996.glb",
    paint: ["CarPaint"], newPrice: 1.2e7, maintenanceBase: 280000, typicalKmYear: 9000, engine: "rear",
    credit: { title: "2000 Porsche 911 Carrera (996)", author: "Ddiaz Design", license: "CC BY-NC-SA 4.0", href: "https://sketchfab.com/3d-models/2000-porsche-911-carrera-996-537f06116f1f40d7bc0de28a7ab653da" },
  },
  gt3r: {
    make: "Porsche", model: "911 GT3 R Rennsport", short: "GT3 R", body: "Track car", url: "/models/gt3r.glb",
    paint: [], newPrice: 9e7, maintenanceBase: 2500000, typicalKmYear: 3000, engine: "rear", // printed livery: no repaint
    credit: { title: "Porsche 911 GT3 R Rennsport", author: "vecarz", license: "CC BY-NC 4.0", href: "https://sketchfab.com/3d-models/porsche-911-gt3-r-rennsport-wwwvecarzcom-a589b27d8a614f79a9ba489e7a08076b" },
  },
};

// Photo-only series for the garage (no 3D model). Photos: porsche.com model overview, judges-only demo.
export const PORSCHE = {
  make: "Porsche", model: "Line-up", body: "Mixed", photoOnly: true,
  newPrice: 2.2e7, maintenanceBase: 350000, typicalKmYear: 9000,
  credit: { title: "Model photos", author: "porsche.com", license: "demo use", href: "https://www.porsche.com/usa/models/" },
};

// Every series the garage can show: the 3D cars plus the photo-only Porsche line-up.
export const SERIES = { ...CARS, porsche: PORSCHE };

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
