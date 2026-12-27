# Product catalogue plan

Shop, details and Services use the API. Backend products use beaura_dev.products separately from user storage. IDs 101–109 follow C1 order. 106, 108 and 109 remain disabled.

## MongoDB products collection

Use one record per pack size or variant. Keep a unique stable productId for URLs and carts. Never reassign demo IDs 1–9 to unrelated products. An obsolete link should show an unavailable state. Flag stale beaura_cart entries for review before checkout.

| Fields | Review criteria |
| --- | --- |
| brand, name, quantity, unit | Match the exact pack on the brand's product page. Cards use category art pending photo clearance. |
| pricePaise, currency, sourceUrl, checkedAt | Store integer paise and INR. Record the dated Indian price for that pack. |
| category, audience, skinTypes, hairTypes, concerns | Use reviewed tags. Shared products can appear in both sections. |
| ingredients, ingredientCoverage, sourceUrl | Preserve unknowns. Chat withholds results when it identifies a stated ingredient restriction. |
| active, recommendationApproved | Require review before publication and explicit approval for recommendations. |

The [C1 register](CATALOGUE_RESEARCH.md) covers nine candidate packs. Keep ingredientCoverage (full or partial) and availability separate from active and recommendationApproved. Default both approval flags to false. Preserve the displayed price and optional reference price separately. Refresh before activation. The register is alphabetical, so never infer ingredient concentration from its order.
