// Facts from the Deep Learning project report, used by the STATIC pages (landing, model docs).
// The charts do not use this file: they load their data from the API.
export const dataset = {
  name: "OGYEIv2",
  source: "https://www.kaggle.com/datasets/richardradli/ogyeiv2",
  original: 4480,
  cleaned: 4206,
  classes: 112,
  split: { train: 2862, validation: 672, test: 672 },
};

export const models = [
  { name: "Custom CNN", accuracy: 80.51, precision: 81.73, recall: 80.51, f1: 79.6, params: 2382672, gmacs: 2.82, epochs: 50 },
  { name: "EfficientNet-B0", accuracy: 98.66, precision: 99.0, recall: 98.66, f1: 98.61, params: 4151020, gmacs: 0.39, epochs: 30 },
];

export const group = [
  { name: "Dua Mehmood", roll: "241391" },
  { name: "Muattar Imam", roll: "241451" },
  { name: "Mahnoor", roll: "241453" },
];

// A few cleaned OGYEIv2 test crops for the landing page and the "try a sample" buttons
export const samples = [
  { file: "concor_10_mg.jpg", label: "Concor 10 mg" },
  { file: "strepsils.jpg", label: "Strepsils" },
  { file: "no_spa_40_mg.jpg", label: "No-Spa 40 mg" },
  { file: "cold_fx.jpg", label: "Cold-FX" },
  { file: "magne_b6.jpg", label: "Magne B6" },
  { file: "nurofen_forte_400_mg.jpg", label: "Nurofen Forte 400 mg" },
];
