import React, { useEffect, useMemo, useRef, useState } from "react";
import AccountModal from "./components/AccountModal.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import CartModal from "./components/CartModal.jsx";
import Modal from "./components/Modal.jsx";
import ProductCard from "./components/ProductCard.jsx";
import {
  fetchOrders as fetchCloudOrders,
  fetchProducts as fetchCloudProducts,
  fetchProfile,
  fetchProfiles,
  fetchSettings as fetchCloudSettings,
  insertOrder,
  removeOrder,
  removeProduct,
  saveProducts as saveCloudProducts,
  saveSettings as saveCloudSettings,
  updateProfile,
  updateOrder,
  updateProfileRole,
} from "./cloudStore.js";
import {
  createProductCode,
  createProductId,
  DEFAULT_PRODUCTS,
  formatMoney,
  hashPassword,
  isAvailable,
  normalizeProducts,
  readStoredValue,
  STORAGE_KEYS,
  writeStoredValue,
} from "./storage.js";
import { isSupabaseConfigured, supabase } from "./supabaseClient.js";

const EMPTY_SETTINGS = {
  phone: "",
  tg: "",
  wa: "",
  ig: "",
  addr: "",
  hours: "",
  maps: "",
  slogan: "",
  heroText: "",
};

const UI = {
  uz: {
    home: "Bosh sahifa", categories: "Kategoriyalar", products: "Mahsulotlar",
    contact: "Aloqa", login: "Kirish", openMenu: "Menyuni ochish",
    closeMenu: "Menyuni yopish", theme: "Rang mavzusini almashtirish",
    catalog: "Katalogni ko‘rish", categoryTitle: "Bizning mahsulotlar",
    categoryIntro: "Avtomobilingiz uchun kerakli mahsulotlarni tanlang.",
    categoriesSmall: "KATEGORIYALAR", shopSmall: "DO‘KON",
    popular: "Ommabop mahsulotlar", shopIntro: "Mahsulotlarni qidiring yoki kategoriya bo‘yicha tanlang.",
    search: "Mahsulot nomini qidiring...", all: "Hammasi", care: "Avtokosmetika",
    paint: "Avtokraska", noProducts: "Mahsulot topilmadi.", emptyCatalog: "Katalogda hozircha mahsulot yo‘q.",
    quality: "Sifatli mahsulot", qualityText: "Avtomobil parvarishi va bo‘yash uchun kerakli materiallar bir joyda.",
    fast: "Tez buyurtma", fastText: "Savatchani to‘ldiring va buyurtmani WhatsApp yoki Telegram orqali yuboring.",
    delivery: "Yetkazib berish", deliveryText: "Yetkazib berish mavjud. Shartlarni do‘kon bilan aniqlashtiring.",
    deliveryAvailable: "Yetkazib berish mavjud", contactUs: "Bog‘lanish",
    deliveryIntro: "Buyurtma va yetkazib berish shartlarini do‘kon bilan aniqlashtiring.",
    contactTitle: "Biz bilan bog‘laning", address: "Manzil", phone: "Telefon",
    deliveryLabel: "Yetkazib berish", available: "Mavjud", soon: "Tez orada",
    hours: "Ish vaqti", shopTitle: "Bizning do‘kon",
    shopText: "Mahsulotlar va buyurtmalar haqida ma’lumot olish uchun do‘konimizga tashrif buyuring.",
    map: "Xaritada ko‘rish", rights: "Barcha huquqlar himoyalangan.",
    productDetailAdd: "+ Savatchaga qo‘shish", askPrice: "Narxini so‘rang",
    inStock: "Omborda:", unavailable: "Hozirda mavjud emas",
  },
  en: {
    home: "Home", categories: "Categories", products: "Products", contact: "Contact",
    login: "Sign in", openMenu: "Open menu", closeMenu: "Close menu",
    theme: "Switch color theme", catalog: "View catalog", categoryTitle: "Our products",
    categoryIntro: "Choose the products you need for your vehicle.",
    categoriesSmall: "CATEGORIES", shopSmall: "SHOP", popular: "Popular products",
    shopIntro: "Search for products or choose by category.",
    search: "Search product name...", all: "All", care: "Car care", paint: "Car paint",
    noProducts: "No products found.", emptyCatalog: "There are no products in the catalog yet.",
    quality: "Quality products", qualityText: "Everything you need for vehicle care and painting in one place.",
    fast: "Fast ordering", fastText: "Fill your cart and send the order through WhatsApp or Telegram.",
    delivery: "Delivery", deliveryText: "Delivery is available. Confirm the details with the store.",
    deliveryAvailable: "Delivery available", contactUs: "Contact us",
    deliveryIntro: "Confirm the order and delivery details with the store.",
    contactTitle: "Contact us", address: "Address", phone: "Phone",
    deliveryLabel: "Delivery", available: "Available", soon: "Coming soon",
    hours: "Opening hours", shopTitle: "Our store",
    shopText: "Visit our store for product and order information.",
    map: "View on map", rights: "All rights reserved.",
    productDetailAdd: "+ Add to cart", askPrice: "Ask for price",
    inStock: "In stock:", unavailable: "Currently unavailable",
  },
  ru: {
    home: "Главная", categories: "Категории", products: "Товары", contact: "Контакты",
    login: "Войти", openMenu: "Открыть меню", closeMenu: "Закрыть меню",
    theme: "Переключить тему", catalog: "Посмотреть каталог", categoryTitle: "Наши товары",
    categoryIntro: "Выберите необходимые товары для вашего автомобиля.",
    categoriesSmall: "КАТЕГОРИИ", shopSmall: "МАГАЗИН", popular: "Популярные товары",
    shopIntro: "Найдите товары или выберите по категории.",
    search: "Поиск по названию...", all: "Все", care: "Автокосметика", paint: "Автокраска",
    noProducts: "Товары не найдены.", emptyCatalog: "В каталоге пока нет товаров.",
    quality: "Качественные товары", qualityText: "Все необходимое для ухода и покраски автомобиля в одном месте.",
    fast: "Быстрый заказ", fastText: "Заполните корзину и отправьте заказ через WhatsApp или Telegram.",
    delivery: "Доставка", deliveryText: "Доставка доступна. Уточните условия в магазине.",
    deliveryAvailable: "Доставка доступна", contactUs: "Связаться",
    deliveryIntro: "Уточните условия заказа и доставки в магазине.",
    contactTitle: "Свяжитесь с нами", address: "Адрес", phone: "Телефон",
    deliveryLabel: "Доставка", available: "Доступна", soon: "Скоро",
    hours: "Время работы", shopTitle: "Наш магазин",
    shopText: "Посетите наш магазин для получения информации о товарах и заказах.",
    map: "Посмотреть на карте", rights: "Все права защищены.",
    productDetailAdd: "+ Добавить в корзину", askPrice: "Уточнить цену",
    inStock: "В наличии:", unavailable: "Сейчас нет в наличии",
  },
};

function loadInitialState() {
  const errors = [];
  const load = (key, fallback) => {
    const result = readStoredValue(key, fallback);
    if (result.error) errors.push(result.error);
    return result;
  };

  const savedProducts = load(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
  const productValue = Array.isArray(savedProducts.value)
    ? savedProducts.value
    : DEFAULT_PRODUCTS;
  const savedCart = load(STORAGE_KEYS.cart, {});
  const cartValue = {};
  if (savedCart.value && typeof savedCart.value === "object") {
    Object.entries(savedCart.value).forEach(([id, entry]) => {
      if (typeof entry === "number") {
        cartValue[id] = { qty: Math.max(0, entry), name: "", price: 0 };
      } else if (entry && typeof entry === "object") {
        cartValue[id] = {
          qty: Math.max(0, Number(entry.qty ?? entry.q) || 0),
          name: String(entry.name || entry.n || ""),
          price: Math.max(0, Number(entry.price ?? entry.p) || 0),
        };
      }
    });
  }

  const savedUsers = load(STORAGE_KEYS.users, []);
  const savedOrders = load(STORAGE_KEYS.orders, []);
  const savedUser = load(STORAGE_KEYS.currentUser, null);
  const savedSettings = load(STORAGE_KEYS.settings, EMPTY_SETTINGS);
  const savedTheme = load(STORAGE_KEYS.theme, "");
  const savedProfile =
    savedUser.value && typeof savedUser.value === "object"
      ? savedUser.value
      : null;
  const savedUserList = Array.isArray(savedUsers.value)
    ? savedUsers.value.filter(
        (user) => user && typeof user === "object"
      )
    : [];
  const normalizedUsers = [];
  savedUserList.forEach((user) => {
    normalizedUsers.push({
      ...user,
      id: user.id || createProductId(normalizedUsers),
      name: user.name || user.n || "Mijoz",
      email: String(user.email || "").toLowerCase(),
      phone: String(user.phone || user.p || ""),
      address: user.address || user.a || "",
      role: user.role === "admin" ? "admin" : "user",
    });
  });
  const ownerExists = normalizedUsers.some(
    (user) =>
      String(user.name || "").trim().toLowerCase() === "abdulloh" &&
      String(user.phone || "").replace(/\D/g, "") === "903277150"
  );
  if (!ownerExists) {
    normalizedUsers.unshift({
      id: "carsol-owner-abdulloh",
      name: "Abdulloh",
      email: "abdulloh@carsol.uz",
      phone: "903277150",
      address: "",
      password: "abdulloh200111",
      role: "admin",
      is_primary: true,
    });
  } else {
    const ownerIndex = normalizedUsers.findIndex(
      (user) =>
        String(user.name || "").trim().toLowerCase() === "abdulloh" &&
        String(user.phone || "").replace(/\D/g, "") === "903277150"
    );
    if (ownerIndex >= 0) {
      normalizedUsers[ownerIndex] = {
        ...normalizedUsers[ownerIndex],
        email: "abdulloh@carsol.uz",
      };
    }
  }
  return {
    products: normalizeProducts(productValue),
    seedProducts:
      savedProducts.missing || !Array.isArray(savedProducts.value),
    cart: cartValue,
    users: normalizedUsers,
    orders: Array.isArray(savedOrders.value) ? savedOrders.value : [],
    currentUser: savedProfile
      ? {
          ...savedProfile,
          name: savedProfile.name || savedProfile.n || "Mijoz",
          email: savedProfile.email || "",
          phone: savedProfile.phone || savedProfile.p || "",
          address: savedProfile.address || savedProfile.a || "",
        }
      : null,
    settings: {
      ...EMPTY_SETTINGS,
      ...(savedSettings.value && typeof savedSettings.value === "object"
        ? savedSettings.value
        : {}),
    },
    theme:
      savedTheme.value === "dark" || savedTheme.value === "light"
        ? savedTheme.value
        : "",
    errors,
  };
}

function uniqueOrderNumber(orders) {
  const existing = new Set(orders.map((order) => order.no));
  let number;
  do {
    number = `CA-${Date.now().toString().slice(-7)}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;
  } while (existing.has(number));
  return number;
}

function orderMessage(order) {
  const lines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.name} × ${item.qty}${
        item.price > 0 ? ` — ${formatMoney(item.price * item.qty)}` : ""
      }`
  );
  return [
    `Assalomu alaykum! CARSOL AUTO buyurtmasi ${order.no}:`,
    "",
    ...lines,
    order.total > 0 ? `\nJami: ${formatMoney(order.total)}` : "",
    `Ism: ${order.name}`,
    `Tel: ${order.phone}`,
    order.address ? `Manzil: ${order.address}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export default function App() {
  const [initial] = useState(loadInitialState);
  const [language, setLanguage] = useState(() => {
    const saved = window.localStorage.getItem("carsol-language");
    return ["uz", "en", "ru"].includes(saved) ? saved : "uz";
  });
  const [textScale, setTextScale] = useState(() => {
    const saved = Number(window.localStorage.getItem("carsol-text-scale"));
    return [1, 1.15, 1.3].includes(saved) ? saved : 1;
  });
  const t = (key) => UI[language][key] || UI.uz[key] || key;
  const [products, setProducts] = useState(
    isSupabaseConfigured ? [] : initial.products
  );
  const [cart, setCart] = useState(initial.cart);
  const [users, setUsers] = useState(
    isSupabaseConfigured ? [] : initial.users
  );
  const [orders, setOrders] = useState(
    isSupabaseConfigured ? [] : initial.orders
  );
  const [currentUser, setCurrentUser] = useState(
    isSupabaseConfigured ? null : initial.currentUser
  );
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [settings, setSettings] = useState(
    isSupabaseConfigured ? EMPTY_SETTINGS : initial.settings
  );
  const [theme, setTheme] = useState(initial.theme);
  const [notice, setNotice] = useState(
    !isSupabaseConfigured && initial.errors.length
      ? `LocalStorage ma’lumotini o‘qib bo‘lmadi: ${initial.errors[0]}`
      : ""
  );
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(
    () => window.location.hash === "#cart"
  );
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(
    () => window.location.hash === "#admin"
  );
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adminTab, setAdminTab] = useState("dash");
  const [draft, setDraft] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [orderForm, setOrderForm] = useState({
    name: "",
    phone: "",
    address: "",
  });
  const orderCountRef = useRef(initial.orders.length);
  const orderSubmittingRef = useRef(false);
  const catalogChannelRef = useRef(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.textScale = String(textScale);
    window.localStorage.setItem("carsol-language", language);
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.textScale = String(textScale);
    window.localStorage.setItem("carsol-text-scale", String(textScale));
  }, [textScale]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    const loadPublicData = async () => {
      try {
        const [remoteProducts, remoteSettings] = await Promise.all([
          fetchCloudProducts(),
          fetchCloudSettings(),
        ]);
        if (!active) return;
        setProducts(normalizeProducts(remoteProducts));
        setSettings({ ...EMPTY_SETTINGS, ...remoteSettings });
      } catch (error) {
        if (active) {
          setNotice(
            `Supabase ma’lumotlarini yuklab bo‘lmadi: ${
              error instanceof Error ? error.message : String(error)
            }`
          );
        }
      }
    };

    void loadPublicData();
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setNotice(`Seansni tekshirib bo‘lmadi: ${error.message}`);
        setAuthReady(true);
        return;
      }
      setAuthUser(data.session?.user || null);
      if (!data.session?.user) setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user || null;
      setAuthUser(user);
      setAuthReady(!user);
    });
    const channel = supabase
      .channel("store-database-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => void loadPublicData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "store_settings" },
        () => void loadPublicData()
      )
      .subscribe();

    return () => {
      active = false;
      subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    if (!authUser) {
      setCurrentUser(null);
      setUsers([]);
      setOrders([]);
      setAuthReady(true);
      return undefined;
    }

    const loadAccountData = async () => {
      try {
        const profile = await fetchProfile(authUser.id);
        if (!active) return;
        const session = {
          ...profile,
          role: profile.role === "admin" ? "admin" : "user",
        };
        setCurrentUser(session);
        setAuthReady(true);
        if (session.role === "admin") {
          try {
            const [remoteUsers, remoteOrders, currentProfile] = await Promise.all([
              fetchProfiles(),
              fetchCloudOrders(),
              fetchProfile(authUser.id),
            ]);
            if (!active) return;
            setUsers(remoteUsers);
            setOrders(remoteOrders);
            setCurrentUser(currentProfile);
          } catch (error) {
            if (active) {
              setNotice(
                `Admin ma’lumotlarini yuklab bo‘lmadi: ${
                  error instanceof Error ? error.message : String(error)
                }`
              );
            }
          }
        } else {
          setUsers([]);
          setOrders([]);
        }
      } catch (error) {
        if (active) {
          setCurrentUser(null);
          setAuthReady(true);
          setNotice(
            `Profil ma’lumotini yuklab bo‘lmadi: ${
              error instanceof Error ? error.message : String(error)
            }`
          );
        }
      }
    };

    void loadAccountData();
    return () => {
      active = false;
    };
  }, [authUser]);

  useEffect(() => {
    if (!supabase || currentUser?.role !== "admin") return undefined;
    let active = true;
    const refreshAdminData = async () => {
      try {
        const [remoteUsers, remoteOrders, currentProfile] = await Promise.all([
          fetchProfiles(),
          fetchCloudOrders(),
          fetchProfile(currentUser.id),
        ]);
        if (!active) return;
        setUsers(remoteUsers);
        setOrders(remoteOrders);
        setCurrentUser(currentProfile);
      } catch (error) {
        if (active) {
          setNotice(
            `Admin ma’lumotlari yangilanmadi: ${
              error instanceof Error ? error.message : String(error)
            }`
          );
        }
      }
    };
    const channel = supabase
      .channel(`admin-data-${currentUser.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => void refreshAdminData()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => void refreshAdminData()
      )
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
    else document.documentElement.removeAttribute("data-theme");
    if (theme) {
      const result = writeStoredValue(STORAGE_KEYS.theme, theme);
      if (!result.ok) setNotice(`Mavzu saqlanmadi: ${result.error}`);
    }
  }, [theme]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
    if (!initial.seedProducts) return;
    const result = writeStoredValue(STORAGE_KEYS.products, products);
    if (!result.ok)
      setNotice(`Namunaviy katalog saqlanmadi: ${result.error}`);
  }, [initial]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setCartOpen(false);
      setAccountOpen(false);
      setAdminOpen(false);
      setSelectedProduct(null);
      setCartOpen(false);
      setMobileMenuOpen(false);
      if (window.location.hash === "#cart") {
        window.history.replaceState(null, "", window.location.pathname);
      }
      if (window.location.hash === "#admin") {
        window.history.replaceState(null, "", window.location.pathname);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    const syncAdminRoute = () => {
      setAdminOpen(window.location.hash === "#admin");
      setCartOpen(window.location.hash === "#cart");
    };
    window.addEventListener("hashchange", syncAdminRoute);
    return () => window.removeEventListener("hashchange", syncAdminRoute);
  }, []);

  useEffect(() => {
    const syncStoredData = (event) => {
      if (isSupabaseConfigured) return;
      if (!event.key) return;
      let value = null;
      try {
        value = event.newValue ? JSON.parse(event.newValue) : null;
      } catch {
        return;
      }

      if (event.key === STORAGE_KEYS.orders && Array.isArray(value)) {
        if (value.length > orderCountRef.current) {
          setNotice(`Yangi buyurtma keldi: ${value.length - orderCountRef.current} ta`);
        }
        orderCountRef.current = value.length;
        setOrders(value);
      } else if (event.key === STORAGE_KEYS.products && Array.isArray(value)) {
        setProducts(normalizeProducts(value));
      } else if (event.key === STORAGE_KEYS.users && Array.isArray(value)) {
        setUsers(value.filter((user) => user && typeof user === "object"));
      } else if (event.key === STORAGE_KEYS.settings && value) {
        setSettings({ ...EMPTY_SETTINGS, ...value });
      } else if (event.key === STORAGE_KEYS.currentUser) {
        setCurrentUser(value);
      }
    };
    window.addEventListener("storage", syncStoredData);
    return () => window.removeEventListener("storage", syncStoredData);
  }, []);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return undefined;

    const channel = new BroadcastChannel("carsol-store-sync");
    catalogChannelRef.current = channel;
    channel.onmessage = (event) => {
      if (isSupabaseConfigured) return;
      const message = event.data;
      if (!message || typeof message !== "object") return;

      if (message.type === "products" && Array.isArray(message.value)) {
        setProducts(normalizeProducts(message.value));
        writeStoredValue(STORAGE_KEYS.products, message.value);
      } else if (message.type === "orders" && Array.isArray(message.value)) {
        setOrders(message.value);
      } else if (message.type === "settings" && message.value) {
        setSettings({ ...EMPTY_SETTINGS, ...message.value });
      } else if (message.type === "users" && Array.isArray(message.value)) {
        setUsers(message.value.filter((user) => user && typeof user === "object"));
      }
    };

    const syncOnFocus = () => {
      if (isSupabaseConfigured) return;
      const savedProducts = readStoredValue(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
      if (Array.isArray(savedProducts.value)) {
        setProducts(normalizeProducts(savedProducts.value));
      }
      const savedOrders = readStoredValue(STORAGE_KEYS.orders, []);
      if (Array.isArray(savedOrders.value)) {
        setOrders(savedOrders.value);
      }
    };
    window.addEventListener("focus", syncOnFocus);

    return () => {
      window.removeEventListener("focus", syncOnFocus);
      channel.close();
      catalogChannelRef.current = null;
    };
  }, []);

  useEffect(() => {
    orderCountRef.current = orders.length;
  }, [orders]);

  useEffect(() => {
    if (
      authReady &&
      window.location.hash === "#admin" &&
      currentUser?.role !== "admin"
    ) {
      window.history.replaceState(null, "", window.location.pathname);
      setAdminOpen(false);
      setNotice("Admin panel uchun admin hisobiga kiring.");
    }
  }, [currentUser, authReady]);

  function persist(key, value, failureLabel = "Ma’lumot saqlanmadi") {
    const result = writeStoredValue(key, value);
    if (!result.ok) {
      setNotice(`${failureLabel}: ${result.error}`);
      return false;
    }
    return true;
  }

  async function saveProducts(nextProducts, successMessage) {
    try {
      if (isSupabaseConfigured) {
        const changedProducts = nextProducts.filter((product) => {
          const previous = products.find((item) => item.id === product.id);
          return !previous || JSON.stringify(previous) !== JSON.stringify(product);
        });
        await saveCloudProducts(changedProducts);
      } else if (!persist(STORAGE_KEYS.products, nextProducts, "Katalog saqlanmadi")) {
        return false;
      }
      setProducts(nextProducts);
      if (!isSupabaseConfigured) {
        catalogChannelRef.current?.postMessage({
          type: "products",
          value: nextProducts,
        });
      }
      if (successMessage) setNotice(successMessage);
      return true;
    } catch (error) {
      setNotice(
        `Katalog saqlanmadi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      return false;
    }
  }

  function saveCart(nextCart) {
    if (!persist(STORAGE_KEYS.cart, nextCart, "Savatcha saqlanmadi"))
      return false;
    setCart(nextCart);
    return true;
  }

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, entry]) => entry.qty > 0)
        .map(([id, entry]) => {
          const product = products.find((item) => item.id === id);
          return {
            id,
            name: product?.name || entry.name || "Mahsulot",
            price: product ? Number(product.price) || 0 : entry.price,
            qty: entry.qty,
          };
        }),
    [cart, products]
  );

  const visibleProducts = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesCategory = filter === "all" || product.cat === filter;
      const matchesQuery =
        !needle ||
        `${product.name} ${product.desc} ${product.code}`
          .toLocaleLowerCase()
          .includes(needle);
      return matchesCategory && matchesQuery;
    });
  }, [filter, products, query]);

  function addToCart(product) {
    if (!isAvailable(product)) {
      setNotice("Mahsulot hozir mavjud emas.");
      return;
    }
    const currentQuantity = cart[product.id]?.qty || 0;
    if (currentQuantity >= product.qty) {
      setNotice("Omborda bundan ko‘p mahsulot yo‘q.");
      return;
    }
    const next = {
      ...cart,
      [product.id]: {
        qty: currentQuantity + 1,
        name: product.name,
        price: product.price,
      },
    };
    if (saveCart(next)) setNotice(`${product.name} savatchaga qo‘shildi ✓`);
  }

  function changeCartQuantity(id, delta) {
    const current = cart[id];
    if (!current) return;
    const product = products.find((item) => item.id === id);
    const nextQuantity = current.qty + delta;
    if (delta > 0 && product && nextQuantity > product.qty) {
      setNotice("Omborda bundan ko‘p mahsulot yo‘q.");
      return;
    }
    const next = { ...cart };
    if (nextQuantity <= 0) delete next[id];
    else next[id] = { ...current, qty: nextQuantity };
    saveCart(next);
  }

  function openCart() {
    setOrderForm({
      name: currentUser?.name || "",
      phone: currentUser?.phone || "",
      address: currentUser?.address || "",
    });
    window.location.hash = "cart";
    setCartOpen(true);
  }

  function changeOrderForm(key, value) {
    setOrderForm((previous) => ({ ...previous, [key]: value }));
  }

  async function handleOrderSubmit(event) {
    event.preventDefault();
    if (!cartItems.length) {
      setNotice("Savatcha hozircha bo‘sh.");
      return;
    }
    const name = orderForm.name.trim();
    const phone = orderForm.phone.trim();
    if (name.length < 2 || phone.replace(/\D/g, "").length < 7) {
      setNotice("Ism va to‘g‘ri telefon raqamini kiriting.");
      return;
    }
    if (orderSubmittingRef.current) return;
    orderSubmittingRef.current = true;
    const orderWindow = window.open("about:blank", "_blank");
    if (orderWindow) orderWindow.opener = null;

    try {
      const order = {
        id: createProductId(orders),
        no: uniqueOrderNumber(orders),
        items: cartItems.map((item) => ({ ...item })),
        total: cartItems.reduce(
          (sum, item) => sum + item.price * item.qty,
          0
        ),
        name,
        phone,
        address: orderForm.address.trim(),
        status: "Yangi",
        ts: Date.now(),
      };
      if (isSupabaseConfigured) {
        await insertOrder(order);
      } else {
        const nextOrders = [...orders, order];
        if (!persist(STORAGE_KEYS.orders, nextOrders, "Buyurtma saqlanmadi")) {
          orderWindow?.close();
          return;
        }
        setOrders(nextOrders);
      }
      let cartCleared = saveCart({});
      if (!cartCleared) {
        try {
          window.localStorage.removeItem(STORAGE_KEYS.cart);
          setCart({});
          cartCleared = true;
        } catch {
          setCart({});
        }
      }

      const text = encodeURIComponent(orderMessage(order));
      const submitter = event.nativeEvent.submitter;
      const kind = submitter?.dataset.orderKind || "wa";
      const waPhone = String(settings.wa || settings.phone || "").replace(
        /\D/g,
        ""
      );
      const telegram = String(settings.tg || "").replace(/^@/, "");
      const url =
        kind === "wa"
          ? `https://wa.me/${waPhone}?text=${text}`
          : telegram
          ? `https://t.me/${encodeURIComponent(telegram)}?text=${text}`
          : `https://t.me/share/url?url=%20&text=${text}`;
      if (orderWindow) orderWindow.location.href = url;
      else window.location.assign(url);
      setCartOpen(false);
      setNotice(
        cartCleared
          ? `Buyurtma ${order.no} saqlandi ✓`
          : `Buyurtma ${order.no} saqlandi, lekin savatchani localStorage’dan tozalab bo‘lmadi.`
      );
    } catch (error) {
      orderWindow?.close();
      setNotice(
        `Buyurtma bajarilmadi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    } finally {
      orderSubmittingRef.current = false;
    }
  }

  function openAdmin() {
    if (currentUser?.role !== "admin") {
      setNotice("Admin panel uchun admin hisobiga kiring.");
      return;
    }
    setAdminTab("dash");
    window.location.hash = "admin";
    setAdminOpen(true);
  }

  function startProductDraft() {
    if (products.length) {
      const source = products[0];
      setDraft({
        ...JSON.parse(JSON.stringify(source)),
        id: createProductId(products),
        code: createProductCode(products),
        name: `${source.name} (nusxa)`,
        ts: Date.now(),
      });
    } else {
      setDraft({
        id: createProductId(products),
        code: createProductCode(products),
        name: "",
        cat: "care",
        emoji: "📦",
        desc: "",
        price: 0,
        oldPrice: 0,
        qty: 0,
        stock: true,
        img: "",
        ts: Date.now(),
      });
    }
    setEditingId(null);
    setAdminTab("prods");
  }

  function editProduct(product) {
    setDraft(JSON.parse(JSON.stringify(product)));
    setEditingId(product.id);
  }

  function changeDraft(key, value) {
    setDraft((previous) => (previous ? { ...previous, [key]: value } : previous));
  }

  function setDraftImage(file) {
    if (!file.type.startsWith("image/")) {
      setNotice("Rasm faylini tanlang.");
      return;
    }
    if (file.size > 1024 * 1024) {
      setNotice("Rasm 1 MB’dan kichik bo‘lishi kerak.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string")
        setDraft((previous) =>
          previous ? { ...previous, img: reader.result } : previous
        );
    };
    reader.onerror = () => setNotice("Rasmni o‘qib bo‘lmadi.");
    reader.readAsDataURL(file);
  }

  function cancelProductDraft() {
    setDraft(null);
    setEditingId(null);
    setNotice("O‘zgarishlar bekor qilindi.");
  }

  async function saveProductDraft() {
    if (!draft) return;
    const name = draft.name.trim();
    const code = draft.code.trim().toUpperCase();
    if (!name) {
      setNotice("Mahsulot nomini kiriting.");
      return;
    }
    if (!code) {
      setNotice("Mahsulot kodini kiriting.");
      return;
    }
    const duplicateCode = products.some(
      (product) =>
        product.id !== editingId && product.code.toLowerCase() === code.toLowerCase()
    );
    if (duplicateCode) {
      setNotice("Bu mahsulot kodi avval ishlatilgan. Boshqa kod kiriting.");
      return;
    }

    const savedProduct = {
      ...draft,
      name,
      code,
      cat: draft.cat === "paint" ? "paint" : "care",
      price: Math.max(0, Number(draft.price) || 0),
      oldPrice: Math.max(0, Number(draft.oldPrice) || 0),
      qty: Math.max(0, Number(draft.qty) || 0),
      stock: Boolean(draft.stock),
      desc: draft.desc.trim(),
      emoji: draft.emoji.trim() || "📦",
      ts: Date.now(),
    };
    const nextProducts = editingId
      ? products.map((product) =>
          product.id === editingId ? savedProduct : product
        )
      : [savedProduct, ...products];
    if (
      await saveProducts(
        nextProducts,
        editingId ? "Mahsulot yangilandi ✓" : "Yangi mahsulot katalogga qo‘shildi ✓"
      )
    ) {
      setDraft(null);
      setEditingId(null);
    }
  }

  async function deleteProduct(id) {
    const product = products.find((item) => item.id === id);
    if (!product || !window.confirm(`“${product.name}” mahsuloti o‘chirilsinmi?`))
      return;
    const nextProducts = products.filter((item) => item.id !== id);
    if (isSupabaseConfigured) {
      try {
        await removeProduct(id);
        setProducts(nextProducts);
        setNotice("Mahsulot katalogdan o‘chirildi.");
      } catch (error) {
        setNotice(
          `Mahsulot o‘chirilmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
        return;
      }
    } else {
      await saveProducts(nextProducts, "Mahsulot katalogdan o‘chirildi.");
    }
    if (editingId === id) {
      setDraft(null);
      setEditingId(null);
    }
  }

  async function changeOrderStatus(id, status) {
    if (status === "Bekor qilindi") {
      const order = orders.find((item) => item.id === id);
      if (!order || !window.confirm(`${order.no} zakazi bekor qilinib, ro‘yxatdan o‘chirilsinmi?`))
        return;
      const nextOrders = orders.filter((item) => item.id !== id);
      if (isSupabaseConfigured) {
        try {
          await removeOrder(id);
          setOrders(nextOrders);
          setNotice("Zakaz bekor qilindi va admin paneldan o‘chirildi.");
        } catch (error) {
          setNotice(
            `Zakaz bekor qilinmadi: ${
              error instanceof Error ? error.message : String(error)
            }`
          );
        }
      } else if (persist(STORAGE_KEYS.orders, nextOrders, "Zakaz bekor qilinmadi")) {
        setOrders(nextOrders);
        setNotice("Zakaz bekor qilindi va admin paneldan o‘chirildi.");
      }
      return;
    }
    const nextOrders = orders.map((order) =>
      order.id === id ? { ...order, status } : order
    );
    if (isSupabaseConfigured) {
      try {
        await updateOrder(id, { status });
        setOrders(nextOrders);
        setNotice(`Buyurtma holati: ${status}`);
      } catch (error) {
        setNotice(
          `Buyurtma holati saqlanmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
    } else if (persist(STORAGE_KEYS.orders, nextOrders, "Buyurtma holati saqlanmadi")) {
      setOrders(nextOrders);
      setNotice(`Buyurtma holati: ${status}`);
    }
  }

  async function deleteOrder(id) {
    const order = orders.find((item) => item.id === id);
    if (!order || !window.confirm(`${order.no} buyurtmasi o‘chirilsinmi?`))
      return;
    const nextOrders = orders.filter((item) => item.id !== id);
    if (isSupabaseConfigured) {
      try {
        await removeOrder(id);
        setOrders(nextOrders);
        setNotice("Buyurtma o‘chirildi.");
      } catch (error) {
        setNotice(
          `Buyurtma o‘chirilmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
    } else if (persist(STORAGE_KEYS.orders, nextOrders, "Buyurtma o‘chirilmadi")) {
      setOrders(nextOrders);
      setNotice("Buyurtma o‘chirildi.");
    }
  }

  async function adjustStock(id, difference) {
    if (!Number.isFinite(difference) || difference === 0) return;
    const nextProducts = products.map((product) =>
      product.id === id
        ? { ...product, qty: Math.max(0, product.qty + difference) }
        : product
    );
    await saveProducts(nextProducts, "Ombor yangilandi ✓");
  }

  async function saveSettings(nextSettings) {
    const updated = { ...EMPTY_SETTINGS, ...nextSettings };
    try {
      if (isSupabaseConfigured) {
        await saveCloudSettings(updated);
      } else if (!persist(STORAGE_KEYS.settings, updated, "Sozlamalar saqlanmadi")) {
        return;
      }
      setSettings(updated);
      setNotice("Sozlamalar saqlandi ✓");
    } catch (error) {
      setNotice(
        `Sozlamalar saqlanmadi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  async function register(form) {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = String(form.email || "").trim().toLowerCase();
    if (name.length < 2) {
      setNotice("Ismingizni kiriting.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 7) {
      setNotice("Telefon raqamini tekshiring.");
      return;
    }
    if (form.password.length < 6) {
      setNotice("Parol kamida 6 belgidan iborat bo‘lishi kerak.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNotice("Email manzilini to‘g‘ri kiriting.");
      return;
    }
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: form.password,
          options: { data: { name, phone } },
        });
        if (error) {
          if (error.status === 429 || /rate limit|too many/i.test(error.message)) {
            setNotice("Juda ko‘p email yuborildi. Bir necha daqiqadan keyin urinib ko‘ring.");
          } else {
            setNotice(`Hisob yaratilmadi: ${error.message}`);
          }
          return;
        }
        if (data.session?.user) {
          setAuthUser(data.session.user);
        } else {
          const { data: loginData, error: loginError } =
            await supabase.auth.signInWithPassword({
              email,
              password: form.password,
            });
          if (loginError) {
            setNotice(
              `Hisob yaratildi, lekin kirish bajarilmadi: ${loginError.message}`
            );
            return;
          }
          if (loginData.user) setAuthUser(loginData.user);
        }
        setAccountOpen(false);
        setNotice("Hisob yaratildi va tizimga kirdingiz ✓");
        return;
      } catch (error) {
        setNotice(
          `Hisob yaratilmadi: ${
            error instanceof Error ? error.message : "Supabase bilan bog‘lanib bo‘lmadi."
          }`
        );
        return;
      }
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (
      users.some(
        (user) =>
          String(user.email || "").trim().toLowerCase() === email ||
          (
            user.phone?.replace(/\D/g, "") === phoneDigits &&
            String(user.name || "").trim().toLowerCase() === name.toLowerCase()
          )
      )
    ) {
      setNotice("Bu email, ism yoki telefon bilan hisob avval yaratilgan.");
      return;
    }

    try {
      const user = {
        id: createProductId(users),
        name,
        email,
        phone,
        address: "",
        passwordHash: await hashPassword(form.password),
        role: users.length === 0 ? "admin" : "user",
      };
      const nextUsers = [...users, user];
      if (!persist(STORAGE_KEYS.users, nextUsers, "Hisob saqlanmadi")) return;
      setUsers(nextUsers);
      const session = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
      };
      if (!persist(STORAGE_KEYS.currentUser, session, "Seans saqlanmadi"))
        return;
      setCurrentUser(session);
      setAccountOpen(false);
      setNotice(
        user.role === "admin"
          ? "Demo rejimida birinchi hisob admin bo‘ldi ✓"
          : "Hisob yaratildi ✓"
      );
    } catch (error) {
      setNotice(
        `Hisob yaratilmadi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  async function login(form) {
    if (!isSupabaseConfigured) {
      const email = String(form.email || "").trim().toLowerCase();
      if (
        email === "abdulloh@carsol.uz" &&
        form.password === "abdulloh200111"
      ) {
        const owner = users.find(
          (user) =>
            String(user.email || "").trim().toLowerCase() === "abdulloh@carsol.uz"
        ) || {
          id: "carsol-owner-abdulloh",
          name: "Abdulloh",
          email: "abdulloh@carsol.uz",
          phone: "903277150",
          role: "admin",
          is_primary: true,
        };
        const session = {
          id: owner.id,
          name: owner.name,
          email: owner.email || "",
          phone: owner.phone,
          address: owner.address || "",
          role: "admin",
        };
        if (!persist(STORAGE_KEYS.currentUser, session, "Seans saqlanmadi")) return;
        setCurrentUser(session);
        setAccountOpen(false);
        setNotice("Admin panelga muvaffaqiyatli kirdingiz ✓");
        return;
      }
    }
    if (isSupabaseConfigured) {
      const email = String(form.email || "").trim().toLowerCase();
      if (!email || !form.password) {
        setNotice("Email va parolni kiriting.");
        return;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: form.password,
      });
      if (error) {
        setNotice(`Kirish bajarilmadi: ${error.message}`);
        return;
      }
      if (data.user) setAuthUser(data.user);
      setAccountOpen(false);
      setNotice("Muvaffaqiyatli kirdingiz ✓");
      return;
    }
    const email = String(form.email || "").trim().toLowerCase();
    if (!email) {
      setNotice("Email manzilini kiriting.");
      return;
    }
    const user = users.find(
      (item) =>
        String(item.email || "").trim().toLowerCase() === email
    );
    if (!user) {
      setNotice("Email yoki parol noto‘g‘ri.");
      return;
    }
    let matches = user.password === form.password;
    if (!matches && user.passwordHash) {
      try {
        matches = (await hashPassword(form.password)) === user.passwordHash;
      } catch (error) {
        setNotice(
          `Kirish bajarilmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
        return;
      }
    }
    if (!matches) {
      setNotice("Email yoki parol noto‘g‘ri.");
      return;
    }
    const session = {
      id: user.id,
      name: user.name || user.n || "Mijoz",
      email: user.email || "",
      phone: user.phone || user.p || "",
      address: user.address || user.a || "",
      role: user.role === "admin" ? "admin" : "user",
    };
    if (!persist(STORAGE_KEYS.currentUser, session, "Seans saqlanmadi")) return;
    setCurrentUser(session);
    setAccountOpen(false);
    setNotice("Muvaffaqiyatli kirdingiz ✓");
  }

  async function saveProfile(changes) {
    if (!currentUser) return;
    if (!changes.name || changes.name.length < 2) {
      setNotice("Ism familiya kamida 2 belgidan iborat bo‘lsin.");
      return;
    }
    if (!changes.phone || changes.phone.replace(/\D/g, "").length < 7) {
      setNotice("To‘g‘ri telefon raqamini kiriting.");
      return;
    }

    if (isSupabaseConfigured) {
      try {
        await updateProfile(currentUser.id, changes);
        const refreshed = await fetchProfile(currentUser.id);
        setCurrentUser(refreshed);
        setNotice("Profil sozlamalari saqlandi ✓");
      } catch (error) {
        setNotice(
          `Profil saqlanmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
      return;
    }

    const nextUser = { ...currentUser, ...changes };
    const nextUsers = users.map((user) =>
      user.id === nextUser.id ? { ...user, ...changes } : user
    );
    if (!persist(STORAGE_KEYS.users, nextUsers, "Profil saqlanmadi")) return;
    if (!persist(STORAGE_KEYS.currentUser, nextUser, "Profil saqlanmadi")) return;
    setUsers(nextUsers);
    setCurrentUser(nextUser);
    setNotice("Profil sozlamalari saqlandi ✓");
  }

  async function signOut() {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setNotice(`Hisobdan chiqib bo‘lmadi: ${error.message}`);
        return;
      }
      setAccountOpen(false);
      setNotice("Hisobdan chiqdingiz.");
      return;
    }
    if (!persist(STORAGE_KEYS.currentUser, null, "Hisobdan chiqib bo‘lmadi"))
      return;
    setCurrentUser(null);
    setAccountOpen(false);
    setNotice("Hisobdan chiqdingiz.");
  }

  async function changePassword(password) {
    if (!supabase || !authUser) {
      setNotice("Parolni almashtirish uchun hisobga kiring.");
      return false;
    }

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setNotice(`Parolni almashtirib bo‘lmadi: ${error.message}`);
        return false;
      }
      setNotice("Parol muvaffaqiyatli almashtirildi ✓");
      return true;
    } catch (error) {
      setNotice(
        `Parolni almashtirib bo‘lmadi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      return false;
    }
  }

  async function promoteUser(id) {
    if (currentUser?.role !== "admin") return;
    if (isSupabaseConfigured) {
      try {
        await updateProfileRole(id, "admin");
        setUsers((previous) =>
          previous.map((user) =>
            user.id === id ? { ...user, role: "admin" } : user
          )
        );
        setNotice("Foydalanuvchiga admin huquqi berildi ✓");
      } catch (error) {
        setNotice(
          `Admin huquqi berilmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
      return;
    }
    const nextUsers = users.map((user) =>
      user.id === id ? { ...user, role: "admin" } : user
    );
    if (persist(STORAGE_KEYS.users, nextUsers, "Admin huquqi saqlanmadi")) {
      setUsers(nextUsers);
      setNotice("Foydalanuvchiga admin huquqi berildi ✓");
    }
  }

  async function deleteAdmin(id) {
    if (currentUser?.role !== "admin") return;
    const admin = users.find((user) => user.id === id);
    if (!admin) return;
    if (isSupabaseConfigured && admin.is_primary) {
      setNotice("Asosiy admin hisobini o‘chirib bo‘lmaydi.");
      return;
    }
    if (admin.id === currentUser.id) {
      setNotice("O‘z hisobingizni adminlar ro‘yxatidan o‘chirib bo‘lmaydi.");
      return;
    }
    if (!window.confirm(`${admin.name} admin hisobini o‘chirmoqchimisiz?`)) return;
    if (isSupabaseConfigured) {
      try {
        await updateProfileRole(id, "user");
        setUsers((previous) =>
          previous.map((user) =>
            user.id === id ? { ...user, role: "user" } : user
          )
        );
        setNotice("Admin huquqi olib tashlandi ✓");
      } catch (error) {
        setNotice(
          `Admin huquqi olib tashlanmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
      return;
    }
    const nextUsers = users.filter((user) => user.id !== id);
    if (persist(STORAGE_KEYS.users, nextUsers, "Admin o‘chirilmadi")) {
      setUsers(nextUsers);
      setNotice("Admin hisob o‘chirildi ✓");
    }
  }

  async function createAdmin(form) {
    if (currentUser?.role !== "admin") return;
    const name = form.name.trim();
    const phone = form.phone.trim();
    if (isSupabaseConfigured) {
      const email = String(form.email || "").trim().toLowerCase();
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setNotice("Admin ismi va to‘g‘ri email manzilini kiriting.");
        return;
      }
      const { error } = await supabase.functions.invoke("invite-admin", {
        body: { name, email, phone },
      });
      if (error) {
        setNotice(`Admin taklif qilinmadi: ${error.message}`);
        return;
      }
      try {
        setUsers(await fetchProfiles());
        setNotice("Admin taklifi emailga yuborildi ✓");
      } catch (error) {
        setNotice(
          `Taklif yuborildi, ro‘yxat yangilanmadi: ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
      return;
    }
    const email = String(form.email || "").trim().toLowerCase();
    if (
      name.length < 2 ||
      phone.replace(/\D/g, "").length < 7 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setNotice("Admin ismi, telefon va emailini to‘g‘ri kiriting.");
      return;
    }
    if (form.password.length < 6) {
      setNotice("Admin paroli kamida 6 belgidan iborat bo‘lsin.");
      return;
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (
      users.some(
        (user) =>
          String(user.email || "").trim().toLowerCase() === email ||
          (
            String(user.name || "").trim().toLowerCase() === name.toLowerCase() &&
            String(user.phone || "").replace(/\D/g, "") === phoneDigits
          )
      )
    ) {
      setNotice("Bu email, ism yoki telefon bilan hisob mavjud.");
      return;
    }
    try {
      const admin = {
        id: createProductId(users),
        name,
        email,
        phone,
        address: "",
        passwordHash: await hashPassword(form.password),
        role: "admin",
      };
      const nextUsers = [...users, admin];
      if (!persist(STORAGE_KEYS.users, nextUsers, "Yangi admin saqlanmadi")) return;
      setUsers(nextUsers);
      setNotice("Yangi admin hisob yaratildi ✓");
    } catch (error) {
      setNotice(
        `Admin hisob yaratilmadi: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  function exportOrders() {
    const rows = [
      ["Raqam", "Sana", "Mijoz", "Telefon", "Manzil", "Mahsulotlar", "Summa", "Holat"],
      ...orders.map((order) => [
        order.no,
        new Date(order.ts).toLocaleString("ru-RU"),
        order.name,
        order.phone,
        order.address,
        order.items.map((item) => `${item.name} x${item.qty}`).join("; "),
        order.total,
        order.status,
      ]),
    ];
    const csv = `\ufeff${rows
      .map((row) =>
        row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n")}`;
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "carsol-hisobot.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const newOrderCount = orders.filter(
    (order) => (order.status || "Yangi") === "Yangi"
  ).length;
  const phoneDigits = String(settings.phone || "").replace(/\D/g, "");
  const mapUrl = /^https:\/\/\S+$/i.test(settings.maps || "")
    ? settings.maps
    : "https://maps.google.com/?q=Sergeli+avto+bozor+Toshkent";
  const instagram = String(settings.ig || "").replace(/^@/, "");
  const telegram = String(settings.tg || "").replace(/^@/, "");

  if (cartOpen) {
    return (
      <CartModal
        open
        language={language}
        onClose={() => {
          window.history.replaceState(null, "", window.location.pathname);
          setCartOpen(false);
        }}
        items={cartItems}
        orderForm={orderForm}
        onFormChange={changeOrderForm}
        onQuantityChange={changeCartQuantity}
        onSubmit={handleOrderSubmit}
      />
    );
  }

  if (adminOpen) {
    if (currentUser?.role !== "admin") {
      // Keep the public site visible; the hash is cleared by the close effect below.
    } else {
      return (
        <div className="admin-route">
          <AdminPanel
            open
            onClose={() => {
              window.history.replaceState(null, "", window.location.pathname);
              setAdminOpen(false);
            }}
            tab={adminTab}
            onTabChange={setAdminTab}
            products={products}
            orders={orders}
            users={users}
            settings={settings}
            draft={draft}
            editing={Boolean(editingId)}
            onAddProduct={startProductDraft}
            onEditProduct={editProduct}
            onDeleteProduct={deleteProduct}
            onDraftChange={changeDraft}
            onImage={setDraftImage}
            onSaveProduct={saveProductDraft}
            onCancelProduct={cancelProductDraft}
            onOrderStatus={changeOrderStatus}
            onDeleteOrder={deleteOrder}
            onStockAdjust={adjustStock}
            onSaveSettings={saveSettings}
            onExport={exportOrders}
            onPromoteUser={promoteUser}
            onCreateAdmin={createAdmin}
            onDeleteAdmin={deleteAdmin}
            cloudMode={isSupabaseConfigured}
            theme={theme}
            onThemeToggle={() =>
              setTheme((previous) => {
                const isDark = previous
                  ? previous === "dark"
                  : window.matchMedia("(prefers-color-scheme: dark)").matches;
                return isDark ? "light" : "dark";
              })
            }
          />
        </div>
      );
    }
  }

  return (
    <>
      <header>
        <div className="container nav">
          <a className="logo" href="#">
            CARSOL<span>.</span>AUTO
          </a>
          <nav
            id="site-nav"
            className={mobileMenuOpen ? "mobile-open" : ""}
            aria-label="Asosiy menyu"
          >
            <a href="#" onClick={() => setMobileMenuOpen(false)}>
              {t("home")}
            </a>
            <a href="#categories" onClick={() => setMobileMenuOpen(false)}>
              {t("categories")}
            </a>
            <a href="#products" onClick={() => setMobileMenuOpen(false)}>
              {t("products")}
            </a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)}>
              {t("contact")}
            </a>
            <div className="mobile-preferences" aria-label="Sayt sozlamalari">
              <span>{language === "en" ? "Text size" : language === "ru" ? "Размер текста" : "Yozuv o‘lchami"}</span>
              <div className="text-size-controls">
                <button
                  className="ib text-size-button"
                  type="button"
                  disabled={textScale === 1}
                  aria-label={
                    language === "en"
                      ? "Decrease text size"
                      : language === "ru"
                        ? "Уменьшить текст"
                        : "Yozuvni kichraytirish"
                  }
                  onClick={() =>
                    setTextScale((value) => (value === 1.3 ? 1.15 : 1))
                  }
                >
                  −
                </button>
                <span className="text-size-label" aria-hidden="true">A</span>
                <button
                  className="ib text-size-button"
                  type="button"
                  disabled={textScale === 1.3}
                  aria-label={
                    language === "en"
                      ? "Increase text size"
                      : language === "ru"
                        ? "Увеличить текст"
                        : "Yozuvni kattalashtirish"
                  }
                  onClick={() =>
                    setTextScale((value) => (value === 1 ? 1.15 : 1.3))
                  }
                >
                  +
                </button>
              </div>
            </div>
          </nav>
          <button
            className="mobile-menu"
            type="button"
            aria-label={mobileMenuOpen ? t("closeMenu") : t("openMenu")}
            aria-controls="site-nav"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? "×" : "☰"}
          </button>
          <div className="hact">
            <div className="language-picker" aria-label="Til / Language / Язык">
              {[
                ["uz", "UZ"],
                ["en", "EN"],
                ["ru", "RU"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={language === value ? "active" : ""}
                  aria-pressed={language === value}
                  onClick={() => setLanguage(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="text-size-controls">
              <button
                className="ib text-size-button"
                type="button"
                aria-label={
                  language === "en"
                    ? "Decrease text size"
                    : language === "ru"
                      ? "Уменьшить текст"
                      : "Yozuvni kichraytirish"
                }
                title={
                  language === "en"
                    ? "Decrease text size"
                    : language === "ru"
                      ? "Уменьшить текст"
                      : "Yozuvni kichraytirish"
                }
                disabled={textScale === 1}
                onClick={() =>
                  setTextScale((value) => (value === 1.3 ? 1.15 : 1))
                }
              >
                −
              </button>
              <span className="text-size-label" aria-hidden="true">A</span>
              <button
                className="ib text-size-button"
                type="button"
                aria-label={
                  language === "en"
                    ? "Increase text size"
                    : language === "ru"
                      ? "Увеличить текст"
                      : "Yozuvni kattalashtirish"
                }
                title={
                  language === "en"
                    ? "Increase text size"
                    : language === "ru"
                      ? "Увеличить текст"
                      : "Yozuvni kattalashtirish"
                }
                disabled={textScale === 1.3}
                onClick={() =>
                  setTextScale((value) => (value === 1 ? 1.15 : 1.3))
                }
              >
                +
              </button>
            </div>
            <button
              className="ib account-button"
              type="button"
              onClick={() => setAccountOpen(true)}
            >
              👤 {currentUser ? currentUser.name.split(" ")[0] : t("login")}
            </button>
            {currentUser?.role === "admin" && (
              <button
                className="ib"
                type="button"
                onClick={openAdmin}
                aria-label="Admin panel"
              >
                ⚙️ Admin
                {newOrderCount > 0 && (
                  <span
                    className="admin-order-badge"
                    aria-label={`${newOrderCount} ta yangi buyurtma`}
                  >
                    {newOrderCount}
                  </span>
                )}
              </button>
            )}
            <button
              className="ib"
              id="themeBtn"
              type="button"
              aria-label="Rang mavzusini almashtirish"
              onClick={() =>
                setTheme((previous) => {
                  const isDark = previous
                    ? previous === "dark"
                    : window.matchMedia("(prefers-color-scheme: dark)").matches;
                  return isDark ? "light" : "dark";
                })
              }
            >
              🌓
            </button>
            <button
              className="ib gold"
              id="cartBtn"
              type="button"
              onClick={openCart}
            >
              🛒 <span id="count">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container">
            <div>
              <div className="tag">PREMIUM AUTO STORE</div>
              <h1>
                {language === "en"
                  ? "QUALITY "
                  : language === "ru"
                    ? "КАЧЕСТВО "
                    : "AVTO DUNYOSIDA "}
                  <span>{settings.slogan || (language === "en" ? "QUALITY MATTERS." : language === "ru" ? "КАЧЕСТВО ВАЖНО." : "SIFAT MUHIM.")}</span>
              </h1>
              <p>
                {settings.heroText ||
                  (language === "en"
                    ? "Car cosmetics, car paint and vehicle care products. All essential products in one place — Sergeli auto market."
                    : language === "ru"
                      ? "Автокосметика, автокраска и товары для ухода за автомобилем. Все необходимые товары в одном месте — автобазар Сергели."
                      : "Avtokosmetika, avtokraska va avtomobil parvarishi mahsulotlari. Barcha kerakli mahsulotlar bir joyda — Sergeli avto bozorda.")}
              </p>
              <a href="#products" className="btn">
                {t("catalog")} →
              </a>
            </div>
            <svg
              className="car"
              viewBox="0 0 400 170"
              fill="none"
              stroke="#d6ad62"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 120h30M350 120h30M50 120c0-30 10-40 40-46l50-30c10-6 22-8 34-8h60c18 0 30 6 42 18l36 30c20 4 38 10 38 36" />
              <path d="M140 44l-18 32M200 36v40M130 76h200" />
              <circle cx="110" cy="124" r="26" />
              <circle cx="110" cy="124" r="10" />
              <circle cx="300" cy="124" r="26" />
              <circle cx="300" cy="124" r="10" />
              <path d="M20 150h360" strokeDasharray="4 10" opacity=".4" />
            </svg>
          </div>
        </section>

        <div className="stats">
          <div className="stat">
            <b>🧴</b>
            <small>Avtokosmetika</small>
          </div>
          <div className="stat">
            <b>🎨</b>
            <small>Avtokraska</small>
          </div>
          <div className="stat">
            <b>🚛</b>
            <small>Yetkazib berish</small>
          </div>
          <div className="stat">
            <b>📍</b>
            <small>Sergeli, D-12</small>
          </div>
        </div>

        <section id="categories">
          <div className="container">
            <div className="st">
              <small>{t("categoriesSmall")}</small>
              <h2>{t("categoryTitle")}</h2>
              <p>{t("categoryIntro")}</p>
            </div>
            <div className="cats">
              <a
                className="cat"
                href="#products"
                onClick={() => setFilter("care")}
              >
                <span className="big">🧴</span>
                <div>
                  <h3>{t("care")}</h3>
                  <p>{language === "en" ? "Care and cleaning products" : language === "ru" ? "Средства ухода и очистки" : "Parvarish va tozalash mahsulotlari"} →</p>
                </div>
              </a>
              <a
                className="cat"
                href="#products"
                onClick={() => setFilter("paint")}
              >
                <span className="big">🎨</span>
                <div>
                  <h3>{t("paint")}</h3>
                  <p>{language === "en" ? "Paint and other materials" : language === "ru" ? "Краска и другие материалы" : "Bo‘yoq va boshqa materiallar"} →</p>
                </div>
              </a>
            </div>
          </div>
        </section>

        <section id="products" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="st">
              <small>{t("shopSmall")}</small>
              <h2>{t("popular")}</h2>
              <p>{t("shopIntro")}</p>
            </div>
            <div className="bar">
              <div className="sb">
                <span>⌕</span>
                <input
                  type="search"
                  id="q"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("search")}
                  aria-label={t("search")}
                />
              </div>
              <div className="fl">
                {[
                  ["all", t("all")],
                  ["care", t("care")],
                  ["paint", t("paint")],
                ].map(([value, label]) => (
                  <button
                    className={`fb${filter === value ? " on" : ""}`}
                    type="button"
                    key={value}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid" id="list">
              {visibleProducts.length ? (
                visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    language={language}
                    onAdd={addToCart}
                    onOpen={setSelectedProduct}
                  />
                ))
              ) : (
                <p className="empty">
                  {products.length
                    ? t("noProducts")
                    : t("emptyCatalog")}
                </p>
              )}
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="why">
              <div className="w">
                <b>✅</b>
                <h3>{t("quality")}</h3>
                <p>{t("qualityText")}</p>
              </div>
              <div className="w">
                <b>💬</b>
                <h3>{t("fast")}</h3>
                <p>{t("fastText")}</p>
              </div>
              <div className="w">
                <b>🚛</b>
                <h3>{t("delivery")}</h3>
                <p>{t("deliveryText")}</p>
              </div>
            </div>
          </div>
        </section>

        <section style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="deliv">
              <div>
                <div className="tag" style={{ color: "#d6ad62" }}>
                  DELIVERY SERVICE
                </div>
                <h2>{t("deliveryAvailable")} 🚛</h2>
                <p>{t("deliveryIntro")}</p>
              </div>
              <a href="#contact" className="btn">
                {t("contactUs")} →
              </a>
            </div>
          </div>
        </section>

        <section className="contact" id="contact">
          <div className="container">
            <div className="st">
              <small>CONTACT</small>
              <h2>{t("contactTitle")}</h2>
            </div>
            <div className="cb">
              <div className="ci">
                <h3>CARSOL AUTO</h3>
                <p>
                  📍 <strong>{t("address")}:</strong>
                  <br />
                  {settings.addr || "Toshkent, Sergeli avto bozor D-12"}
                </p>
                <p>
                  📞 <strong>{t("phone")}:</strong>
                  <br />
                  {phoneDigits ? `+${phoneDigits}` : t("soon")}
                </p>
                <p>🚛 <strong>{t("deliveryLabel")}:</strong><br />{t("available")}</p>
                {settings.hours && (
                  <p>
                    🕘 <strong>{t("hours")}:</strong>
                    <br />
                    {settings.hours}
                  </p>
                )}
                {instagram && (
                  <p>
                    📷 <strong>Instagram:</strong>
                    <br />
                    <a
                      href={`https://instagram.com/${encodeURIComponent(instagram)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      @{instagram}
                    </a>
                  </p>
                )}
                {telegram && (
                  <p>
                    ✈️ <strong>Telegram:</strong>
                    <br />@{telegram}
                  </p>
                )}
              </div>
              <div className="ci">
                <h3>{t("shopTitle")}</h3>
                <p>{t("shopText")}</p>
                <a
                  className="btn"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={mapUrl}
                >
                  {t("map")} ↗
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="container">
          © {new Date().getFullYear()} CARSOL AUTO. {t("rights")}
        </div>
      </footer>

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        currentUser={currentUser}
        users={users}
        supabaseEnabled={isSupabaseConfigured}
        onLogin={login}
        onRegister={register}
        onSignOut={signOut}
        onChangePassword={changePassword}
        onSaveProfile={saveProfile}
        onPromote={promoteUser}
        orders={orders}
      />
      <Modal
        id="productDetailM"
        open={Boolean(selectedProduct)}
        title={selectedProduct?.name || "Mahsulot"}
        onClose={() => setSelectedProduct(null)}
      >
        {selectedProduct && (
          <div className="product-detail">
            <div className="product-detail-image">
              {selectedProduct.img ? (
                <img src={selectedProduct.img} alt={selectedProduct.name} />
              ) : (
                <span>{selectedProduct.emoji || "📦"}</span>
              )}
            </div>
            <div className="product-detail-info">
              <span className="product-detail-code">
                {selectedProduct.code}
              </span>
              {selectedProduct.desc && <p>{selectedProduct.desc}</p>}
              <div className="product-detail-price">
                {selectedProduct.price > 0
                  ? formatMoney(selectedProduct.price)
                  : t("askPrice")}
              </div>
              <div className="product-detail-stock">
                {isAvailable(selectedProduct)
                  ? `${t("inStock")} ${selectedProduct.qty}`
                  : t("unavailable")}
              </div>
              <button
                className="btn"
                type="button"
                disabled={!isAvailable(selectedProduct)}
                onClick={() => {
                  addToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
              >
                {t("productDetailAdd")}
              </button>
            </div>
          </div>
        )}
      </Modal>
      <div className={`toast${notice ? " show" : ""}`} role="status" aria-live="polite">
        {notice}
      </div>
    </>
  );
}

