// Premium Food Ordering SPA Engine
import { RESTAURANTS, PROMO_CODES } from './data.js';

// ================= API CONFIG & GLOBAL STATE =================
const API_URL = 'http://localhost:3001/api';

const state = {
  restaurants: [...RESTAURANTS],
  cart: [], // Array of { item: Object, qty: Number, restaurantId: String }
  currentRestaurant: null,
  currentUser: null,
  orders: [], // Complete list of processed orders
  activeOrder: null, // Order currently being tracked
  activePage: 'home',
  theme: 'dark',
  appliedCoupon: null,
  selectedAddressId: 'a1',
  selectedPaymentMethod: 'card',
  trackingTimer: null,
  restaurantToManagerMap: {},
  activeCity: null,
  groupOrderMode: false,
  groupMembers: [],
  currentTurnIndex: 0,
  turnTimerSeconds: 50,
  turnTimerInterval: null
};

// ================= CONSTANTS & MOCK DEFAULTS =================
const DEFAULT_USER = {
  name: "Aathavan",
  email: "aathavan@gmail.com",
  addresses: [
    { id: "a1", tag: "Home", text: "Penthouse B, Skyline Apartments, MG Road", landmark: "Opp. Metro Station" },
    { id: "a2", tag: "Office", text: "8th Floor, Tech Hub Towers, Whitefield", landmark: "Beside Cafe Day" }
  ],
  orders: []
};

const CUISINES = [
  { name: "All Foods", icon: "fa-plate-wheat" },
  { name: "Biryani", icon: "fa-bowl-rice" },
  { name: "Burgers", icon: "fa-burger" },
  { name: "Pizzas", icon: "fa-pizza-slice" },
  { name: "South Indian", icon: "fa-stroopwafel" },
  { name: "Healthy", icon: "fa-leaf" },
  { name: "Desserts", icon: "fa-ice-cream" }
];

// ================= CORE ROUTER & LIFE CYCLE INITIALIZATION =================
// ================= CORE ROUTER & LIFE CYCLE INITIALIZATION =================
document.addEventListener('DOMContentLoaded', async () => {
  initUserSession();
  initTheme();
  initRouter();
  initSearch();
  initCartListeners();
  initCheckoutListeners();
  initAdminListeners();
  initAuthListeners();
  
  // Render Home screen components
  renderCuisineChips();
  await loadDynamicRestaurantsAndMenus();
  initMapModal();
  initGroupOrderListeners();
});

// Load / Set User State from LocalStorage
function initUserSession() {
  const savedUser = localStorage.parseData('bd_user');
  const savedOrders = localStorage.parseData('bd_orders');
  
  if (savedUser) {
    state.currentUser = savedUser;
    if (state.currentUser.role === 'staff') {
      loadPersonalSalaryRecords();
    }
  } else {
    state.currentUser = { ...DEFAULT_USER };
    localStorage.saveData('bd_user', state.currentUser);
  }
  
  if (savedOrders) {
    state.orders = savedOrders;
  } else {
    state.orders = [];
    localStorage.saveData('bd_orders', state.orders);
  }

  state.restaurants = [...RESTAURANTS];
  
  updateUserNavbarUI();
}

async function loadDynamicRestaurantsAndMenus() {
  try {
    const [usersRes, foodRes] = await Promise.all([
      fetch(`${API_URL}/users`),
      fetch(`${API_URL}/food`)
    ]);
    
    if (!usersRes.ok || !foodRes.ok) throw new Error("Failed to fetch backend data");
    
    const users = await usersRes.json();
    const foodItems = await foodRes.json();
    
    const managerIdToRestaurantId = {};
    state.restaurantToManagerMap = {};
    
    users.forEach(u => {
      if (u.role === 'hotel_manager' && u.username.startsWith('manager_')) {
        const restId = u.username.replace('manager_', '');
        managerIdToRestaurantId[u.id] = restId;
        state.restaurantToManagerMap[restId] = u.id;
      }
    });
    
    // Reset menus on all restaurants in state
    state.restaurants.forEach(r => {
      r.menu = [];
    });
    
    foodItems.forEach(item => {
      const restId = managerIdToRestaurantId[item.hotel_id];
      if (restId) {
        const matchedRes = state.restaurants.find(r => r.id === restId);
        if (matchedRes) {
          matchedRes.menu.push({
            id: String(item.id),
            name: item.name,
            price: item.price,
            originalPrice: item.original_price,
            image: item.image_url || (item.is_veg ? "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80" : "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&auto=format&fit=crop&q=80"),
            description: item.description,
            category: item.category,
            isVeg: item.is_veg === 1,
            isBestseller: item.is_bestseller === 1,
            rating: 4.5,
            ratingCount: 15
          });
        }
      }
    });
    
    renderRestaurants();
    renderTrendingDishes();
    populateAdminRestaurantSelect();
  } catch (err) {
    console.error("Error loading dynamic menus from backend SQLite database:", err);
  }
}

async function loadPersonalSalaryRecords() {
  if (!state.currentUser || state.currentUser.role !== 'staff') return;
  
  try {
    const response = await fetch(`${API_URL}/salary`);
    if (!response.ok) throw new Error("Failed to fetch salary ledger");
    const salaries = await response.json();
    
    const personalSalaries = salaries.filter(s => s.staff_id === state.currentUser.id);
    
    const tbody = document.getElementById('profile-salary-table-body');
    if (!tbody) return;
    
    if (personalSalaries.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 20px;">No salary payouts recorded.</td>
        </tr>
      `;
      return;
    }
    
    tbody.innerHTML = personalSalaries.map(s => `
      <tr>
        <td><strong style="color: var(--primary);">#TX-${s.id}</strong></td>
        <td>${s.payment_date}</td>
        <td><strong>₹${s.amount.toLocaleString('en-IN')}</strong></td>
      </tr>
    `).join('');
    
  } catch (err) {
    console.error("Error loading personal salaries:", err);
  }
}

// Helper Extensions for LocalStorage
Storage.prototype.saveData = function(key, obj) {
  this.setItem(key, JSON.stringify(obj));
};
Storage.prototype.parseData = function(key) {
  const val = this.getItem(key);
  return val ? JSON.parse(val) : null;
};

// Theme Management
function initTheme() {
  const savedTheme = localStorage.getItem('bd_theme') || 'dark';
  state.theme = savedTheme;
  document.body.setAttribute('data-theme', savedTheme);
  
  const themeBtn = document.getElementById('theme-toggle-btn');
  themeBtn.innerHTML = savedTheme === 'dark' 
    ? '<i class="fa-solid fa-sun"></i>' 
    : '<i class="fa-solid fa-moon"></i>';
    
  themeBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', state.theme);
    localStorage.setItem('bd_theme', state.theme);
    themeBtn.innerHTML = state.theme === 'dark' 
      ? '<i class="fa-solid fa-sun"></i>' 
      : '<i class="fa-solid fa-moon"></i>';
  });
}

// Navbar UI sync
function updateUserNavbarUI() {
  const usernameText = document.getElementById('nav-username-text');
  const initialsBadge = document.getElementById('profile-initials-badge');
  const profileName = document.getElementById('profile-name-text');
  const profileEmail = document.getElementById('profile-email-text');
  const adminBtn = document.getElementById('nav-admin-btn');
  
  if (state.currentUser && state.currentUser.name !== "Guest User") {
    usernameText.innerText = state.currentUser.name;
    
    const initials = state.currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
    if (initialsBadge) initialsBadge.innerText = initials;
    if (profileName) profileName.innerText = state.currentUser.name;
    if (profileEmail) profileEmail.innerText = state.currentUser.email;
    
    if (adminBtn) {
      if (state.currentUser.role === 'admin' || state.currentUser.role === 'hotel_manager') {
        adminBtn.style.display = 'inline-flex';
      } else {
        adminBtn.style.display = 'none';
      }
    }
    
    const profileSalarySec = document.getElementById('profile-salary-section');
    if (profileSalarySec) {
      if (state.currentUser.role === 'staff') {
        profileSalarySec.style.display = 'block';
        loadPersonalSalaryRecords();
      } else {
        profileSalarySec.style.display = 'none';
      }
    }
  } else {
    usernameText.innerText = "Sign In";
    if (initialsBadge) initialsBadge.innerText = "G";
    if (profileName) profileName.innerText = "Guest User";
    if (profileEmail) profileEmail.innerText = "No session active";
    if (adminBtn) adminBtn.style.display = 'none';
    
    const profileSalarySec = document.getElementById('profile-salary-section');
    if (profileSalarySec) profileSalarySec.style.display = 'none';
  }
}

// Dynamic Multi-Page Router Switcher
function navigateTo(pageId) {
  state.activePage = pageId;
  
  // Hide all screens
  document.querySelectorAll('.page-view').forEach(view => {
    view.style.display = 'none';
  });
  
  // Show target screen
  const targetView = document.getElementById(`${pageId}-page`);
  if (targetView) {
    targetView.style.display = 'block';
  }
  
  // Sync active state in navbar (Desktop)
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  if (pageId === 'home') document.getElementById('nav-home-btn').classList.add('active');
  if (pageId === 'offers') document.getElementById('nav-offers-btn').classList.add('active');
  if (pageId === 'profile') document.getElementById('nav-profile-btn').classList.add('active');
  if (pageId === 'admin') document.getElementById('nav-admin-btn').classList.add('active');

  // Sync active state in navbar (Mobile Bottom Nav)
  document.querySelectorAll('.mobile-bottom-nav-item').forEach(item => {
    item.classList.remove('active');
  });

  if (pageId === 'home') {
    const mobileHome = document.getElementById('mobile-nav-home-btn');
    if (mobileHome) mobileHome.classList.add('active');
  }
  if (pageId === 'offers') {
    const mobileOffers = document.getElementById('mobile-nav-offers-btn');
    if (mobileOffers) mobileOffers.classList.add('active');
  }
  if (pageId === 'profile') {
    const mobileProfile = document.getElementById('mobile-nav-profile-btn');
    if (mobileProfile) mobileProfile.classList.add('active');
  }
  if (pageId === 'admin') {
    const mobileAdmin = document.getElementById('mobile-nav-admin-btn');
    if (mobileAdmin) mobileAdmin.classList.add('active');
  }

  // Close tablet navigation drawer if open
  const mobileDrawer = document.getElementById('nav-menu-drawer');
  if (mobileDrawer) {
    mobileDrawer.classList.remove('open');
  }
  
  // Special page loaders
  if (pageId === 'checkout') renderCheckoutPage();
  if (pageId === 'profile') renderProfilePage();
  if (pageId === 'admin') renderAdminPage();
  if (pageId === 'tracking' && state.activeOrder) renderTrackingPage();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function initRouter() {
  document.getElementById('nav-logo-btn').addEventListener('click', () => {
    state.activeCity = null;
    const locText = document.getElementById('current-location-text');
    if (locText) {
      locText.innerText = "Select Delivery Location...";
    }
    renderRestaurants();
    navigateTo('home');
  });
  document.getElementById('nav-home-btn').addEventListener('click', () => {
    state.activeCity = null;
    const locText = document.getElementById('current-location-text');
    if (locText) {
      locText.innerText = "Select Delivery Location...";
    }
    renderRestaurants();
    navigateTo('home');
  });
  document.getElementById('nav-offers-btn').addEventListener('click', () => {
    navigateTo('home');
    document.getElementById('restaurants-section-title').innerText = "Special Offers For You";
    // Filter to featured
    renderRestaurants({ featured: true });
    window.scrollTo({
      top: document.getElementById('restaurants-section-title').offsetTop - 100,
      behavior: 'smooth'
    });
  });
  
  document.getElementById('nav-profile-btn').addEventListener('click', () => {
    if (state.currentUser.name === "Guest User") {
      openAuthModal();
    } else {
      navigateTo('profile');
    }
  });
  
  document.getElementById('nav-admin-btn').addEventListener('click', () => navigateTo('admin'));
  document.getElementById('back-to-home-btn').addEventListener('click', () => navigateTo('home'));

  // Wire delivery location button to open Map Modal
  const locationBtn = document.getElementById('nav-location-btn');
  if (locationBtn) {
    locationBtn.addEventListener('click', openMapModal);
  }

  // Tablet menu drawer toggles
  const mobileToggle = document.getElementById('mobile-menu-toggle-btn');
  const closeMobileNav = document.getElementById('close-mobile-nav-btn');
  const drawer = document.getElementById('nav-menu-drawer');

  if (mobileToggle && drawer) {
    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      drawer.classList.add('open');
    });
  }

  if (closeMobileNav && drawer) {
    closeMobileNav.addEventListener('click', (e) => {
      e.stopPropagation();
      drawer.classList.remove('open');
    });
  }

  // Prevent drawer close when clicking inside drawer menu
  if (drawer) {
    drawer.addEventListener('click', (e) => e.stopPropagation());
  }

  // Mobile Bottom Navigation Bar Actions
  document.querySelectorAll('.mobile-bottom-nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const target = item.getAttribute('data-target');
      if (target === 'home') {
        navigateTo('home');
      } else if (target === 'offers') {
        navigateTo('home');
        const sectionTitle = document.getElementById('restaurants-section-title');
        if (sectionTitle) {
          sectionTitle.innerText = "Special Offers For You";
        }
        renderRestaurants({ featured: true });
        window.scrollTo({
          top: (sectionTitle ? sectionTitle.offsetTop : 300) - 100,
          behavior: 'smooth'
        });
      } else if (target === 'cart') {
        const cartDrawer = document.getElementById('cart-drawer-element');
        const backdrop = document.getElementById('modal-backdrop-element');
        if (cartDrawer && backdrop) {
          cartDrawer.classList.add('open');
          backdrop.classList.add('active');
        }
      } else if (target === 'profile') {
        if (state.currentUser.name === "Guest User") {
          openAuthModal();
        } else {
          navigateTo('profile');
        }
      } else if (target === 'admin') {
        navigateTo('admin');
      }
    });
  });
}

// ================= CORE HOME PAGE / DISCOVERY ENGINE =================

// Render Cuisines Chips row
function renderCuisineChips() {
  const container = document.getElementById('cuisines-chips-list');
  container.innerHTML = CUISINES.map((c, index) => `
    <div class="category-card ${index === 0 ? 'active' : ''}" data-cuisine="${c.name}">
      <div class="category-icon">
        <i class="fa-solid ${c.icon}"></i>
      </div>
      <span>${c.name}</span>
    </div>
  `).join('');

  // Add click listeners to chips
  container.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', () => {
      container.querySelectorAll('.category-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      
      const cuisine = card.getAttribute('data-cuisine');
      if (cuisine === "All Foods") {
        renderRestaurants();
      } else {
        renderRestaurants({ cuisine: cuisine });
      }
    });
  });
}

// Render dynamic Restaurant Cards
export function renderRestaurants(customFilter = {}) {
  const container = document.getElementById('restaurants-grid-container');
  let list = [...state.restaurants];

  // Apply active city filter from map location picker
  if (state.activeCity) {
    list = list.filter(r => r.city && r.city.toLowerCase() === state.activeCity.toLowerCase());
  }

  // Apply search filtering
  const searchVal = document.getElementById('nav-search-input').value.toLowerCase().trim();
  if (searchVal) {
    list = list.filter(r => 
      r.name.toLowerCase().includes(searchVal) || 
      r.cuisine.toLowerCase().includes(searchVal) ||
      r.menu.some(m => m.name.toLowerCase().includes(searchVal))
    );
  }

  // Apply chip cuisine filter
  if (customFilter.cuisine) {
    list = list.filter(r => r.cuisine.toLowerCase().includes(customFilter.cuisine.toLowerCase()));
  }

  // Apply special offers filter
  if (customFilter.featured) {
    list = list.filter(r => r.featured === true);
  }

  // Active toolbar filters
  const activeBtn = document.querySelector('.filter-btn.active');
  const filterType = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
  if (filterType === 'rating') {
    list = list.filter(r => r.rating >= 4.5);
  } else if (filterType === 'speed') {
    list = list.filter(r => r.deliveryTime <= 25);
  }

  // Apply Veg Only toggle filter
  const vegOnly = document.getElementById('veg-toggle-checkbox').checked;
  if (vegOnly) {
    list = list.filter(r => r.veg === true);
  }

  // Sort logic
  const sortBy = document.getElementById('sort-select-box').value;
  if (sortBy === 'time') {
    list.sort((a, b) => a.deliveryTime - b.deliveryTime);
  } else if (sortBy === 'cost-asc') {
    list.sort((a, b) => a.costForTwo - b.costForTwo);
  } else if (sortBy === 'cost-desc') {
    list.sort((a, b) => b.costForTwo - a.costForTwo);
  }

  if (list.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 48px 0;">
        <i class="fa-solid fa-face-sad-tear" style="font-size: 56px; opacity: 0.3; margin-bottom: 16px;"></i>
        <h3>No Match Food Partners Found</h3>
        <p style="margin-top: 8px;">Try modifying your search or adjust the filtering dials.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(r => `
    <div class="restaurant-card" data-id="${r.id}">
      <div class="restaurant-image-container">
        ${r.featured ? '<div class="featured-tag">Promoted</div>' : ''}
        <img src="${r.image}" alt="${r.name}">
        <div class="discount-overlay">
          <i class="fa-solid fa-tags"></i> ${r.discount}
        </div>
      </div>
      
      <div class="restaurant-details">
        <div class="restaurant-title">
          <h3>${r.name}</h3>
          <div class="rating-badge ${r.rating >= 4.6 ? 'rating-high' : 'rating-avg'}">
            <i class="fa-solid fa-star"></i> ${r.rating}
          </div>
        </div>
        
        <div class="cuisine-list">${r.cuisine}</div>
        
        <div class="meta-row">
          <div class="meta-item">
            <i class="fa-solid fa-clock-rotate-left"></i> ${r.deliveryTime} Mins
          </div>
          <div class="meta-item">
            <i class="fa-solid fa-circle-dot" style="color: ${r.veg ? 'var(--secondary)' : 'var(--accent-red)'}"></i> 
            ${r.veg ? 'Pure Veg' : 'Veg & Non-Veg'}
          </div>
          <div class="meta-item">
            <span>₹${r.costForTwo} For Two</span>
          </div>
        </div>
      </div>
    </div>
  `).join('');

  // Add click listeners
  container.querySelectorAll('.restaurant-card').forEach(card => {
    card.addEventListener('click', () => {
      const resId = card.getAttribute('data-id');
      openRestaurantDetail(resId);
    });
  });
}



// Paint dynamic individual dishes directly on the Home Screen
export function renderTrendingDishes() {
  const container = document.getElementById('trending-dishes-container');
  if (!container) return;

  // Collect all menu items across all active restaurants
  let dishes = [];
  state.restaurants.forEach(r => {
    r.menu.forEach(item => {
      dishes.push({
        ...item,
        restaurantId: r.id,
        restaurantName: r.name
      });
    });
  });

  // Sort to prioritize newly added partner dishes (dynamic IDs prefixed with m followed by timestamp)
  dishes.sort((a, b) => {
    const aIsNew = a.id.startsWith('m1') && a.id.length > 5;
    const bIsNew = b.id.startsWith('m1') && b.id.length > 5;
    if (aIsNew && !bIsNew) return -1;
    if (!aIsNew && bIsNew) return 1;
    // Fallback to highest rated bestseller items
    return b.rating - a.rating;
  });

  // Take top 8 gourmet dishes
  const trending = dishes.slice(0, 8);

  container.innerHTML = trending.map(item => {
    const isVeg = item.isVeg;
    const billedPrice = item.price;
    const originalPrice = item.originalPrice || Math.round(billedPrice * 1.25);
    
    return `
      <div class="dish-trend-card" id="dish-card-${item.id}">
        <div class="dish-trend-img-wrapper">
          <img src="${item.image}" alt="${item.name}" loading="lazy">
          <span class="dish-trend-badge-${isVeg ? 'veg' : 'nonveg'}">
            <i class="fa-solid fa-leaf"></i> ${isVeg ? 'Veg' : 'Non-Veg'}
          </span>
          ${item.isBestseller ? '<span class="dish-trend-badge-bestseller">Bestseller</span>' : ''}
          <div class="dish-trend-owner">by ${item.restaurantName}</div>
        </div>
        <div class="dish-trend-info">
          <h3 class="dish-trend-name">${item.name}</h3>
          <p class="dish-trend-desc">${item.description}</p>
          <div class="dish-trend-footer">
            <div class="dish-trend-price-group">
              <span class="dish-trend-price-original">₹${originalPrice}</span>
              <span class="dish-trend-price-deal">₹${billedPrice}</span>
            </div>
            <button class="dish-trend-add-btn" data-id="${item.id}" data-res-id="${item.restaurantId}">
              <i class="fa-solid fa-plus"></i> Add
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Attach dynamic item click callbacks to addToCart
  container.querySelectorAll('.dish-trend-add-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dishId = btn.getAttribute('data-id');
      const resId = btn.getAttribute('data-res-id');
      const matchedRestaurant = state.restaurants.find(r => r.id === resId);
      if (!matchedRestaurant) return;
      const matchedDish = matchedRestaurant.menu.find(d => d.id === dishId);
      if (!matchedDish) return;
      
      addToCart(matchedDish, matchedRestaurant);
    });
  });
}

// Init Toolbar filters listeners
function initSearch() {
  document.getElementById('nav-search-input').addEventListener('input', () => {
    navigateTo('home');
    renderRestaurants();
  });

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderRestaurants();
    });
  });

  document.getElementById('veg-toggle-checkbox').addEventListener('change', () => {
    renderRestaurants();
  });

  document.getElementById('sort-select-box').addEventListener('change', () => {
    renderRestaurants();
  });
}

// ================= PAGE 2: RESTAURANT MENU DETAIL VIEW =================

function openRestaurantDetail(resId) {
  const res = state.restaurants.find(r => r.id === resId);
  if (!res) return;
  
  state.currentRestaurant = res;
  
  // Populate Detail Header
  document.getElementById('res-detail-img').src = res.image;
  document.getElementById('res-detail-name').innerText = res.name;
  document.getElementById('res-detail-cuisines').innerText = res.cuisine;
  document.getElementById('res-detail-rating').innerText = res.rating;
  document.getElementById('res-detail-rating-count').innerText = `${res.ratingCount} Reviews`;
  document.getElementById('res-detail-time').innerText = `${res.deliveryTime} Mins`;
  document.getElementById('res-detail-cost').innerText = res.costForTwo;

  // Extract unique category groupings
  const categories = [...new Set(res.menu.map(item => item.category))];
  
  // Render Sidebar
  const sidebar = document.getElementById('menu-category-sidebar');
  sidebar.innerHTML = categories.map((cat, idx) => `
    <li class="menu-category-item ${idx === 0 ? 'active' : ''}" data-cat="${cat}">
      ${cat}
    </li>
  `).join('');

  // Render Dishes
  renderMenuItems(res.menu, categories);
  navigateTo('restaurant');

  // Sidebar dynamic anchors
  sidebar.querySelectorAll('.menu-category-item').forEach(item => {
    item.addEventListener('click', () => {
      sidebar.querySelectorAll('.menu-category-item').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      
      const catName = item.getAttribute('data-cat');
      const element = document.getElementById(`menu-sec-${catName.replace(/\s+/g, '-')}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// Paint individual category panels inside menu
function renderMenuItems(menuItems, categories) {
  const container = document.getElementById('menu-sections-wrapper');
  container.innerHTML = categories.map(cat => {
    const dishes = menuItems.filter(d => d.category === cat);
    return `
      <section class="menu-section" id="menu-sec-${cat.replace(/\s+/g, '-')}">
        <h3 class="menu-section-title">
          <span>${cat}</span>
          <span class="menu-section-count">(${dishes.length} Items)</span>
        </h3>
        <div class="menu-items-list">
          ${dishes.map(d => {
            const cartItem = state.cart.find(c => c.item.id === d.id);
            const qty = cartItem ? cartItem.qty : 0;
            return `
              <div class="menu-item-card" data-dish-id="${d.id}">
                <div class="menu-item-info">
                  <div class="veg-tag-container">
                    <span class="${d.isVeg ? 'veg-icon' : 'non-veg-icon'}"></span>
                    ${d.isBestseller ? '<span class="bestseller-tag"><i class="fa-solid fa-fire"></i> Bestseller</span>' : ''}
                  </div>
                  <h4 class="menu-item-name">${d.name}</h4>
                  <div class="menu-item-price">₹${d.price}</div>
                  <p class="menu-item-desc">${d.description}</p>
                </div>
                
                <div class="menu-item-media">
                  <img src="${d.image}" alt="${d.name}">
                  <div class="add-item-action-wrapper" data-dish-id="${d.id}">
                    ${qty > 0 ? `
                      <div class="quantity-controller">
                        <button class="qty-btn dec-qty">-</button>
                        <span class="qty-val">${qty}</span>
                        <button class="qty-btn inc-qty">+</button>
                      </div>
                    ` : `
                      <button class="add-item-btn">Add</button>
                    `}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }).join('');

  // Attach button triggers inside cards
  container.querySelectorAll('.add-item-action-wrapper').forEach(wrapper => {
    const dishId = wrapper.getAttribute('data-dish-id');
    const dish = state.currentRestaurant.menu.find(d => d.id === dishId);
    
    wrapper.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = e.target;
      
      if (target.classList.contains('add-item-btn')) {
        addToCart(dish);
      } else if (target.classList.contains('inc-qty')) {
        updateCartQty(dishId, 1);
      } else if (target.classList.contains('dec-qty')) {
        updateCartQty(dishId, -1);
      }
    });
  });
}

// ================= SHOPPING CART OPERATION MODULERS =================

function openAssignModal(dish, activeRes) {
  const backdrop = document.getElementById('assign-modal-backdrop');
  const card = document.getElementById('assign-modal-card');
  const list = document.getElementById('assign-members-buttons-list');
  const title = document.getElementById('assign-modal-dish-name');

  if (!backdrop || !card || !list || !title) return;

  title.innerText = `Assign ${dish.name}`;
  
  // Render buttons
  list.innerHTML = `
    <button class="form-submit-btn assign-member-select-btn" data-member="Shared" style="background:var(--secondary); font-weight:700;">
      Split Evenly (Shared)
    </button>
    ${state.groupMembers.map(m => `
      <button class="form-submit-btn assign-member-select-btn" data-member="${m}" style="background:var(--primary); font-weight:700;">
        For ${m}
      </button>
    `).join('')}
  `;

  // Attach click listeners to buttons
  list.querySelectorAll('.assign-member-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const member = btn.getAttribute('data-member');
      backdrop.classList.remove('active');
      card.classList.remove('active');
      addToCart(dish, activeRes, member);
    });
  });

  // Open modal
  backdrop.classList.add('active');
  card.classList.add('active');
}

function addToCart(dish, targetRestaurant = null, assignedMember = null) {
  const activeRes = targetRestaurant || state.currentRestaurant;
  if (!activeRes) return;

  // Enforce single restaurant checkout policy
  if (state.cart.length > 0 && state.cart[0].restaurantId !== activeRes.id) {
    const prevRes = state.restaurants.find(r => r.id === state.cart[0].restaurantId);
    const confirmClear = confirm(`Your cart has items from '${prevRes.name}'. Clearing cart to add dishes from '${activeRes.name}'?`);
    
    if (confirmClear) {
      state.cart = [];
      state.appliedCoupon = null;
    } else {
      return;
    }
  }

  // Set the current restaurant context
  state.currentRestaurant = activeRes;

  const selectedMember = assignedMember || (state.groupOrderMode ? state.groupMembers[state.currentTurnIndex] : null);

  const existingItemIdx = state.cart.findIndex(c => c.item.id === dish.id && c.member === selectedMember);
  if (existingItemIdx !== -1) {
    state.cart[existingItemIdx].qty += 1;
  } else {
    state.cart.push({
      item: dish,
      qty: 1,
      restaurantId: activeRes.id,
      member: selectedMember
    });
  }

  syncCartUI();

  // Show visual drawer confirmation
  const cartDrawer = document.getElementById('cart-drawer-element');
  const backdrop = document.getElementById('modal-backdrop-element');
  if (cartDrawer && backdrop) {
    cartDrawer.classList.add('open');
    backdrop.classList.add('active');
  }
}

function updateCartQty(dishId, delta, member = null) {
  const itemIdx = state.cart.findIndex(c => c.item.id === dishId && c.member === member);
  if (itemIdx === -1) return;

  state.cart[itemIdx].qty += delta;

  if (state.cart[itemIdx].qty <= 0) {
    state.cart.splice(itemIdx, 1);
  }

  // Clear coupon if cart drops below code's min order requirement
  if (state.appliedCoupon) {
    const subtotal = calculateSubtotal();
    const couponObj = PROMO_CODES[state.appliedCoupon];
    if (subtotal < couponObj.minOrder) {
      state.appliedCoupon = null;
      alert(`Promo code cleared. Cart value fell below ₹${couponObj.minOrder}`);
    }
  }

  syncCartUI();
}

// Synchronize all Cart related layouts (Badges, Drawer lists, Menu button labels)
function syncCartUI() {
  // Update Badges count (Desktop & Mobile Bottom)
  const totalCount = state.cart.reduce((sum, c) => sum + c.qty, 0);
  document.getElementById('cart-badge-count').innerText = totalCount;

  const mobileBadge = document.getElementById('mobile-cart-badge-count');
  if (mobileBadge) {
    mobileBadge.innerText = totalCount;
  }

  // Re-render items inside Detail Menu page if we are currently looking at a restaurant detail page
  if (state.activePage === 'restaurant' && state.currentRestaurant) {
    const categories = [...new Set(state.currentRestaurant.menu.map(item => item.category))];
    renderMenuItems(state.currentRestaurant.menu, categories);
  }

  renderCartDrawer();
}

// Inside Cart Drawer rendering
function renderCartDrawer() {
  const emptyView = document.getElementById('cart-empty-state-view');
  const activeView = document.getElementById('cart-active-state-view');
  const footerActions = document.getElementById('cart-drawer-footer-actions');
  const itemsContainer = document.getElementById('cart-items-container');

  if (state.cart.length === 0) {
    emptyView.style.display = 'flex';
    activeView.style.display = 'none';
    footerActions.style.display = 'none';
    return;
  }

  emptyView.style.display = 'none';
  activeView.style.display = 'block';
  footerActions.style.display = 'block';

  // Render items list inside drawer with member assignment badges
  itemsContainer.innerHTML = state.cart.map(c => `
    <div class="cart-drawer-item" style="flex-direction: column; align-items: stretch; gap: 8px;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div class="cart-item-name-desc">
          <div class="cart-item-name">${c.item.name}</div>
          <div class="cart-item-price-calc">₹${c.item.price} × ${c.qty}</div>
        </div>
        
        <div class="cart-item-controls">
          <div class="cart-item-controller">
            <button class="cart-item-qty-btn dec-drawer-qty" data-id="${c.item.id}" data-member="${c.member || ''}">-</button>
            <span class="cart-item-qty">${c.qty}</span>
            <button class="cart-item-qty-btn inc-drawer-qty" data-id="${c.item.id}" data-member="${c.member || ''}">+</button>
          </div>
          <div class="cart-item-total-price">₹${c.item.price * c.qty}</div>
        </div>
      </div>
      
      ${state.groupOrderMode ? `
        <div style="display: flex; align-items: center; gap: 6px; font-size: 11px; background: rgba(255, 94, 58, 0.08); padding: 4px 8px; border-radius: 4px; border: 1px dashed rgba(255, 94, 58, 0.2);">
          <i class="fa-solid fa-circle-user" style="color: var(--primary);"></i>
          <span style="color: var(--text-sub);">Assigned to:</span>
          <select class="cart-item-member-assign" data-id="${c.item.id}" data-member="${c.member || ''}" style="background: none; border: none; color: var(--primary); font-weight: 700; cursor: pointer; outline: none; padding: 0;">
            <option value="Shared" ${c.member === 'Shared' ? 'selected' : ''}>Shared (Split Evenly)</option>
            ${state.groupMembers.map(m => `<option value="${m}" ${c.member === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>
      ` : ''}
    </div>
  `).join('');

  // Drawer qty listeners
  itemsContainer.querySelectorAll('.cart-item-qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const dishId = btn.getAttribute('data-id');
      const member = btn.getAttribute('data-member') || null;
      const isInc = btn.classList.contains('inc-drawer-qty');
      updateCartQty(dishId, isInc ? 1 : -1, member);
    });
  });

  // Drawer member assignment changer listener
  if (state.groupOrderMode) {
    itemsContainer.querySelectorAll('.cart-item-member-assign').forEach(select => {
      select.addEventListener('change', (e) => {
        const dishId = select.getAttribute('data-id');
        const prevMember = select.getAttribute('data-member') || null;
        const newMember = e.target.value;
        
        const itemIdx = state.cart.findIndex(c => c.item.id === dishId && c.member === prevMember);
        if (itemIdx !== -1) {
          state.cart[itemIdx].member = newMember;
          
          // Merge identical items if the new member assignment matches an existing cart line item
          const existingIdx = state.cart.findIndex((c, idx) => idx !== itemIdx && c.item.id === dishId && c.member === newMember);
          if (existingIdx !== -1) {
            state.cart[existingIdx].qty += state.cart[itemIdx].qty;
            state.cart.splice(itemIdx, 1);
          }
          
          syncCartUI();
        }
      });
    });
  }

  // Calculate pricing subtotals and coupons
  const subtotal = calculateSubtotal();
  const delivery = 30; // Flat fee
  const tax = Math.round(subtotal * 0.05); // 5% GST
  let discountVal = 0;
  
  if (state.appliedCoupon) {
    const codeObj = PROMO_CODES[state.appliedCoupon];
    if (codeObj.discountType === 'percentage') {
      discountVal = Math.round((subtotal * codeObj.value) / 100);
      if (codeObj.maxDiscount && discountVal > codeObj.maxDiscount) {
        discountVal = codeObj.maxDiscount;
      }
    } else {
      discountVal = codeObj.value;
    }
  }

  const grandTotal = subtotal + delivery + tax - discountVal;

  // Coupon pill visibility
  const couponPill = document.getElementById('cart-coupon-applied-pill');
  const couponSuccessText = document.getElementById('cart-coupon-success-text');
  const couponInputWrapper = document.querySelector('.coupon-input-wrapper');
  
  if (state.appliedCoupon) {
    couponPill.style.display = 'flex';
    couponSuccessText.innerText = `${state.appliedCoupon} Applied (-₹${discountVal})`;
    couponInputWrapper.style.display = 'none';
  } else {
    couponPill.style.display = 'none';
    couponInputWrapper.style.display = 'flex';
  }

  // Group split calculations
  let groupSplitHTML = '';
  if (state.groupOrderMode && state.groupMembers.length > 0) {
    const memberTotals = {};
    state.groupMembers.forEach(name => {
      memberTotals[name] = 0;
    });
    let sharedTotal = 0;

    state.cart.forEach(c => {
      const cost = c.item.price * c.qty;
      if (c.member && c.member !== 'Shared' && memberTotals[c.member] !== undefined) {
        memberTotals[c.member] += cost;
      } else {
        sharedTotal += cost;
      }
    });

    const totalFeesToSplit = delivery + tax - discountVal + sharedTotal;
    const sharedSplitCost = Math.round(totalFeesToSplit / state.groupMembers.length);

    groupSplitHTML = `
      <div style="margin-top: 15px; padding: 12px; background: rgba(255, 94, 58, 0.05); border: 1px dashed rgba(255, 94, 58, 0.2); border-radius: 8px;">
        <h5 style="margin: 0 0 8px 0; color: var(--primary); font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px;">
          <i class="fa-solid fa-calculator"></i> Group Bill Split Breakdown
        </h5>
        <div style="display: flex; flex-direction: column; gap: 6px;">
    `;

    state.groupMembers.forEach(name => {
      const personalCost = memberTotals[name];
      const finalSplit = personalCost + sharedSplitCost;
      groupSplitHTML += `
        <div style="display: flex; justify-content: space-between; font-size: 12px; border-bottom: 1px dashed rgba(255,255,255,0.05); padding-bottom: 4px;">
          <span style="font-weight: 700; color: var(--text-main);">${name}</span>
          <span style="color: var(--text-sub);">₹${personalCost} items + ₹${sharedSplitCost} split = <strong style="color: var(--secondary);">₹${finalSplit}</strong></span>
        </div>
      `;
    });

    groupSplitHTML += `
        </div>
      </div>
    `;
  }

  // Summary box inside drawer
  document.getElementById('cart-pricing-summary').innerHTML = `
    <div class="summary-row">
      <span>Item Subtotal</span>
      <span>₹${subtotal}</span>
    </div>
    <div class="summary-row">
      <span>Delivery Partner Fee</span>
      <span>₹${delivery}</span>
    </div>
    <div class="summary-row">
      <span>Government GST Taxes (5%)</span>
      <span>₹${tax}</span>
    </div>
    ${state.appliedCoupon ? `
      <div class="summary-row discount">
        <span>Coupon Discount (${state.appliedCoupon})</span>
        <span>-₹${discountVal}</span>
      </div>
    ` : ''}
    <div class="summary-row grand-total" style="border-bottom: 1px solid var(--border); padding-bottom: 12px; margin-bottom: 12px;">
      <span>Grand Total Bill</span>
      <span>₹${grandTotal}</span>
    </div>
    ${groupSplitHTML}
  `;
}

function calculateSubtotal() {
  return state.cart.reduce((sum, c) => sum + (c.item.price * c.qty), 0);
}

// Cart Drawer open/close behaviors
function initCartListeners() {
  const drawer = document.getElementById('cart-drawer-element');
  const backdrop = document.getElementById('modal-backdrop-element');

  document.getElementById('nav-cart-btn').addEventListener('click', () => {
    drawer.classList.add('open');
    backdrop.classList.add('active');
  });

  document.getElementById('close-cart-drawer-btn').addEventListener('click', () => {
    drawer.classList.remove('open');
    backdrop.classList.remove('active');
  });

  backdrop.addEventListener('click', () => {
    drawer.classList.remove('open');
    document.querySelectorAll('.modal-card').forEach(m => m.classList.remove('active'));
    backdrop.classList.remove('active');
  });

  // Proceed to checkout button from drawer
  document.getElementById('cart-drawer-proceed-checkout-btn').addEventListener('click', () => {
    drawer.classList.remove('open');
    backdrop.classList.remove('active');
    
    if (state.currentUser.name === "Guest User") {
      openAuthModal(() => navigateTo('checkout'));
    } else {
      navigateTo('checkout');
    }
  });

  // Apply Coupon
  document.getElementById('cart-coupon-apply-btn').addEventListener('click', () => {
    const inputVal = document.getElementById('cart-coupon-input').value.toUpperCase().trim();
    if (!inputVal) return;

    const couponObj = PROMO_CODES[inputVal];
    if (!couponObj) {
      alert("Invalid coupon code. Try 'WELCOME50' or 'FEAST20'!");
      return;
    }

    const subtotal = calculateSubtotal();
    if (subtotal < couponObj.minOrder) {
      alert(`Minimum cart value of ₹${couponObj.minOrder} required to apply this coupon.`);
      return;
    }

    state.appliedCoupon = inputVal;
    syncCartUI();
  });

  // Remove Coupon
  document.getElementById('cart-coupon-remove-btn').addEventListener('click', () => {
    state.appliedCoupon = null;
    document.getElementById('cart-coupon-input').value = '';
    syncCartUI();
  });
}

// ================= PAGE 3: CHECKOUT GATEVIEW LOGICS =================

function renderCheckoutPage() {
  if (state.cart.length === 0) {
    navigateTo('home');
    return;
  }

  // Set Restaurant Name header
  const cartRes = state.restaurants.find(r => r.id === state.cart[0].restaurantId);
  document.getElementById('checkout-restaurant-name').innerText = `Ordering from: ${cartRes.name}`;

  // Populate addresses list
  renderCheckoutAddresses();

  // Populate bill line items list
  const checkoutItemsList = document.getElementById('checkout-items-list');
  checkoutItemsList.innerHTML = state.cart.map(c => `
    <div class="cart-drawer-item" style="border-bottom: 1px solid var(--border); padding-bottom: 12px; flex-direction: column; align-items: stretch; gap: 4px;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div class="cart-item-name-desc">
          <div class="cart-item-name" style="font-size: 13px;">${c.item.name}</div>
          <div class="cart-item-price-calc" style="font-size: 11px;">₹${c.item.price} × ${c.qty}</div>
        </div>
        <div class="cart-item-total-price" style="font-size: 13px;">₹${c.item.price * c.qty}</div>
      </div>
      ${state.groupOrderMode ? `
        <div style="font-size: 10px; color: var(--primary); display: flex; align-items: center; gap: 4px; background: rgba(255,94,58,0.05); padding: 2px 6px; border-radius: 4px; width: fit-content; font-weight: 700;">
          <i class="fa-solid fa-circle-user"></i> For ${c.member}
        </div>
      ` : ''}
    </div>
  `).join('');

  // Copy calculations from drawer
  const subtotal = calculateSubtotal();
  const delivery = 30;
  const tax = Math.round(subtotal * 0.05);
  let discountVal = 0;
  
  if (state.appliedCoupon) {
    const codeObj = PROMO_CODES[state.appliedCoupon];
    if (codeObj.discountType === 'percentage') {
      discountVal = Math.round((subtotal * codeObj.value) / 100);
      if (codeObj.maxDiscount && discountVal > codeObj.maxDiscount) {
        discountVal = codeObj.maxDiscount;
      }
    } else {
      discountVal = codeObj.value;
    }
  }

  const grandTotal = subtotal + delivery + tax - discountVal;

  // Group split calculations
  let groupSplitHTML = '';
  if (state.groupOrderMode && state.groupMembers.length > 0) {
    const memberTotals = {};
    state.groupMembers.forEach(name => {
      memberTotals[name] = 0;
    });
    let sharedTotal = 0;

    state.cart.forEach(c => {
      const cost = c.item.price * c.qty;
      if (c.member && c.member !== 'Shared' && memberTotals[c.member] !== undefined) {
        memberTotals[c.member] += cost;
      } else {
        sharedTotal += cost;
      }
    });

    const totalFeesToSplit = delivery + tax - discountVal + sharedTotal;
    const sharedSplitCost = Math.round(totalFeesToSplit / state.groupMembers.length);

    groupSplitHTML = `
      <div style="margin-top: 15px; padding: 12px; background: rgba(255, 94, 58, 0.05); border: 1px dashed rgba(255, 94, 58, 0.2); border-radius: 8px;">
        <h5 style="margin: 0 0 8px 0; color: var(--primary); font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px;">
          <i class="fa-solid fa-calculator"></i> Group Bill Split Breakdown
        </h5>
        <div style="display: flex; flex-direction: column; gap: 6px;">
    `;

    state.groupMembers.forEach(name => {
      const personalCost = memberTotals[name];
      const finalSplit = personalCost + sharedSplitCost;
      groupSplitHTML += `
        <div style="display: flex; justify-content: space-between; font-size: 11px; border-bottom: 1px dashed rgba(255,255,255,0.05); padding-bottom: 4px;">
          <span style="font-weight: 700; color: var(--text-main);">${name}</span>
          <span style="color: var(--text-sub);">₹${personalCost} + ₹${sharedSplitCost} = <strong style="color: var(--secondary);">₹${finalSplit}</strong></span>
        </div>
      `;
    });

    groupSplitHTML += `
        </div>
      </div>
    `;
  }

  document.getElementById('checkout-pricing-summary').innerHTML = `
    <div class="summary-row">
      <span>Subtotal Items Cost</span>
      <span>₹${subtotal}</span>
    </div>
    <div class="summary-row">
      <span>Delivery Partner Fee</span>
      <span>₹${delivery}</span>
    </div>
    <div class="summary-row">
      <span>GST Taxes & Cess (5%)</span>
      <span>₹${tax}</span>
    </div>
    ${state.appliedCoupon ? `
      <div class="summary-row discount">
        <span>Coupon Discount (${state.appliedCoupon})</span>
        <span>-₹${discountVal}</span>
      </div>
    ` : ''}
    <div class="summary-row grand-total" style="border-bottom: 1px solid var(--border); padding-bottom: 12px; margin-bottom: 12px;">
      <span>Total Bill Amount</span>
      <span>₹${grandTotal}</span>
    </div>
    ${groupSplitHTML}
  `;
}

function renderCheckoutAddresses() {
  const container = document.getElementById('checkout-addresses-grid');
  const userAddresses = state.currentUser.addresses || [];

  container.innerHTML = userAddresses.map(addr => `
    <div class="address-option-card ${state.selectedAddressId === addr.id ? 'selected' : ''}" data-id="${addr.id}">
      <div class="address-tag">
        <i class="fa-solid ${addr.tag === 'Home' ? 'fa-house-user' : addr.tag === 'Office' ? 'fa-briefcase' : 'fa-location-crosshairs'}"></i>
        <span>${addr.tag}</span>
      </div>
      <div class="address-text">${addr.text}</div>
    </div>
  `).join('') + `
    <div class="add-address-card" id="checkout-add-address-trigger">
      <i class="fa-solid fa-plus-circle"></i>
      <span>Add New Address</span>
    </div>
  `;

  // Selection events
  container.querySelectorAll('.address-option-card').forEach(card => {
    card.addEventListener('click', () => {
      container.querySelectorAll('.address-option-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.selectedAddressId = card.getAttribute('data-id');
      
      const matchedAddr = userAddresses.find(a => a.id === state.selectedAddressId);
      document.getElementById('current-location-text').innerText = `${matchedAddr.tag}: ${matchedAddr.text.substring(0, 18)}...`;
    });
  });

  // Open address modal trigger
  document.getElementById('checkout-add-address-trigger').addEventListener('click', () => {
    openAddressModal();
  });
}

function openAddressModal() {
  document.getElementById('modal-backdrop-element').classList.add('active');
  document.getElementById('address-modal-card').classList.add('active');
}

function closeAddressModal() {
  document.getElementById('modal-backdrop-element').classList.remove('active');
  document.getElementById('address-modal-card').classList.remove('active');
}

function initCheckoutListeners() {
  // Modal Address Submission
  document.getElementById('close-address-modal-btn').addEventListener('click', closeAddressModal);
  
  document.getElementById('address-modal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const tag = document.getElementById('address-input-tag').value;
    const text = document.getElementById('address-input-text').value.trim();
    const landmark = document.getElementById('address-input-landmark').value.trim();
    
    if (!text) return;
    
    const newAddr = {
      id: `a${Date.now()}`,
      tag,
      text: landmark ? `${text} (Near ${landmark})` : text
    };
    
    state.currentUser.addresses.push(newAddr);
    localStorage.saveData('bd_user', state.currentUser);
    
    state.selectedAddressId = newAddr.id;
    
    // Sync Address Picker
    document.getElementById('current-location-text').innerText = `${newAddr.tag}: ${newAddr.text.substring(0, 18)}...`;
    
    closeAddressModal();
    renderCheckoutAddresses();
    
    // Clear Form inputs
    document.getElementById('address-modal-form').reset();
  });

  // Payment Options Select Toggle
  document.querySelectorAll('.payment-method-row').forEach(row => {
    row.addEventListener('click', () => {
      document.querySelectorAll('.payment-method-row').forEach(r => r.classList.remove('selected'));
      row.classList.add('selected');
      
      // Select underlying radio button
      const radio = row.querySelector('.payment-radio');
      if (radio) radio.checked = true;

      const method = row.getAttribute('data-method');
      state.selectedPaymentMethod = method;

      // Toggle Card visual forms
      const cardForm = document.getElementById('credit-card-details-form-box');
      const upiForm = document.getElementById('upi-details-form-box');
      
      cardForm.classList.remove('active');
      upiForm.classList.remove('active');
      
      if (method === 'card') cardForm.classList.add('active');
      if (method === 'upi') upiForm.classList.add('active');
    });
  });

  // 3D Credit Card Interactive Inputs Updating
  const cardNum = document.getElementById('card-input-number');
  const cardName = document.getElementById('card-input-name');
  const cardExp = document.getElementById('card-input-expiry');
  const cardCvv = document.getElementById('card-input-cvv');
  const visualCard = document.getElementById('visual-card-element');

  cardNum.addEventListener('input', () => {
    // Format card number grouping
    let val = cardNum.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    let matches = val.match(/\d{4,16}/g);
    let match = (matches && matches[0]) || '';
    let parts = [];

    for (let i=0, len=match.length; i<len; i+=4) {
      parts.push(match.substring(i, i+4));
    }

    if (parts.length > 0) {
      cardNum.value = parts.join(' ');
      document.getElementById('preview-card-number').innerText = parts.join(' ');
    } else {
      cardNum.value = val;
      document.getElementById('preview-card-number').innerText = val || '•••• •••• •••• ••••';
    }
  });

  cardName.addEventListener('input', () => {
    document.getElementById('preview-card-holder').innerText = cardName.value.toUpperCase() || 'YOUR FULL NAME';
  });

  cardExp.addEventListener('input', () => {
    let val = cardExp.value.replace(/^([0-9]{2})$/g, '$1/');
    cardExp.value = val;
    document.getElementById('preview-card-expiry').innerText = val || 'MM/YY';
  });

  // 3D Card Flipping triggers on CVV focus
  cardCvv.addEventListener('focus', () => {
    visualCard.classList.add('flip');
  });

  cardCvv.addEventListener('blur', () => {
    visualCard.classList.remove('flip');
  });

  cardCvv.addEventListener('input', () => {
    document.getElementById('preview-card-cvv').innerText = cardCvv.value || '•••';
  });

  // FINAL ORDER SUBMISSION BUTTON
  document.getElementById('place-order-final-btn').addEventListener('click', processOrderCheckout);

  // Razorpay Simulated Portal Listeners
  const rzpBackdrop = document.getElementById('rzp-sim-backdrop');
  const rzpOptions = document.getElementById('rzp-sim-payment-options');
  const rzpSpinner = document.getElementById('rzp-sim-spinner-state');
  const rzpSuccess = document.getElementById('rzp-sim-success-state');

  const handleSimulatedPaymentSelection = () => {
    if (rzpOptions) rzpOptions.style.display = 'none';
    if (rzpSpinner) rzpSpinner.style.display = 'block';

    setTimeout(() => {
      if (rzpSpinner) rzpSpinner.style.display = 'none';
      if (rzpSuccess) rzpSuccess.style.display = 'block';

      const mockPayId = `pay_mock_${Math.random().toString(36).substring(2, 10)}`;
      const refIdEl = document.getElementById('rzp-sim-ref-id');
      if (refIdEl) refIdEl.innerText = mockPayId;

      setTimeout(() => {
        if (rzpBackdrop) {
          rzpBackdrop.classList.remove('active');
          setTimeout(() => {
            rzpBackdrop.style.display = 'none';
          }, 300);
        }
        
        // Re-enable final place order button state
        const placeBtn = document.getElementById('place-order-final-btn');
        if (placeBtn) {
          placeBtn.disabled = false;
          placeBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Place Order Securely`;
        }

        finalizeOrderCheckout('RAZORPAY', mockPayId);
      }, 1500);
    }, 2000);
  };

  const simUpiBtn = document.getElementById('rzp-sim-upi-btn');
  if (simUpiBtn) simUpiBtn.addEventListener('click', handleSimulatedPaymentSelection);

  const simCardBtn = document.getElementById('rzp-sim-card-btn');
  if (simCardBtn) simCardBtn.addEventListener('click', handleSimulatedPaymentSelection);

  const simNbBtn = document.getElementById('rzp-sim-nb-btn');
  if (simNbBtn) simNbBtn.addEventListener('click', handleSimulatedPaymentSelection);

  const simCancelBtn = document.getElementById('rzp-sim-cancel-btn');
  if (simCancelBtn) {
    simCancelBtn.addEventListener('click', () => {
      if (rzpBackdrop) {
        rzpBackdrop.classList.remove('active');
        setTimeout(() => {
          rzpBackdrop.style.display = 'none';
        }, 300);
      }
      // Reset final place order button state
      const placeBtn = document.getElementById('place-order-final-btn');
      if (placeBtn) {
        placeBtn.disabled = false;
        placeBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Place Order Securely`;
      }
    });
  }
}

function openRazorpaySimulatedModal(grandTotal) {
  const rzpBackdrop = document.getElementById('rzp-sim-backdrop');
  const rzpOptions = document.getElementById('rzp-sim-payment-options');
  const rzpSpinner = document.getElementById('rzp-sim-spinner-state');
  const rzpSuccess = document.getElementById('rzp-sim-success-state');
  const rzpAmount = document.getElementById('rzp-sim-amount');

  if (rzpOptions) rzpOptions.style.display = 'block';
  if (rzpSpinner) rzpSpinner.style.display = 'none';
  if (rzpSuccess) rzpSuccess.style.display = 'none';
  
  if (rzpAmount) rzpAmount.innerText = `₹${grandTotal.toFixed(2)}`;
  if (rzpBackdrop) {
    rzpBackdrop.style.display = 'flex';
    setTimeout(() => {
      rzpBackdrop.classList.add('active');
    }, 10);
  }
}

function finalizeOrderCheckout(paymentMethod, transactionId = null) {
  const activeAddr = state.currentUser.addresses.find(a => a.id === state.selectedAddressId);
  const subtotal = calculateSubtotal();
  const delivery = 30;
  const tax = Math.round(subtotal * 0.05);
  let discountVal = 0;
  
  if (state.appliedCoupon) {
    const codeObj = PROMO_CODES[state.appliedCoupon];
    if (codeObj.discountType === 'percentage') {
      discountVal = Math.round((subtotal * codeObj.value) / 100);
      if (codeObj.maxDiscount && discountVal > codeObj.maxDiscount) {
        discountVal = codeObj.maxDiscount;
      }
    } else {
      discountVal = codeObj.value;
    }
  }

  const grandTotal = subtotal + delivery + tax - discountVal;
  const cartRes = state.restaurants.find(r => r.id === state.cart[0].restaurantId);

  const newOrder = {
    id: `BD-${Math.floor(10000 + Math.random() * 90000)}`,
    restaurant: cartRes.name,
    restaurantId: cartRes.id,
    items: [...state.cart],
    subtotal,
    deliveryFee: delivery,
    tax,
    discount: discountVal,
    grandTotal,
    status: 'placed', // stages: placed, preparing, out_for_delivery, delivered
    address: activeAddr ? activeAddr.text : 'Selected Address',
    paymentMethod: paymentMethod.toUpperCase(),
    transactionId: transactionId,
    timestamp: new Date().toLocaleString(),
    driverName: "Vikram Singh",
    driverRating: "4.8"
  };

  // Add order to lists
  state.orders.unshift(newOrder);
  localStorage.saveData('bd_orders', state.orders);

  // Sync profile orders list copy
  if (!state.currentUser.orders) state.currentUser.orders = [];
  state.currentUser.orders.unshift(newOrder);
  localStorage.saveData('bd_user', state.currentUser);

  // Clear checkout forms inputs
  const authForm = document.getElementById('auth-modal-form');
  if (authForm) authForm.reset();

  const cardNum = document.getElementById('card-input-number');
  if (cardNum) {
    cardNum.value = '';
    document.getElementById('card-input-name').value = '';
    document.getElementById('card-input-expiry').value = '';
    document.getElementById('card-input-cvv').value = '';
  }
  
  // Set Active tracking
  state.activeOrder = newOrder;
  state.cart = [];
  state.appliedCoupon = null;
  
  syncCartUI();
  navigateTo('tracking');
}

function processOrderCheckout() {
  if (state.cart.length === 0) return;

  // Validation
  const activeAddr = state.currentUser.addresses.find(a => a.id === state.selectedAddressId);
  if (!activeAddr) {
    alert("Please select or add a delivery address to complete your checkout.");
    return;
  }

  if (state.selectedPaymentMethod === 'card') {
    const num = document.getElementById('card-input-number').value.trim();
    const name = document.getElementById('card-input-name').value.trim();
    const exp = document.getElementById('card-input-expiry').value.trim();
    const cvv = document.getElementById('card-input-cvv').value.trim();
    
    if (num.length < 16 || !name || exp.length < 5 || cvv.length < 3) {
      alert("Please complete the Credit/Debit card visual form fields correctly.");
      return;
    }
  } else if (state.selectedPaymentMethod === 'upi') {
    const upi = document.getElementById('upi-input-id').value.trim();
    if (!upi || !upi.includes('@')) {
      alert("Please enter a valid VPA UPI ID Address format (e.g. name@bank).");
      return;
    }
  }

  // Pricing math
  const subtotal = calculateSubtotal();
  const delivery = 30;
  const tax = Math.round(subtotal * 0.05);
  let discountVal = 0;
  
  if (state.appliedCoupon) {
    const codeObj = PROMO_CODES[state.appliedCoupon];
    if (codeObj.discountType === 'percentage') {
      discountVal = Math.round((subtotal * codeObj.value) / 100);
      if (codeObj.maxDiscount && discountVal > codeObj.maxDiscount) {
        discountVal = codeObj.maxDiscount;
      }
    } else {
      discountVal = codeObj.value;
    }
  }

  const grandTotal = subtotal + delivery + tax - discountVal;

  if (state.selectedPaymentMethod === 'razorpay') {
    const placeBtn = document.getElementById('place-order-final-btn');
    if (placeBtn) {
      placeBtn.disabled = true;
      placeBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Initializing Secure Gateway...`;
    }

    fetch(`${API_URL}/razorpay/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ amount: grandTotal })
    })
    .then(res => res.json())
    .then(data => {
      if (data.error) {
        throw new Error(data.error);
      }

      if (data.isMock) {
        // Trigger simulated fallback modal
        openRazorpaySimulatedModal(grandTotal);
      } else {
        // Official Razorpay Standard Checkout
        if (typeof window.Razorpay === 'undefined') {
          console.warn("Razorpay SDK not loaded. Falling back to simulated sandboxed modal.");
          openRazorpaySimulatedModal(grandTotal);
          return;
        }

        const options = {
          key: data.key,
          amount: data.amount,
          currency: data.currency,
          name: 'RESORT Gourmet',
          description: 'Gourmet Food Ordering checkout',
          order_id: data.order_id,
          handler: function (response) {
            // Re-enable final place order button state
            if (placeBtn) {
              placeBtn.disabled = false;
              placeBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Place Order Securely`;
            }
            finalizeOrderCheckout('RAZORPAY', response.razorpay_payment_id);
          },
          prefill: {
            name: state.currentUser.name,
            email: state.currentUser.email || 'customer@gmail.com'
          },
          theme: {
            color: '#3399cc'
          },
          modal: {
            ondismiss: function () {
              if (placeBtn) {
                placeBtn.disabled = false;
                placeBtn.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Place Order Securely`;
              }
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      }
    })
    .catch(err => {
      console.error("Razorpay order creation failed:", err);
      // Fallback gracefully to simulated portal in demo mode
      openRazorpaySimulatedModal(grandTotal);
    });

    return;
  }

  // Fallback for visual CARD / UPI / COD order finalization
  finalizeOrderCheckout(state.selectedPaymentMethod);
}

// ================= PAGE 4: ORDER TRACKING MILSESTONES STEPPERS =================

function renderTrackingPage() {
  if (!state.activeOrder) {
    navigateTo('home');
    return;
  }

  const ord = state.activeOrder;
  document.getElementById('track-order-id').innerText = ord.id;
  document.getElementById('track-restaurant-name').innerText = `From: ${ord.restaurant}`;
  
  // Reset tracking stepper classes
  const steps = ['placed', 'preparing', 'delivery', 'delivered'];
  steps.forEach(s => {
    document.getElementById(`step-${s}`).classList.remove('active', 'completed');
  });

  const fill = document.getElementById('tracking-stepper-progress-fill');
  
  // Sync Stepper heights and active highlight tags based on status
  if (ord.status === 'placed') {
    document.getElementById('step-placed').classList.add('active');
    fill.style.height = '0%';
    document.getElementById('track-estimate-time').innerText = "28 MINS";
  } else if (ord.status === 'preparing') {
    document.getElementById('step-placed').classList.add('completed');
    document.getElementById('step-preparing').classList.add('active');
    fill.style.height = '33%';
    document.getElementById('track-estimate-time').innerText = "18 MINS";
  } else if (ord.status === 'out_for_delivery') {
    document.getElementById('step-placed').classList.add('completed');
    document.getElementById('step-preparing').classList.add('completed');
    document.getElementById('step-delivery').classList.add('active');
    fill.style.height = '66%';
    document.getElementById('track-estimate-time').innerText = "8 MINS";
  } else if (ord.status === 'delivered') {
    document.getElementById('step-placed').classList.add('completed');
    document.getElementById('step-preparing').classList.add('completed');
    document.getElementById('step-delivery').classList.add('completed');
    document.getElementById('step-delivered').classList.add('active');
    fill.style.height = '100%';
    document.getElementById('track-estimate-time').innerText = "ARRIVED";
  }

  // Clear existing mock timer loop and establish standard client-side automatic progress tracker
  if (state.trackingTimer) clearInterval(state.trackingTimer);
  
  // Start automatic stepper simulator (advances state every 15 seconds unless updated in Admin)
  state.trackingTimer = setInterval(() => {
    const freshOrderState = state.orders.find(o => o.id === ord.id);
    if (!freshOrderState) return;

    if (freshOrderState.status === 'placed') {
      updateOrderStatusLive(ord.id, 'preparing');
    } else if (freshOrderState.status === 'preparing') {
      updateOrderStatusLive(ord.id, 'out_for_delivery');
    } else if (freshOrderState.status === 'out_for_delivery') {
      updateOrderStatusLive(ord.id, 'delivered');
      clearInterval(state.trackingTimer);
    }
  }, 15000);

  // Call Vikram contact actions
  document.getElementById('driver-call-btn').onclick = () => alert("Connecting dialer to Rider Vikram Singh at +91 98765 43210...");
  document.getElementById('driver-chat-btn').onclick = () => alert("Opening live chat socket with Vikram Singh...");
}

// Function that updates active order status and syncs displays instantly
export function updateOrderStatusLive(orderId, newStatus) {
  const ordIdx = state.orders.findIndex(o => o.id === orderId);
  if (ordIdx === -1) return;

  state.orders[ordIdx].status = newStatus;
  localStorage.saveData('bd_orders', state.orders);

  // Sync profile orders list copy
  if (state.currentUser && state.currentUser.orders) {
    const uIdx = state.currentUser.orders.findIndex(o => o.id === orderId);
    if (uIdx !== -1) {
      state.currentUser.orders[uIdx].status = newStatus;
      localStorage.saveData('bd_user', state.currentUser);
    }
  }

  // If we are currently tracking this order, re-render the view
  if (state.activeOrder && state.activeOrder.id === orderId) {
    state.activeOrder.status = newStatus;
    if (state.activePage === 'tracking') {
      renderTrackingPage();
    }
  }

  // Sync Partner dashboard order table logs
  if (state.activePage === 'admin') {
    renderAdminPage();
  }
}

// ================= PAGE 5: PARTNER ADMIN PANEL LOGICS =================

function populateAdminRestaurantSelect() {
  const select = document.getElementById('admin-item-restaurant');
  select.innerHTML = state.restaurants.map(r => `
    <option value="${r.id}">${r.name}</option>
  `).join('');
}

function renderAdminPage() {
  // Stats
  const processedCount = state.orders.length;
  const subtotalSum = state.orders.reduce((sum, o) => sum + o.grandTotal, 0);
  
  document.getElementById('admin-sales-stat-text').innerText = `₹${subtotalSum.toLocaleString('en-IN')}`;
  document.getElementById('admin-orders-stat-count').innerText = `${processedCount} Orders`;

  // Orders Table Rows population
  const tbody = document.getElementById('admin-orders-table-body');
  
  if (state.orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 32px;">No active orders yet. Place an order to see it populate here in real-time!</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = state.orders.map(o => {
    const itemsText = o.items.map(c => `${c.item.name} (×${c.qty})`).join(', ');
    return `
      <tr>
        <td><strong style="color: var(--primary);">${o.id}</strong></td>
        <td>${state.currentUser.name}</td>
        <td>${o.restaurant}</td>
        <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${itemsText}">
          ${itemsText}
        </td>
        <td><strong>₹${o.grandTotal}</strong></td>
        <td class="admin-order-actions">
          <select class="status-updater-select" data-order-id="${o.id}">
            <option value="placed" ${o.status === 'placed' ? 'selected' : ''}>Placed</option>
            <option value="preparing" ${o.status === 'preparing' ? 'selected' : ''}>Preparing</option>
            <option value="out_for_delivery" ${o.status === 'out_for_delivery' ? 'selected' : ''}>Out for Delivery</option>
            <option value="delivered" ${o.status === 'delivered' ? 'selected' : ''}>Delivered</option>
          </select>
        </td>
      </tr>
    `;
  }).join('');

  // Dropdown manual status toggles
  tbody.querySelectorAll('.status-updater-select').forEach(select => {
    select.addEventListener('change', () => {
      const orderId = select.getAttribute('data-order-id');
      const val = select.value;
      updateOrderStatusLive(orderId, val);
    });
  });
}

function initAdminListeners() {
  const ordersTab = document.getElementById('admin-tab-orders-btn');
  const menuTab = document.getElementById('admin-tab-menu-btn');
  const salaryTab = document.getElementById('admin-tab-salary-btn');
  
  const ordersPanel = document.getElementById('admin-orders-panel');
  const menuPanel = document.getElementById('admin-menu-panel');
  const salaryPanel = document.getElementById('admin-salary-panel');

  ordersTab.addEventListener('click', () => {
    ordersTab.classList.add('active');
    menuTab.classList.remove('active');
    if (salaryTab) salaryTab.classList.remove('active');
    
    ordersPanel.classList.add('active');
    menuPanel.classList.remove('active');
    if (salaryPanel) salaryPanel.classList.remove('active');
  });

  menuTab.addEventListener('click', () => {
    menuTab.classList.add('active');
    ordersTab.classList.remove('active');
    if (salaryTab) salaryTab.classList.remove('active');
    
    menuPanel.classList.add('active');
    ordersPanel.classList.remove('active');
    if (salaryPanel) salaryPanel.classList.remove('active');
  });

  if (salaryTab) {
    salaryTab.addEventListener('click', () => {
      salaryTab.classList.add('active');
      ordersTab.classList.remove('active');
      menuTab.classList.remove('active');
      
      salaryPanel.classList.add('active');
      ordersPanel.classList.remove('active');
      menuPanel.classList.remove('active');
      
      renderAdminSalaryDashboard();
    });
  }

  // Adding fresh dish submission
  document.getElementById('admin-add-item-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const resId = document.getElementById('admin-item-restaurant').value;
    const name = document.getElementById('admin-item-name').value.trim();
    const priceOriginal = parseInt(document.getElementById('admin-item-price').value);
    const discountValInput = document.getElementById('admin-item-discount-price').value;
    const discountPrice = discountValInput ? parseInt(discountValInput) : null;
    const customImage = document.getElementById('admin-item-image').value.trim();
    const category = document.getElementById('admin-item-category').value.trim();
    const desc = document.getElementById('admin-item-desc').value.trim();
    const isVeg = document.getElementById('admin-item-isveg').checked;
    const isBestseller = document.getElementById('admin-item-isbestseller').checked;

    if (!name || isNaN(priceOriginal) || !category || !desc) return;

    const matchedRes = state.restaurants.find(r => r.id === resId);
    if (!matchedRes) return;

    const hotelId = state.restaurantToManagerMap ? state.restaurantToManagerMap[resId] : null;
    if (!hotelId) {
      alert("Selected restaurant partner is invalid.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/food`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          price: discountPrice || Math.round(priceOriginal * 0.8),
          original_price: priceOriginal,
          image_url: customImage || (isVeg 
            ? "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80" 
            : "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&auto=format&fit=crop&q=80"),
          description: desc,
          category,
          is_veg: isVeg,
          is_bestseller: isBestseller,
          hotel_id: hotelId
        })
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Failed to add food item to backend SQLite database.");
        return;
      }

      // Dynamic 3D cloche overlay upload animation sequence
      const overlay = document.getElementById('upload-animation-overlay');
      const progressBar = document.getElementById('upload-progress-bar-fill');
      const checkmark = document.getElementById('upload-success-checkmark');
      const statusText = document.getElementById('upload-overlay-status');

      if (overlay && progressBar && checkmark && statusText) {
        overlay.classList.add('active');
        progressBar.style.width = '0%';
        checkmark.classList.remove('active');
        statusText.innerText = "Pre-heating listing engines...";

        let progress = 0;
        const interval = setInterval(async () => {
          progress += 10;
          progressBar.style.width = `${progress}%`;

          if (progress === 30) {
            statusText.innerText = "Marinating ingredients & flavors...";
          } else if (progress === 60) {
            statusText.innerText = "Sizzling discount parameters...";
          } else if (progress === 80) {
            statusText.innerText = "Plating your delicious card design...";
          } else if (progress >= 100) {
            clearInterval(interval);
            statusText.innerText = `Success! Plated and injected '${name}'!`;
            checkmark.classList.add('active');

            await loadDynamicRestaurantsAndMenus();

            setTimeout(() => {
              overlay.classList.remove('active');
              
              // Clear form inputs
              document.getElementById('admin-add-item-form').reset();

              // Direct route transition
              navigateTo('home');

              // Wait for DOM paint, scroll to target card and flash golden halo pulse
              setTimeout(() => {
                const newCard = document.getElementById(`dish-card-${data.id}`);
                if (newCard) {
                  newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  newCard.classList.add('glow-highlight-pulse');
                }
              }, 350);

            }, 850);
          }
        }, 150);
      } else {
        await loadDynamicRestaurantsAndMenus();
        alert(`Delicious '${name}' dish successfully added to '${matchedRes.name}' menu!`);
        document.getElementById('admin-add-item-form').reset();
        navigateTo('home');
      }

    } catch (err) {
      console.error("Failed to add food item:", err);
      alert("Server communication error.");
    }
  });

  // Handle Salary Disbursal form submit
  const salaryForm = document.getElementById('admin-pay-salary-form');
  if (salaryForm) {
    salaryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const staffId = document.getElementById('admin-salary-staff-select').value;
      const amount = parseFloat(document.getElementById('admin-salary-amount').value);
      const date = document.getElementById('admin-salary-date').value;
      
      if (!staffId || isNaN(amount) || !date) return;
      
      try {
        const response = await fetch(`${API_URL}/salary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staff_id: parseInt(staffId), amount, payment_date: date })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          alert(data.error || "Failed to disburse salary payment.");
          return;
        }
        
        alert("Salary disbursed and recorded successfully!");
        salaryForm.reset();
        
        renderAdminSalaryDashboard();
      } catch (err) {
        console.error("Salary payment failed:", err);
        alert("Server communication error.");
      }
    });
  }
}

async function renderAdminSalaryDashboard() {
  if (!state.currentUser || (state.currentUser.role !== 'admin' && state.currentUser.role !== 'hotel_manager')) return;
  
  try {
    const [usersRes, salaryRes] = await Promise.all([
      fetch(`${API_URL}/users`),
      fetch(`${API_URL}/salary`)
    ]);
    
    if (!usersRes.ok || !salaryRes.ok) throw new Error("Failed to fetch admin data");
    
    const users = await usersRes.json();
    const salaries = await salaryRes.json();
    
    const staffSelect = document.getElementById('admin-salary-staff-select');
    if (staffSelect) {
      const staffUsers = users.filter(u => u.role === 'staff');
      staffSelect.innerHTML = staffUsers.map(u => `
        <option value="${u.id}">${u.username}</option>
      `).join('');
    }
    
    const tbody = document.getElementById('admin-salary-table-body');
    if (tbody) {
      if (salaries.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 20px;">No salary disbursals found.</td>
          </tr>
        `;
        return;
      }
      
      tbody.innerHTML = salaries.map(s => `
        <tr>
          <td><strong style="color: var(--primary);">#TX-${s.id}</strong></td>
          <td>${s.staff_name}</td>
          <td><strong>₹${s.amount.toLocaleString('en-IN')}</strong></td>
          <td>${s.payment_date}</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error("Error loading salary ledger in admin:", err);
  }
}

// ================= PAGE 6: USER PROFILE RECIEPTS PAGE =================

function renderProfilePage() {
  const container = document.getElementById('profile-order-history-container');
  const userOrders = state.currentUser.orders || [];

  if (userOrders.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; color: var(--text-muted); padding: 40px 0;">
        <i class="fa-solid fa-receipt" style="font-size: 40px; opacity: 0.3; margin-bottom: 12px;"></i>
        <p>No past order logs found. Place some delicious meals to fill your record board!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = userOrders.map(o => {
    const itemsText = o.items.map(c => `${c.item.name} × ${c.qty}`).join(', ');
    return `
      <div class="history-item-card">
        <div class="history-item-header">
          <div class="history-item-restaurant">${o.restaurant}</div>
          <div class="history-item-date">${o.timestamp}</div>
        </div>
        
        <div class="history-item-details">
          <strong>Items Purchased:</strong> ${itemsText}
        </div>
        
        <div class="history-item-footer">
          <div>Status: <span class="order-badge-status ${o.status}">${o.status.toUpperCase().replace(/_/g, ' ')}</span></div>
          <div class="history-item-total">Paid Amount: <strong>₹${o.grandTotal}</strong></div>
        </div>
      </div>
    `;
  }).join('');
}

// ================= MODALS & AUTHENTICATION HANDLERS =================

let authCallback = null; // Stash route callback to fire upon successful auth

function openAuthModal(callback = null) {
  authCallback = callback;
  
  const backdrop = document.getElementById('modal-backdrop-element');
  const card = document.getElementById('auth-modal-card');
  
  backdrop.classList.add('active');
  card.classList.add('active');
}

function closeAuthModal() {
  const backdrop = document.getElementById('modal-backdrop-element');
  const card = document.getElementById('auth-modal-card');
  
  backdrop.classList.remove('active');
  card.classList.remove('active');
}

function initAuthListeners() {
  document.getElementById('close-auth-modal-btn').addEventListener('click', closeAuthModal);
  
  const swapBtn = document.getElementById('auth-swap-toggle-text');
  const formNameGroup = document.getElementById('auth-group-name');
  const submitBtn = document.getElementById('auth-submit-btn');
  const title = document.getElementById('auth-modal-title');
  const desc = document.getElementById('auth-modal-description');
  
  let isLoginMode = true;

  swapBtn.addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    
    if (isLoginMode) {
      title.innerText = "Sign In to BiteDash";
      desc.innerText = "Unleash the ultimate foodie dashboard and order warm gourmet foods.";
      formNameGroup.style.display = 'none';
      submitBtn.innerText = "Login Securely";
      swapBtn.innerText = "New to BiteDash? Create an account";
    } else {
      title.innerText = "Create Free Account";
      desc.innerText = "Join the gourmet network to grab elite coupons and track dishes.";
      formNameGroup.style.display = 'block';
      submitBtn.innerText = "Register Account";
      swapBtn.innerText = "Already registered? Login to account";
    }
  });

  // Auth Submit form handler
  document.getElementById('auth-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const emailOrUser = document.getElementById('auth-input-email').value.trim();
    const pass = document.getElementById('auth-input-password').value.trim();
    const name = document.getElementById('auth-input-name').value.trim();

    if (!emailOrUser || !pass) return;

    if (isLoginMode) {
      try {
        const response = await fetch(`${API_URL}/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: emailOrUser, password: pass })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          alert(data.error || "Invalid username or password.");
          return;
        }
        
        const loggedInUser = data.user;
        state.currentUser = {
          id: loggedInUser.id,
          name: loggedInUser.username,
          email: loggedInUser.role === 'customer' ? `${loggedInUser.username}@gmail.com` : `${loggedInUser.username}@resort.com`,
          role: loggedInUser.role,
          addresses: [...DEFAULT_USER.addresses],
          orders: []
        };
        
        if (state.currentUser.role === 'staff') {
          await loadPersonalSalaryRecords();
        }
        
      } catch (err) {
        console.error("Login failed:", err);
        alert("Server communication error. Make sure backend is running!");
        return;
      }
    } else {
      if (!emailOrUser) {
        alert("Please provide a username or email address to register.");
        return;
      }
      
      try {
        const response = await fetch(`${API_URL}/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: emailOrUser, password: pass, role: 'customer' })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          alert(data.error || "Failed to create account.");
          return;
        }
        
        alert("Account created successfully! Please sign in with your credentials.");
        isLoginMode = true;
        swapBtn.click();
        return;
      } catch (err) {
        console.error("Registration failed:", err);
        alert("Server communication error.");
        return;
      }
    }

    localStorage.saveData('bd_user', state.currentUser);
    updateUserNavbarUI();
    closeAuthModal();

    if (authCallback) {
      authCallback();
      authCallback = null;
    } else {
      if (state.currentUser.role === 'admin' || state.currentUser.role === 'hotel_manager') {
        navigateTo('admin');
      } else {
        navigateTo('profile');
      }
    }
  });

  // Sign out listener
  document.getElementById('profile-logout-btn').addEventListener('click', () => {
    const confirmLogout = confirm("Confirm ending your active BiteDash session?");
    if (confirmLogout) {
      state.currentUser = { name: "Guest User", email: "", addresses: [...DEFAULT_USER.addresses], orders: [] };
      localStorage.saveData('bd_user', state.currentUser);
      updateUserNavbarUI();
      navigateTo('home');
    }
  });
}

// Zomato Landing Page Explore Button Event & 8sec Auto-Dismiss
function setupZomatoLandingScroll() {
  const exploreBtn = document.getElementById('explore-app-btn');
  const landing = document.getElementById('zomato-landing-page');
  
  const dismissLanding = () => {
    if (landing && !landing.classList.contains('dismissed')) {
      landing.classList.add('dismissed');
      
      // Show the dining selection modal after the landing screen is dismissed!
      const welcomeBackdrop = document.getElementById('welcome-modal-backdrop');
      const welcomeCard = document.getElementById('welcome-modal-card');
      if (welcomeBackdrop && welcomeCard) {
        welcomeBackdrop.classList.add('active');
        welcomeCard.classList.add('active');
      }
    }
  };

  if (exploreBtn) {
    exploreBtn.addEventListener('click', dismissLanding);
  }

  // Automatically dismiss the curtain after 8 seconds of inactivity
  setTimeout(dismissLanding, 8000);
}
setupZomatoLandingScroll();
document.addEventListener('DOMContentLoaded', setupZomatoLandingScroll);

// ================= CART DRAWER TOGGLE LOGIC =================
function initCartDrawer() {
  const drawer = document.getElementById('cart-drawer-element');
  const openBtn = document.getElementById('nav-cart-btn');
  const mobileOpenBtn = document.getElementById('mobile-nav-cart-btn');
  const closeBtn = document.getElementById('close-cart-drawer-btn');

  const toggleCart = () => {
    if (drawer) {
      drawer.classList.toggle('open');
    }
  };

  if (openBtn) openBtn.addEventListener('click', toggleCart);
  if (mobileOpenBtn) mobileOpenBtn.addEventListener('click', toggleCart);
  if (closeBtn) closeBtn.addEventListener('click', toggleCart);
}
initCartDrawer();

// ================= PREMIUM LOCATION MAP PICKER MODAL =================
let mapInstance = null;
let selectedCityFromMap = null;

const CITIES = [
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946, desc: "Silicon Valley - Enjoy top traditional & fast gourmet foods!" },
  { name: "Chennai", lat: 13.0827, lng: 80.2707, desc: "Coastal Gateway - Elite traditional filter coffees & premium delicacies." },
  { name: "Hyderabad", lat: 17.3850, lng: 78.4867, desc: "City of Nizams - World famous dum biryanis & spicy kebabs." },
  { name: "Delhi NCR", lat: 28.6139, lng: 77.2090, desc: "Capital Flavors - Mouthwatering traditional street foods & rich Mughlai treats." },
  { name: "Mumbai", lat: 19.0760, lng: 72.8777, desc: "Bollywood Beats - Delectable fast street bites & five-star seafood." },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639, desc: "Sweet Capital - Premium high-quality traditional Bengali sweets & curries." }
];

function openMapModal() {
  const backdrop = document.getElementById('map-modal-backdrop');
  const card = document.getElementById('map-modal-card');
  if (!backdrop || !card) return;

  backdrop.classList.add('active');
  card.classList.add('active');

  setTimeout(() => {
    initLeafletMapInsideModal();
  }, 250);
}

function closeMapModal() {
  const backdrop = document.getElementById('map-modal-backdrop');
  const card = document.getElementById('map-modal-card');
  if (backdrop && card) {
    backdrop.classList.remove('active');
    card.classList.remove('active');
  }
}

function initLeafletMapInsideModal() {
  const mapElement = document.getElementById('india-map');
  if (!mapElement) return;

  if (mapInstance) {
    mapInstance.invalidateSize();
    return;
  }

  // Create Leaflet map centered at India
  mapInstance = L.map('india-map').setView([20.5937, 78.9629], 5);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(mapInstance);

  let customMarker = null;

  // Function to process a coordinate click/drag selection
  function handleLocationSelection(lat, lng) {
    // Find closest city from our CITIES array to dynamically map active restaurant filters
    let closestCity = CITIES[0];
    let minDistance = Infinity;
    CITIES.forEach(c => {
      const dist = Math.sqrt(Math.pow(c.lat - lat, 2) + Math.pow(c.lng - lng, 2));
      if (dist < minDistance) {
        minDistance = dist;
        closestCity = c;
      }
    });

    selectedCityFromMap = closestCity.name;
    const preciseAddress = `Custom Address (Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}) near ${closestCity.name}`;

    // Store custom selected coordinates
    state.selectedCustomLocation = {
      address: preciseAddress,
      city: closestCity.name,
      lat: lat,
      lng: lng
    };

    // Update modal info text
    const infoDiv = document.getElementById('selected-map-res-info');
    if (infoDiv) {
      infoDiv.innerHTML = `Selected Address: <strong style="color:var(--primary); font-size:13px;">${preciseAddress}</strong>`;
    }

    // Show confirm button
    const confirmBtn = document.getElementById('map-confirm-btn');
    if (confirmBtn) {
      confirmBtn.innerText = `Confirm Delivery Location`;
      confirmBtn.style.display = 'block';
    }
  }

  // 1. Add click listener to select ANY custom point on the map
  mapInstance.on('click', (e) => {
    const lat = e.latlng.lat;
    const lng = e.latlng.lng;

    if (customMarker) {
      customMarker.setLatLng([lat, lng]);
    } else {
      customMarker = L.marker([lat, lng], { draggable: true }).addTo(mapInstance);
      
      // Wire dragend handler so dragging is fully interactive
      customMarker.on('dragend', (de) => {
        const dragLat = de.target.getLatLng().lat;
        const dragLng = de.target.getLatLng().lng;
        handleLocationSelection(dragLat, dragLng);
      });
    }

    handleLocationSelection(lat, lng);
  });

  // 2. Keep standard city markers as quick clickable presets
  CITIES.forEach(c => {
    const marker = L.marker([c.lat, c.lng]).addTo(mapInstance);
    
    marker.on('click', (e) => {
      e.originalEvent.stopPropagation(); // Prevent duplicate firing on map-click
      
      const lat = c.lat;
      const lng = c.lng;

      if (customMarker) {
        customMarker.setLatLng([lat, lng]);
      } else {
        customMarker = L.marker([lat, lng], { draggable: true }).addTo(mapInstance);
        
        customMarker.on('dragend', (de) => {
          const dragLat = de.target.getLatLng().lat;
          const dragLng = de.target.getLatLng().lng;
          handleLocationSelection(dragLat, dragLng);
        });
      }

      handleLocationSelection(lat, lng);
    });
    
    marker.bindPopup(`
      <div style="text-align:center; padding: 2px;">
        <h4 style="margin:0 0 3px 0; color:var(--primary); font-family:'Inter', sans-serif;">${c.name}</h4>
        <p style="margin:0; font-size:11px; font-family:'Inter', sans-serif; color:var(--text-muted);">${c.desc}</p>
      </div>
    `);
  });

  mapInstance.invalidateSize();
}

function initMapModal() {
  const closeBtn = document.getElementById('close-map-modal-btn');
  if (closeBtn) closeBtn.addEventListener('click', closeMapModal);

  const backdrop = document.getElementById('map-modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeMapModal();
    });
  }

  const confirmBtn = document.getElementById('map-confirm-btn');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      if (state.selectedCustomLocation) {
        // Set location display text in top bar
        const locText = document.getElementById('current-location-text');
        if (locText) {
          locText.innerText = state.selectedCustomLocation.address;
        }
        
        // Update active city state filter to show matching regional partners
        state.activeCity = state.selectedCustomLocation.city;
        
        // Clear old search value and filter top explore restaurant lists
        document.getElementById('nav-search-input').value = '';
        renderRestaurants();
        
        // Smooth route back home and focus explore restaurants section
        navigateTo('home');
        closeMapModal();

        setTimeout(() => {
          const exploreSec = document.getElementById('restaurants-section-title');
          if (exploreSec) {
            exploreSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
            exploreSec.style.textShadow = '0 0 15px var(--primary)';
            exploreSec.style.transition = 'text-shadow 0.5s ease-in-out';
            setTimeout(() => {
              exploreSec.style.textShadow = 'none';
            }, 2000);
          }
        }, 150);
      }
    });
  }
}

function initGroupOrderListeners() {
  const initBtn = document.getElementById('group-order-init-btn');
  const floatBtn = document.getElementById('floating-group-split-btn');
  const groupModal = document.getElementById('group-modal-backdrop');
  const closeBtn = document.getElementById('close-group-modal-btn');
  const form = document.getElementById('group-modal-form');
  const countInput = document.getElementById('group-input-count');
  const container = document.getElementById('group-names-inputs-container');

  if (floatBtn) {
    floatBtn.addEventListener('click', () => {
      const cartDrawer = document.getElementById('cart-drawer-element');
      if (cartDrawer) cartDrawer.classList.remove('open');
      
      groupModal.classList.add('active');
      document.getElementById('group-modal-card').classList.add('active');
      startAIChatSession();
    });
  }

  // Welcome modal components
  const welcomeModal = document.getElementById('welcome-modal-backdrop');
  const selectSoloBtn = document.getElementById('select-solo-mode-btn');
  const selectGroupBtn = document.getElementById('select-group-mode-btn');

  if (selectSoloBtn) {
    selectSoloBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      welcomeModal.classList.remove('active');
      document.getElementById('welcome-modal-card').classList.remove('active');
      state.groupOrderMode = false;
    });
  }

  let chatState = {
    step: 'ask_count',
    friendCount: 2,
    friendNames: [],
    currentNameIndex: 0
  };

  const appendChatMessage = (sender, text) => {
    const chatMessages = document.getElementById('ai-chat-messages');
    if (!chatMessages) return;
    
    const bubble = document.createElement('div');
    bubble.className = `ai-message-bubble ${sender}`;
    bubble.innerText = text;
    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  };

  const renderQuickReplies = (options) => {
    const quickReplies = document.getElementById('ai-chat-quick-replies');
    if (!quickReplies) return;
    quickReplies.innerHTML = '';
    
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'ai-quick-reply-btn';
      btn.innerText = opt.text;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleChatAction(opt.value, opt.text);
      });
      quickReplies.appendChild(btn);
    });
  };

  const askNextName = () => {
    const chatInput = document.getElementById('ai-chat-text-input');
    chatInput.placeholder = `Friend #${chatState.currentNameIndex + 1}'s name...`;
    chatInput.value = '';
    chatInput.focus();
    appendChatMessage("assistant", `What is the name of Friend #${chatState.currentNameIndex + 1}?`);
  };

  const proceedToNames = () => {
    chatState.step = 'ask_names';
    chatState.friendNames = [];
    chatState.currentNameIndex = 0;
    
    const chatInput = document.getElementById('ai-chat-text-input');
    chatInput.disabled = false;
    chatInput.type = 'text';
    chatInput.placeholder = "Enter Friend #1's name...";
    chatInput.focus();
    
    appendChatMessage("assistant", `Splendid! Let's get the names for your ${chatState.friendCount} friends.`);
    setTimeout(askNextName, 500);
  };

  const finalizeChatSetup = () => {
    const chatInput = document.getElementById('ai-chat-text-input');
    chatInput.value = '';
    chatInput.disabled = true;
    chatInput.placeholder = "All set! Ready to begin...";
    chatState.step = 'ready';
    
    appendChatMessage("assistant", `Awesome! I have registered your group: ${chatState.friendNames.join(', ')}.`);
    setTimeout(() => {
      appendChatMessage("assistant", "We will now begin taking turns choosing our dishes. Each friend gets 60 seconds. Ready to begin?");
      renderQuickReplies([
        { text: "Start Group Split! 🚀", value: "start" }
      ]);
    }, 600);
  };

  const handleChatAction = (value, text) => {
    const chatInput = document.getElementById('ai-chat-text-input');
    appendChatMessage("user", text);
    document.getElementById('ai-chat-quick-replies').innerHTML = '';
    
    if (chatState.step === 'ask_count') {
      if (value === 'custom') {
        chatState.step = 'custom_count';
        chatInput.disabled = false;
        chatInput.type = 'number';
        chatInput.placeholder = "Enter count (1-10)...";
        chatInput.focus();
        appendChatMessage("assistant", "Sure! Please type the exact number of friends below.");
      } else {
        chatState.friendCount = parseInt(value);
        proceedToNames();
      }
    } else if (chatState.step === 'custom_count') {
      const count = parseInt(value);
      if (isNaN(count) || count < 1 || count > 10) {
        appendChatMessage("assistant", "Please enter a valid count between 1 and 10.");
        return;
      }
      chatState.friendCount = count;
      proceedToNames();
    } else if (chatState.step === 'ask_names') {
      const name = text.trim();
      if (!name) return;
      
      chatState.friendNames.push(name);
      chatState.currentNameIndex++;
      
      if (chatState.currentNameIndex < chatState.friendCount) {
        askNextName();
      } else {
        finalizeChatSetup();
      }
    } else if (chatState.step === 'ready') {
      groupModal.classList.remove('active');
      document.getElementById('group-modal-card').classList.remove('active');
      
      state.groupOrderMode = true;
      state.groupMembers = chatState.friendNames;
      state.currentTurnIndex = 0;
      
      state.cart.forEach(c => {
        if (!c.member) c.member = 'Shared';
      });
      
      startGroupTimerSession();
      syncCartUI();
    }
  };

  const startAIChatSession = () => {
    const chatMessages = document.getElementById('ai-chat-messages');
    const chatInput = document.getElementById('ai-chat-text-input');
    const quickReplies = document.getElementById('ai-chat-quick-replies');
    
    if (!chatMessages) return;
    
    chatState = {
      step: 'ask_count',
      friendCount: 2,
      friendNames: [],
      currentNameIndex: 0
    };
    
    chatMessages.innerHTML = '';
    quickReplies.innerHTML = '';
    chatInput.value = '';
    chatInput.disabled = true;
    chatInput.placeholder = "Select options above...";
    
    appendChatMessage("assistant", "Hello! 🎩 I am your Resort AI Split Assistant. Let's set up your group order!");
    setTimeout(() => {
      appendChatMessage("assistant", "How many friends will be joining your group feast today?");
      renderQuickReplies([
        { text: "2 Friends 👥", value: 2 },
        { text: "3 Friends 👥", value: 3 },
        { text: "4 Friends 👥", value: 4 },
        { text: "Custom Count", value: "custom" }
      ]);
    }, 600);
  };

  if (selectGroupBtn) {
    selectGroupBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      welcomeModal.classList.remove('active');
      document.getElementById('welcome-modal-card').classList.remove('active');
      
      groupModal.classList.add('active');
      document.getElementById('group-modal-card').classList.add('active');
      startAIChatSession();
    });
  }

  if (initBtn) {
    initBtn.addEventListener('click', () => {
      const cartDrawer = document.getElementById('cart-drawer-element');
      const backdrop = document.getElementById('modal-backdrop-element');
      if (cartDrawer) cartDrawer.classList.remove('open');
      
      groupModal.classList.add('active');
      document.getElementById('group-modal-card').classList.add('active');
      startAIChatSession();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      groupModal.classList.remove('active');
      document.getElementById('group-modal-card').classList.remove('active');
    });
  }

  const chatForm = document.getElementById('ai-chat-form');
  const chatInput = document.getElementById('ai-chat-text-input');
  if (chatForm && chatInput) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = chatInput.value.trim();
      if (!val) return;
      handleChatAction(val, val);
      chatInput.value = '';
    });
  }
}

function startGroupTimerSession() {
  const banner = document.getElementById('group-timer-banner');
  const label = document.getElementById('group-current-turn-label');
  const countdown = document.getElementById('group-timer-countdown');
  const nextBtn = document.getElementById('group-next-turn-btn');

  if (!banner || !label || !countdown) return;

  banner.style.display = 'flex';
  
  // Clear any existing timer
  if (state.turnTimerInterval) {
    clearInterval(state.turnTimerInterval);
  }

  // Setup Turn Label and seconds
  state.turnTimerSeconds = 60;
  const currentMember = state.groupMembers[state.currentTurnIndex];
  label.innerText = `${currentMember}'s Turn`;
  countdown.innerText = `${state.turnTimerSeconds}s`;

  const handleTimerExpiration = () => {
    clearInterval(state.turnTimerInterval);
    state.turnTimerInterval = null;

    const expireModal = document.getElementById('timer-expiration-backdrop');
    const expireCard = document.getElementById('timer-expiration-card');
    const descLabel = document.getElementById('expire-modal-desc');
    const addBtn = document.getElementById('timer-expire-add-btn');
    const passBtn = document.getElementById('timer-expire-pass-btn');

    if (!expireModal || !expireCard || !descLabel || !addBtn || !passBtn) {
      nextGroupTurn();
      return;
    }

    descLabel.innerText = `Browsing time is over for ${currentMember}. Would you like to add 30 seconds of extra time, or pass the turn to the next person?`;

    // Open custom modal
    expireModal.classList.add('active');
    expireCard.classList.add('active');

    // Clean clones to prevent multiple clicks registration
    const resetListeners = () => {
      const newAddBtn = addBtn.cloneNode(true);
      addBtn.parentNode.replaceChild(newAddBtn, addBtn);
      const newPassBtn = passBtn.cloneNode(true);
      passBtn.parentNode.replaceChild(newPassBtn, passBtn);
    };

    addBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      expireModal.classList.remove('active');
      expireCard.classList.remove('active');
      resetListeners();

      // Extend time
      state.turnTimerSeconds = 30;
      countdown.innerText = `${state.turnTimerSeconds}s`;

      state.turnTimerInterval = setInterval(() => {
        state.turnTimerSeconds--;
        countdown.innerText = `${state.turnTimerSeconds}s`;

        if (state.turnTimerSeconds <= 0) {
          handleTimerExpiration();
        }
      }, 1000);
    });

    passBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      expireModal.classList.remove('active');
      expireCard.classList.remove('active');
      resetListeners();

      nextGroupTurn();
    });
  };

  state.turnTimerInterval = setInterval(() => {
    state.turnTimerSeconds--;
    countdown.innerText = `${state.turnTimerSeconds}s`;

    if (state.turnTimerSeconds <= 0) {
      handleTimerExpiration();
    }
  }, 1000);

  // Wire next turn button
  if (nextBtn) {
    const newNextBtn = nextBtn.cloneNode(true);
    nextBtn.parentNode.replaceChild(newNextBtn, nextBtn);
    newNextBtn.addEventListener('click', () => {
      nextGroupTurn();
    });
  }
}

function nextGroupTurn() {
  state.currentTurnIndex++;
  
  if (state.currentTurnIndex < state.groupMembers.length) {
    startGroupTimerSession();
  } else {
    if (state.turnTimerInterval) {
      clearInterval(state.turnTimerInterval);
      state.turnTimerInterval = null;
    }
    document.getElementById('group-timer-banner').style.display = 'none';
    
    // Automatically open Cart Drawer to show split bill summary
    const drawer = document.getElementById('cart-drawer-element');
    const backdrop = document.getElementById('modal-backdrop-element');
    if (drawer && backdrop) {
      drawer.classList.add('open');
      backdrop.classList.add('active');
    }
    syncCartUI();
  }
}
