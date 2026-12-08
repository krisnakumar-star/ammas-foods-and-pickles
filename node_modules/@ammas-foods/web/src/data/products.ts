
export interface Product {
  id: string;
  name: string;
  description: string;
  weight: string;
  price: number;
  image: string;
  category: string;
  featured?: boolean;
}

export const products: Product[] = [
  {
    id: "mango-pickle",
    name: "Mango Pickle",
    description:
      "A traditional favourite with the familiar taste of homemade mango pickle.",
    weight: "250g",
    price: 160,
    image: "/images/pickle-product-02.jpeg",
    category: "Traditional Pickle",
    featured: true,
  },
  {
    id: "gongura-pickle",
    name: "Gongura Pickle",
    description:
      "A classic Andhra-style pickle known for its distinctive tangy flavour.",
    weight: "250g",
    price: 160,
    image: "/images/WhatsApp%20Image%202026-12-05%20at%207.53.05%20PM%20(1).jpeg",
    category: "Traditional Pickle",
    featured: true,
  },
  {
    id: "lemon-pickle",
    name: "Lemon Pickle",
    description:
      "A traditional lemon pickle with a tangy, savoury character.",
    weight: "250g",
    price: 160,
    image: "/images/lemon-pickle-poster.jpeg",
    category: "Traditional Pickle",
    featured: true,
  },
  {
    id: "tomato-pickle",
    name: "Tomato Pickle",
    description:
      "A delicious traditional-style tomato pickle for everyday meals.",
    weight: "250g",
    price: 160,
    image: "/images/pickle-product-03.jpeg",
    category: "Traditional Pickle",
    featured: true,
  },
  {
    id: "mixed-pickle",
    name: "Mixed Pickle",
    description:
      "A combination pickle for those who enjoy a variety of flavours.",
    weight: "250g",
    price: 180,
    image: "/images/WhatsApp%20Image%202026-12-05%20at%207.53.03%20PM%20(1).jpeg",
    category: "Special Pickle",
    featured: true,
  },
];
