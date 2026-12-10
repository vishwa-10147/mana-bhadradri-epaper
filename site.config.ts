export const site = {
  name: "మన భద్రాద్రి",
  tagline: "మన ప్రాంతం... మన వార్తలు..",
  timeZone: "Asia/Kolkata",
  // News categories, in menu order. The slug is the web address (/category/<slug>) and is saved with each article:
  // rename a label freely, but don't change a slug once articles use it.
  categories: [
    { slug: "bhadradri", label: "భద్రాద్రి" },
    { slug: "bhadrachalam", label: "భద్రాచలం" },
    { slug: "telangana", label: "తెలంగాణ" },
    { slug: "andhra-pradesh", label: "ఆంధ్రప్రదేశ్" },
    { slug: "politics", label: "రాజకీయాలు" },
    { slug: "crime", label: "క్రైమ్" },
    { slug: "special", label: "ప్రత్యేక కథనాలు" },
  ],
  // Ticker lines shown only while no article is marked "breaking".
  breaking: [
    "భద్రాద్రి జిల్లా తాజా వార్తలు",
    "భద్రాచలం దేవస్థానం అప్డేట్స్",
    "గోదావరి పరివాహక ప్రాంతం వార్తలు",
    "తెలంగాణ - ఆంధ్రప్రదేశ్ ముఖ్యాంశాలు",
  ],
};

export const categoryLabel = (slug: string) => site.categories.find((c) => c.slug === slug)?.label ?? slug;

export const menu = [
  { label: "హోమ్", href: "/" },
  { label: "తాజా వార్తలు", href: "/latest" },
  ...site.categories.map((c) => ({ label: c.label, href: `/category/${c.slug}` })),
  { label: "వీడియోలు", href: "/videos" },
  { label: "ఈ-పేపర్", href: "/epaper" },
];
