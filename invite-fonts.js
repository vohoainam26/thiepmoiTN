(function () {
  // Only fonts offered by Google Fonts are listed here. Load a chosen family on demand.
  const families = [
    { name: "Bricolage Grotesque", group: "Hiện đại", weights: true },
    { name: "Momo Signature", group: "Viết tay" },
    { name: "Be Vietnam Pro", group: "Hiện đại", weights: true },
    { name: "Work Sans", group: "Hiện đại", weights: true },
    { name: "Manrope", group: "Hiện đại", weights: true },
    { name: "Nunito", group: "Hiện đại", weights: true },
    { name: "Montserrat", group: "Hiện đại", weights: true },
    { name: "Quicksand", group: "Hiện đại", weights: true },
    { name: "Raleway", group: "Hiện đại", weights: true },
    { name: "Lexend", group: "Hiện đại", weights: true },
    { name: "Lora", group: "Có chân", weights: true },
    { name: "Merriweather", group: "Có chân", weights: true },
    { name: "Playfair Display", group: "Có chân", weights: true },
    { name: "Roboto Slab", group: "Có chân", weights: true },
    { name: "Dancing Script", group: "Viết tay", weights: true },
    { name: "Mali", group: "Viết tay", weights: true },
    { name: "Charm", group: "Viết tay", weights: true },
    { name: "Amatic SC", group: "Viết tay", weights: true },
    { name: "Patrick Hand", group: "Viết tay" },
    { name: "Pacifico", group: "Viết tay" },
    { name: "Lobster", group: "Viết tay" },
    { name: "Great Vibes", group: "Viết tay" },
    { name: "Allura", group: "Viết tay" },
    { name: "Sriracha", group: "Viết tay" },
    { name: "Moon Dance", group: "Viết tay" },
  ];
  const byName = new Map(families.map((font) => [font.name, font]));
  const requested = new Set(["Bricolage Grotesque", "Momo Signature", "Work Sans"]);
  const fields = [
    "titleFont", "titleUppercase", "titleBold",
    "graduateFont", "graduateUppercase", "graduateBold",
    "guestFont", "guestUppercase", "guestBold",
  ];

  function load(name) {
    const font = byName.get(name);
    if (!font || requested.has(name)) return;
    requested.add(name);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    const family = encodeURIComponent(name).replace(/%20/g, "+");
    link.href = `https://fonts.googleapis.com/css2?family=${family}${font.weights ? ":wght@400;700" : ""}&display=swap`;
    document.head.append(link);
  }

  function apply(element, name, uppercase, bold, normalWeight = 400, defaultName = "") {
    if (!element) return;
    const font = byName.get(name);
    if (!font) return;
    load(name);
    element.style.fontFamily = `"${font.name}", sans-serif`;
    element.style.fontWeight = bold === "true" ? "700" : String(normalWeight);
    element.style.textTransform = uppercase === "true" ? "uppercase" : "none";
    element.style.lineHeight = name === defaultName && uppercase !== "true" ? "" : "1.24";
    element.style.letterSpacing = name === defaultName ? "" : "normal";
  }

  window.InviteFonts = Object.freeze({ families, fields, apply, load, has: (name) => byName.has(name) });
})();
