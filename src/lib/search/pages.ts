export type SitePage = { title: string; href: string; description: string; keywords: string };

/** Pages worth finding from the search box. */
export const sitePages: SitePage[] = [
  { title: "All vehicles", href: "/vehicles", description: "Browse every vehicle with filters", keywords: "cars stock inventory buy browse listings" },
  { title: "Import on Behalf", href: "/import-on-behalf", description: "Have a car imported from Japan or the UK", keywords: "import importation shipping dream car quotation japan uk singapore thailand cif clearing mombasa" },
  { title: "Sale on Behalf", href: "/sale-on-behalf", description: "Let Maridady present your car to buyers", keywords: "sell selling consign list my car owner" },
  { title: "Book an appointment", href: "/book-appointment", description: "Visit the office, get a representative, or meet online", keywords: "appointment book booking visit meeting viewing test drive representative online zoom" },
  { title: "Car alerts", href: "/car-alerts", description: "Get an email when a matching car is listed", keywords: "alert alerts notify notification email sms watch wanted" },
  { title: "Make an offer", href: "/vehicles", description: "Open a car and use Make an offer", keywords: "offer counter cash negotiate bid" },
  { title: "Car Carrier", href: "/car-carrier", description: "Vehicle transport from the port or anywhere in Kenya", keywords: "carrier transport truck delivery port mombasa tow ship" },
  { title: "Give us a referral", href: "/referral", description: "Refer a friend and choose a gift", keywords: "referral refer friend gift fuel card reward" },
  { title: "Review your car", href: "/review-your-car", description: "Review the car you bought", keywords: "review car model rating experience" },
  { title: "Our team", href: "/team", description: "Meet the Maridady Motors team", keywords: "team staff people founder eric manager sales" },
  { title: "Trade-in", href: "/trade-in", description: "Trade in your car towards your next one", keywords: "trade in trade-in exchange swap part exchange valuation cash offer upgrade" },
  { title: "Apply for finance", href: "/car-loan-calculator#apply", description: "Request a bank asset finance or Flexi-Pay quote", keywords: "apply finance application loan quote flexi pay flexipay deposit instalments" },
  { title: "Car Loan Calculator", href: "/car-loan-calculator", description: "Estimate monthly repayments and see bank finance requirements", keywords: "loan finance financing bank asset finance repayment interest deposit calculator documents requirements" },
  { title: "Partners", href: "/partners", description: "Dealer partnership benefits and registration", keywords: "dealer partner dealers register newsletter banner logo signboard" },
  { title: "Journal", href: "/blog", description: "Articles on importing, finance and car care", keywords: "blog articles news guides" },
  { title: "About Maridady Motors", href: "/about", description: "Who we are, mission and vision", keywords: "about company history kegeco mission vision values" },
  { title: "Contact", href: "/contact", description: "Phone, WhatsApp, email and directions", keywords: "contact phone whatsapp email address location map directions kiambu road ridgeways nairobi head office" },
  { title: "Sell your car", href: "/sell", description: "How to list your car: account, details, photos, review, live", keywords: "sell selling list my car seller steps how to post listing" },
  { title: "Post a vehicle", href: "/account", description: "Create an account to list a car for sale", keywords: "account sign in login register sell dealer seller post listing" },
  { title: "Track a request", href: "/track", description: "Follow an import, sale or vehicle request", keywords: "track tracking status request reference quote progress" },
  { title: "Customer reviews", href: "/reviews", description: "What visitors say, and write your own", keywords: "reviews ratings testimonials feedback" },
  { title: "Saved vehicles", href: "/saved", description: "Vehicles you have saved", keywords: "saved favourites favorites shortlist wishlist" },
  { title: "Privacy notice", href: "/privacy", description: "How your details are handled", keywords: "privacy data protection personal information" },
  { title: "Terms of use", href: "/terms", description: "Ground rules for this site", keywords: "terms conditions legal" },
];

/** Starting points shown when the search box is empty. */
export const popularSearches = ["Land Cruiser Prado", "Toyota hybrid", "SUV under 6m", "Nissan Note", "Diesel 4x4", "Automatic under 2m"];
