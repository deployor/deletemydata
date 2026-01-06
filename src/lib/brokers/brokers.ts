export type Broker = {
  id: string;
  name: string;
  contactEmail: string;
  website?: string;
};

export const BROKERS: Broker[] = [
  {
    id: "evilbee",
    name: "The evil B2B SAS",
    contactEmail: "privacy@b2b.sassy",
    website: "https://bee.example",
  },
  {
    id: "breadco",
    name: "Euan the evil data collector",
    contactEmail: "we@bread.co",
    website: "https://bread.yes",
  },
  {
    id: "Cheese Corp",
    name: "I... Cheese",
    contactEmail: "i@cheese.yes",
    website: "https://cheese.com",
  },
];
