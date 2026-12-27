// Steps are tied to reviewed variants. Other products use their package directions.
const stepsById = {
  101: ["Cleanse", 1],
  102: ["Moisturize", 2],
  103: ["Face oil", 3],
  104: ["Wash", 1],
  105: ["Hair serum", 2]
};

function buildChatRoutine(products, profile) {
  const routines = [];
  const lifestyleTips = [];
  const categories = [
    ["skincare", "Skincare", profile.skinType, "skin"],
    ["haircare", "Haircare", profile.hairType, "hair"]
  ];
  for (const [category, label, type, area] of categories) {
    const matches = products.filter(product => product.category === category);
    if (!matches.length) continue;
    const steps = matches.map(product => {
      const [action, order] = stepsById[product.productId] || ["Product care", 4];
      return { productId: product.productId, action, order };
    }).sort((a, b) => a.order - b.order).map(({ productId, action }) => ({ productId, action }));
    routines.push({ category, title: type ? label + " for " + type + " " + area : label, steps });
    if (category === "skincare") {
      lifestyleTips.push("Keep a simple routine and introduce new products one at a time.");
    }
    if (category === "haircare") {
      const frizz = matches.some(product => product.match.concerns.includes("frizz"));
      lifestyleTips.push(frizz
        ? "If frizz is a concern, try blotting wet hair gently with a towel instead of rubbing it."
        : "Keep your comb or brush clean as part of your regular hair care routine.");
    }
  }
  return { routines, lifestyleTips };
}

module.exports = { buildChatRoutine };
