/* Handbooks, shown on handbooks.html and as a shelf on the home page.
   Hand-edited: change this file and reload, no build needed.
   The text of a handbook lives in handbooks/<slug>.html, with one
   <section class="hb-ch"> per entry in `chapters`, in the same order.
   `time` is the length of the chapter's video (m:ss) and `video` is its
   YouTube id. `link` is the page the handbook is based on. */
window.HANDBOOKS = [
  {
    slug: "essence-of-linear-algebra",
    title: "Essence of Linear Algebra",
    subtitle: "3Blue1Brown · Grant Sanderson",
    link: "https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab",
    linkLabel: "YouTube playlist",
    chapters: [
      { title: "Vectors", time: "9:52", video: "fNk_zzaMoSs" },
      { title: "Linear combinations, span, and basis vectors", time: "9:59", video: "k7RM-ot2NWY" },
      { title: "Linear transformations and matrices", time: "10:59", video: "kYB8IZa5AuE" },
      { title: "Matrix multiplication as composition", time: "10:04", video: "XkY2DOUCWMU" },
      { title: "Three-dimensional linear transformations", time: "4:46", video: "rHLEWRxRGiM" },
      { title: "The determinant", time: "10:03", video: "Ip3X9LOh2dk" },
      { title: "Inverse matrices, column space and null space", time: "12:09", video: "uQhTuRlWMxw" },
      { title: "Nonsquare matrices as transformations between dimensions", time: "4:27", video: "v8VSDg_WQlA" },
      { title: "Dot products and duality", time: "14:12", video: "LyGKycYT2v0" },
      { title: "Cross products", time: "8:54", video: "eu6i7WJeinw" },
      { title: "Cross products in the light of linear transformations", time: "13:10", video: "BaM7OCEm3G0" },
      { title: "Cramer's rule, explained geometrically", time: "12:12", video: "jBsC34PxzoM" },
      { title: "Change of basis", time: "12:51", video: "P2LTAUO1TdA" },
      { title: "Eigenvectors and eigenvalues", time: "17:16", video: "PFDu9oVAE-g" },
      { title: "A quick trick for computing eigenvalues", time: "13:13", video: "e50Bj7jn9IQ" },
      { title: "Abstract vector spaces", time: "16:46", video: "TgKwz5Ikpc8" },
    ],
  },
];
