// Mock Data for Swiggy/Zomato style Food Ordering App

export const RESTAURANTS = [
  {
    id: "r1",
    name: "The Royal Biryani & Kebabs",
    cuisine: "Biryani, North Indian, Mughlai",
    rating: 4.6,
    ratingCount: "10K+",
    deliveryTime: 28,
    costForTwo: 450,
    veg: false,
    featured: true,
    discount: "50% OFF up to ₹100",
    lat: 17.3850,
    lng: 78.4867,
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&auto=format&fit=crop&q=80",
    menu: [
      {
        id: "m101",
        name: "Special Chicken Dum Biryani",
        price: 320,
        description: "Richly flavored aromatic basmati rice layered with marinated chicken, cooked in absolute dum style with secret royal spices. Serves 1-2.",
        rating: 4.8,
        ratingCount: 1820,
        category: "Bestsellers",
        isVeg: false,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m102",
        name: "Paneer Tikka Biryani",
        price: 280,
        description: "Tender paneer cubes marinated in tikka spices, charcoal-grilled, and layered with spiced biryani rice.",
        rating: 4.5,
        ratingCount: 940,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m103",
        name: "Murg Malai Kebab",
        price: 290,
        description: "Boneless chicken pieces marinated in creamy cheese, yogurt, and mild spices, grilled to melt-in-your-mouth perfection.",
        rating: 4.7,
        ratingCount: 720,
        category: "Starters",
        isVeg: false,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1626132647523-66f5bf380027?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m104",
        name: "Tandoori Soya Chaap",
        price: 210,
        description: "Soya chaap marinated in spiced yogurt and grilled in traditional clay oven. Juicy and smoky.",
        rating: 4.2,
        ratingCount: 310,
        category: "Starters",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m105",
        name: "Butter Chicken Masala",
        price: 340,
        description: "Classic Indian dish. Boneless tandoori chicken cooked in a rich, buttery, creamy red tomato gravy. Medium spicy.",
        rating: 4.7,
        ratingCount: 2310,
        category: "Main Course",
        isVeg: false,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m106",
        name: "Garlic Naan",
        price: 60,
        description: "Soft leavened flatbread topped with minced garlic and coriander, baked fresh in tandoor with premium butter.",
        rating: 4.6,
        ratingCount: 4520,
        category: "Main Course",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m107",
        name: "Double Ka Meetha",
        price: 110,
        description: "Traditional bread pudding dessert of fried bread slices soaked in hot milk with spices, including saffron and cardamom.",
        rating: 4.5,
        ratingCount: 220,
        category: "Desserts",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&auto=format&fit=crop&q=80"
      }
    ]
  },
  {
    id: "r2",
    name: "Burger Craft & Shakes",
    cuisine: "Burgers, Fast Food, Beverages",
    rating: 4.4,
    ratingCount: "5K+",
    deliveryTime: 20,
    costForTwo: 350,
    veg: false,
    featured: false,
    discount: "₹120 OFF above ₹349",
    lat: 19.0760,
    lng: 72.8777,
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80",
    menu: [
      {
        id: "m201",
        name: "The Signature Smokehouse Burger",
        price: 249,
        description: "Succulent flame-grilled tender chicken patty, loaded with smoked cheddar, crispy onion rings, and our secret BBQ glaze on a toasted brioche bun.",
        rating: 4.6,
        ratingCount: 880,
        category: "Bestsellers",
        isVeg: false,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m202",
        name: "Ultimate Double Cheese Crunch Burger",
        price: 199,
        description: "Crispy double-layered veg potato-corn patty with melting cheese slice, jalapeños, leaf lettuce, and premium spicy mayo.",
        rating: 4.5,
        ratingCount: 1200,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m203",
        name: "Peri-Peri Crispy Chicken Wings",
        price: 180,
        description: "6 pieces of juicy fried chicken wings tossed in our fiery house peri-peri seasoning. Served with garlic dip.",
        rating: 4.3,
        ratingCount: 540,
        category: "Sides",
        isVeg: false,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m204",
        name: "Cheesy Loaded Waffle Fries",
        price: 150,
        description: "Criss-cut waffle fries layered with rich liquid cheddar cheese sauce, sour cream, and fresh chopped spring onions.",
        rating: 4.4,
        ratingCount: 690,
        category: "Sides",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m205",
        name: "Dark Chocolate Brownie Fudge Shake",
        price: 160,
        description: "Rich, creamy vanilla ice cream blended with home-baked dark chocolate fudge brownie, topped with whipped cream and chocolate fudge drizzle.",
        rating: 4.8,
        ratingCount: 1400,
        category: "Beverages",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&auto=format&fit=crop&q=80"
      }
    ]
  },
  {
    id: "r3",
    name: "La Piazza Italian Pizzeria",
    cuisine: "Pizzas, Pasta, Italian",
    rating: 4.5,
    ratingCount: "8K+",
    deliveryTime: 32,
    costForTwo: 550,
    veg: false,
    featured: true,
    discount: "20% OFF | Use FEAST20",
    lat: 28.6139,
    lng: 77.2090,
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&auto=format&fit=crop&q=80",
    menu: [
      {
        id: "m301",
        name: "Gourmet Margherita Pizza",
        price: 299,
        description: "San Marzano tomato sauce, fresh buffalo mozzarella, hand-torn sweet basil, and a drizzle of organic extra virgin olive oil on hand-stretched sourdough crust.",
        rating: 4.7,
        ratingCount: 1530,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m302",
        name: "Fiery Pepperoni Feast Pizza",
        price: 399,
        description: "Spicy double pork pepperoni, loaded mozzarella cheese, chili flakes, and jalapeños over an herb-infused marinara sauce base.",
        rating: 4.8,
        ratingCount: 950,
        category: "Bestsellers",
        isVeg: false,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m303",
        name: "Creamy Alfredo Penne (Veg)",
        price: 260,
        description: "Penne pasta cooked in rich white cheese sauce with fresh button mushrooms, sweet corn, broccoli, and freshly grated parmesan. Served with 2 garlic bread sticks.",
        rating: 4.4,
        ratingCount: 710,
        category: "Pasta",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m304",
        name: "Spicy Arrabbiata Pasta (Chicken)",
        price: 290,
        description: "Fiery tomato-chili sauce tossed with penne, roasted chicken breast pieces, olives, bell peppers, and fresh herbs.",
        rating: 4.3,
        ratingCount: 420,
        category: "Pasta",
        isVeg: false,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m305",
        name: "Signature Tiramisu",
        price: 180,
        description: "Classic Italian coffee-flavored dessert. Layers of ladyfingers dipped in coffee espresso, whipped mascarpone cheese, cocoa powder.",
        rating: 4.9,
        ratingCount: 880,
        category: "Desserts",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400&auto=format&fit=crop&q=80"
      }
    ]
  },
  {
    id: "r4",
    name: "Pure Dakshin South Feast",
    cuisine: "South Indian, Healthy Food",
    rating: 4.7,
    ratingCount: "12K+",
    deliveryTime: 18,
    costForTwo: 250,
    veg: true,
    featured: false,
    discount: "30% OFF up to ₹75",
    lat: 13.0827,
    lng: 80.2707,
    image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&auto=format&fit=crop&q=80",
    menu: [
      {
        id: "m401",
        name: "Ghee Podi Masala Dosa",
        price: 130,
        description: "Crispy and thin rice-lentil crepe smeared with a generous coating of home-made gun powder (podi) and dynamic pure desi cow ghee, filled with spiced potato masala.",
        rating: 4.8,
        ratingCount: 3120,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m402",
        name: "Butter Idli Sambar (2 Pcs)",
        price: 80,
        description: "Super soft, fluffy steamed rice cakes smeared with fresh table butter, served with sizzling piping-hot sambar and coconut-tomato chutneys.",
        rating: 4.6,
        ratingCount: 4500,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m403",
        name: "Medur Vada (2 Pcs)",
        price: 90,
        description: "Golden-brown, extra-crispy fried savory lentil doughnuts mixed with chopped ginger, black peppercorns, and fresh curry leaves.",
        rating: 4.5,
        ratingCount: 1890,
        category: "Breakfast Specials",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m404",
        name: "Filter Coffee (Madras Style)",
        price: 60,
        description: "Traditional South Indian frothy hot coffee brewed with pure chicory blend and thick boiled milk, poured in standard brass tumbler.",
        rating: 4.9,
        ratingCount: 2200,
        category: "Beverages",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop&q=80"
      }
    ]
  },
  {
    id: "r5",
    name: "The Green Bowl Co.",
    cuisine: "Healthy Food, Salads, Juices",
    rating: 4.5,
    ratingCount: "3K+",
    deliveryTime: 22,
    costForTwo: 400,
    veg: true,
    featured: false,
    discount: "10% OFF | HEALTHY",
    lat: 12.9716,
    lng: 77.5946,
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&auto=format&fit=crop&q=80",
    menu: [
      {
        id: "m501",
        name: "Avocado Quinoa Power Bowl",
        price: 280,
        description: "Organic fluffy quinoa, fresh sliced Hass avocado, cherry tomatoes, cucumbers, roasted chickpeas, feta cheese crumbs, baby spinach, with zesty lemon-herb vinaigrette.",
        rating: 4.6,
        ratingCount: 420,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m502",
        name: "Grilled Paneer & Roasted Sweet Potato Salad",
        price: 240,
        description: "Cottage cheese grilled lightly, combined with honey-glazed sweet potato cubes, bell peppers, toasted pumpkin seeds, and clean balsamic honey dressing.",
        rating: 4.4,
        ratingCount: 380,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m503",
        name: "Cold-Pressed ABC Immunity Juice",
        price: 140,
        description: "100% natural, raw cold-pressed juice made with crisp Apple, Beetroot, Carrot, ginger, and lemon. No added sugar or water.",
        rating: 4.8,
        ratingCount: 650,
        category: "Juices & Shakes",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m504",
        name: "Green Booster Spinach Smoothie",
        price: 150,
        description: "High-protein blend of baby spinach, sweet banana, chia seeds, oat milk, almond butter, and honey.",
        rating: 4.3,
        ratingCount: 190,
        category: "Juices & Shakes",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=400&auto=format&fit=crop&q=80"
      }
    ]
  },
  {
    id: "r6",
    name: "The Sugar Palace",
    cuisine: "Desserts, Ice Cream, Bakery",
    rating: 4.8,
    ratingCount: "6K+",
    deliveryTime: 25,
    costForTwo: 300,
    veg: true,
    featured: true,
    discount: "WELCOME50 | Flat 50%",
    lat: 18.5204,
    lng: 73.8567,
    image: "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&auto=format&fit=crop&q=80",
    menu: [
      {
        id: "m601",
        name: "Hot Chocolate Fudge Sundae",
        price: 180,
        description: "Two huge scoops of pure vanilla bean gelato, layered with home-made thick warm hot chocolate fudge, roasted cashew nuts, and a sweet cherry.",
        rating: 4.9,
        ratingCount: 1940,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m602",
        name: "Red Velvet Cream Cheese Jar",
        price: 160,
        description: "Moist red velvet sponge layers stacked carefully with silky-smooth premium vanilla cream cheese frosting in a reusable glass mason jar.",
        rating: 4.7,
        ratingCount: 880,
        category: "Bestsellers",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1587314168485-3236d6710814?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m603",
        name: "Death By Chocolate Cake Slice",
        price: 150,
        description: "Multiple decadent layers of chocolate sponge, loaded chocolate ganache, chocolate chips, and topped with shaved Swiss dark chocolate.",
        rating: 4.8,
        ratingCount: 1520,
        category: "Cakes & Pastries",
        isVeg: true,
        isBestseller: true,
        image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&auto=format&fit=crop&q=80"
      },
      {
        id: "m604",
        name: "Warm Choco Chip Cookie (Pack of 2)",
        price: 90,
        description: "Freshly baked double chocolate cookies with melted Callebaut dark chocolate chunks inside. Crispy on edges, chewy in middle.",
        rating: 4.5,
        ratingCount: 620,
        category: "Cakes & Pastries",
        isVeg: true,
        isBestseller: false,
        image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=400&auto=format&fit=crop&q=80"
      }
    ]
  }
];

export const PROMO_CODES = {
  "WELCOME50": {
    discountType: "percentage",
    value: 50,
    maxDiscount: 100,
    minOrder: 150,
    description: "50% OFF up to ₹100 on your first feast!"
  },
  "FEAST20": {
    discountType: "percentage",
    value: 20,
    maxDiscount: 200,
    minOrder: 300,
    description: "20% OFF up to ₹200 on orders above ₹300."
  },
  "HEALTHY": {
    discountType: "flat",
    value: 50,
    minOrder: 250,
    description: "Flat ₹50 OFF on ordering clean and healthy choices."
  }
};
