import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "./supabase";
import "./Maktab.css";

export type SchoolPage = {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  content: string;
  image_url: string | null;
  icon: string | null;
  show_in_menu: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string | null;
};

type News = {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
};

type SchoolSettings = {
  school_name: string;
  slogan: string | null;
  about_text: string | null;
  students_count: number;
  teachers_count: number;
  school_image_url: string | null;
  address: string | null;
  legal_address: string | null;
  location_type: string | null;
  building_year: number | null;
  building_condition: string | null;
  renovation_year: number | null;
  renovation_type: string | null;
  classes_count: number | null;
  experience_years: number | null;
  education_language: string | null;
  shifts_count: number | null;
  teachers_highest_category_count: number | null;
  special_classrooms: string | null;
  assembly_hall_condition: string | null;
  sports_hall_condition: string | null;
  library_condition: string | null;
  cafeteria_condition: string | null;
  phone: string | null;
  email: string | null;
  working_hours: string | null;
};

type GalleryImage = {
  id: number;
  image_url: string;
  title: string | null;
  description: string | null;
  created_at: string;
};

type SchoolRoom = {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  created_at: string;
};

type Leadership = {
  id: number;
  full_name: string;
  position: string;
  image_url: string | null;
  phone: string | null;
  description: string | null;
  created_at: string;
};

type Achievement = {
  id: number;
  title: string;
  description: string | null;
  achievement_date: string | null;
  category: string | null;
  image_url: string | null;
  created_at: string;
};

type SchoolEvent = {
  id: number;
  title: string;
  description: string | null;
  event_date: string | null;
  image_url: string | null;
  created_at: string;
};

const staticPageSlugs = new Set([
  "admin",
  "home",
  "about",
  "director",
  "news",
  "events",
  "gallery",
  "achievements",
  "leadership",
  "contact",
  "school",
]);


function getCurrentSlug() {
  if (typeof window === "undefined") return "";
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  if (pathname === "/") return "";
  const rawSlug = pathname.split("/").filter(Boolean).at(-1) ?? "";
  return rawSlug;
}

function App() {
  const [news, setNews] = useState<News[]>([]);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings | null>(null);
  const [heroImage, setHeroImage] = useState("/images.jpg");
  const [loading, setLoading] = useState(true);
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [initialLoaderVisible, setInitialLoaderVisible] = useState(true);
  const [preloadedImageCount, setPreloadedImageCount] = useState(0);
  const [preloadImageTotal, setPreloadImageTotal] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [siteSearch, setSiteSearch] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem("maktab-theme") === "dark"; } catch { return false; }
  });
  const [fontScale, setFontScale] = useState(100);
  const [showNotifications, setShowNotifications] = useState(false);
  const [gallerySlide, setGallerySlide] = useState(0);
  const [galleryAutoplay, setGalleryAutoplay] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSending, setContactSending] = useState(false);
  const [contactFeedback, setContactFeedback] = useState("");
  const [contactWebsite, setContactWebsite] = useState("");

  const [showTop, setShowTop] = useState(false);
  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [selectedNews, setSelectedNews] = useState<News | null>(null);
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>([]);
  const [leadership, setLeadership] = useState<Leadership[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [showAllEvents, setShowAllEvents] = useState(false);
const [, setSchoolRooms] = useState<SchoolRoom[]>([]);  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [schoolPages, setSchoolPages] = useState<SchoolPage[]>([]);
  

  const currentPageSlug = useMemo(() => getCurrentSlug(), []);
  const currentPage = schoolPages.find(
    (page) => page.is_active && page.slug === currentPageSlug,
  );

  const searchResults = useMemo(() => {
    const query = siteSearch.trim().toLocaleLowerCase("uz-UZ");
    if (!query) return [];
    return [
      ...news.filter((item) => `${item.title} ${item.content}`.toLocaleLowerCase("uz-UZ").includes(query))
        .map((item) => ({ title: item.title, detail: "Yangilik", href: "#news" })),
      ...events.filter((item) => `${item.title} ${item.description || ""}`.toLocaleLowerCase("uz-UZ").includes(query))
        .map((item) => ({ title: item.title, detail: "Tadbir", href: "#events" })),
      ...leadership.filter((item) => `${item.full_name} ${item.position}`.toLocaleLowerCase("uz-UZ").includes(query))
        .map((item) => ({ title: item.full_name, detail: item.position, href: "#leadership" })),
      ...achievements.filter((item) => `${item.title} ${item.description || ""}`.toLocaleLowerCase("uz-UZ").includes(query))
        .map((item) => ({ title: item.title, detail: "Yutuq", href: "#achievements" })),
      ...schoolPages.filter((item) => `${item.title} ${item.description || ""} ${item.content}`.toLocaleLowerCase("uz-UZ").includes(query))
        .map((item) => ({ title: item.title, detail: "Sahifa", href: `/${item.slug}` })),
    ].slice(0, 12);
  }, [siteSearch, news, events, leadership, achievements, schoolPages]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((startOffset + daysInMonth) / 7) * 7 }, (_, index) => {
      const dayNumber = index - startOffset + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) return null;
      const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), dayNumber);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;
      return { date, dateKey, events: events.filter((event) => event.event_date?.slice(0, 10) === dateKey) };
    });
  }, [calendarMonth, events]);

  const recentNotifications = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return [
      ...news.filter((item) => new Date(item.created_at).getTime() >= cutoff)
        .map((item) => ({ title: item.title, detail: "Yangi yangilik", date: item.created_at, href: "#news" })),
      ...events.filter((item) => item.event_date && new Date(item.event_date).getTime() >= Date.now())
        .map((item) => ({ title: item.title, detail: "Kelgusi tadbir", date: item.event_date!, href: "#events" })),
    ].sort((x, y) => new Date(y.date).getTime() - new Date(x.date).getTime()).slice(0, 8);
  }, [news, events]);



  useEffect(() => {
    void Promise.allSettled([
      loadNews(),
      loadSchoolSettings(),
      loadGalleryImages(),
      loadRooms(),
      loadLeadership(),
      loadEvents(),
      loadAchievements(),
      loadSchoolPages(),
    ]).then(() => setInitialDataReady(true));

    const elements = document.querySelectorAll(".scroll-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    elements.forEach((element) => observer.observe(element));

    const handleScroll = () => setShowTop(window.scrollY > 500);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);


  // Brauzerning ayrim Developer Tools yorliqlarini faqat to'sqinlik qilish
  // darajasida cheklaydi. Bu haqiqiy xavfsizlik chegarasi hisoblanmaydi.
  useEffect(() => {
    const blockKeys = (event: KeyboardEvent) => {
      const key = event.key.toUpperCase();
      const devToolsShortcut =
        event.key === "F12" ||
        ((event.ctrlKey || event.metaKey) &&
          event.shiftKey &&
          ["I", "J", "C", "K", "E"].includes(key)) ||
        ((event.ctrlKey || event.metaKey) && key === "U") ||
        (event.metaKey && event.altKey && ["I", "J", "C"].includes(key));

      if (devToolsShortcut) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
    };

    const blockContextMenu = (event: MouseEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest("input, textarea, select, [contenteditable='true']"))
      ) {
        return;
      }

      event.preventDefault();
    };

    document.addEventListener("keydown", blockKeys, true);
    document.addEventListener("contextmenu", blockContextMenu, true);

    return () => {
      document.removeEventListener("keydown", blockKeys, true);
      document.removeEventListener("contextmenu", blockContextMenu, true);
    };
  }, []);


 
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedImage(null);
        setSelectedNews(null);
        return;
      }
      if (selectedImage === null) return;
      const images = galleryImages;
      if (!images.length) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelectedImage((current) =>
          current === null || current === images.length - 1 ? 0 : current + 1,
        );
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedImage((current) =>
          current === null || current === 0 ? images.length - 1 : current - 1,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedImage, galleryImages]);

  useEffect(() => {
    const remoteImage = schoolSettings?.school_image_url;
    setHeroImage(remoteImage || "/images.jpg");
  }, [schoolSettings?.school_image_url]);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    try { localStorage.setItem("maktab-theme", darkMode ? "dark" : "light"); } catch { /* storage disabled */ }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.style.setProperty("--accessibility-font-scale", `${fontScale / 100}`);
  }, [fontScale]);

  useEffect(() => {
    if (!galleryAutoplay || galleryImages.length < 2) return;
    const timer = window.setInterval(() => setGallerySlide((index) => (index + 1) % galleryImages.length), 3500);
    return () => window.clearInterval(timer);
  }, [galleryAutoplay, galleryImages.length]);

  async function submitContactMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (contactWebsite.trim()) return;
    if (!contactName.trim() || !contactMessage.trim()) {
      setContactFeedback("Ism va murojaat matnini kiriting.");
      return;
    }
    setContactSending(true);
    setContactFeedback("");
    try {
      const { error } = await supabase.from("school_contact_messages").insert({
        name: contactName.trim().slice(0, 100),
        email: contactEmail.trim().slice(0, 160) || null,
        phone: contactPhone.trim().slice(0, 40) || null,
        message: contactMessage.trim().slice(0, 3000),
      });
      if (error) throw error;
      setContactName("");
      setContactEmail("");
      setContactPhone("");
      setContactMessage("");
      setContactFeedback("Murojaatingiz yuborildi. Rahmat!");
    } catch (error) {
      console.error("Murojaat yuborilmadi:", error);
      setContactFeedback("Murojaat yuborilmadi. Birozdan so‘ng qayta urinib ko‘ring.");
    } finally {
      setContactSending(false);
    }
  }

  useEffect(() => {
    if (!initialDataReady) return;

    const imageUrls = Array.from(new Set([
      heroImage,
      ...news.map((item) => item.image_url),
      ...galleryImages.map((item) => item.image_url),
      ...leadership.map((item) => item.image_url),
      ...achievements.map((item) => item.image_url),
      ...events.map((item) => item.image_url),
      ...schoolPages.map((page) => page.image_url),
    ].filter((url): url is string => Boolean(url))));

    let finished = false;
    let completed = 0;
    setPreloadImageTotal(imageUrls.length);
    setPreloadedImageCount(0);

    const finish = () => {
      if (finished) return;
      finished = true;
      setInitialLoaderVisible(false);
    };

    const timeout = window.setTimeout(finish, 15000);
    if (imageUrls.length === 0) {
      window.clearTimeout(timeout);
      finish();
      return;
    }

    const imageTasks = imageUrls.map((url) => new Promise<void>((resolve) => {
      const image = new Image();
      const settle = () => {
        completed += 1;
        setPreloadedImageCount(completed);
        resolve();
      };
      image.onload = settle;
      image.onerror = settle;
      image.src = url;
      if (image.complete) settle();
    }));

    void Promise.all(imageTasks).then(() => {
      window.clearTimeout(timeout);
      finish();
    });

    return () => window.clearTimeout(timeout);
  }, [initialDataReady, heroImage, news, galleryImages, leadership, achievements, events, schoolPages]);



  async function loadAchievements() {
    const { data, error } = await supabase
      .from("school_achievements")
      .select("id,title,description,achievement_date,category,image_url,created_at")
      .order("achievement_date", { ascending: false, nullsFirst: false });

    if (error) {
      console.error("Yutuqlarni yuklashda xato:", error.message);
      return;
    }

    setAchievements(data || []);
  }

  async function loadEvents() {
    const { data, error } = await supabase
      .from("school_events")
      .select("id,title,description,event_date,image_url,created_at")
      .order("event_date", { ascending: true, nullsFirst: false });

    if (error) {
      console.error("Events error:", error);
      return;
    }

    setEvents(data || []);
  }

  async function loadNews() {
    const { data, error } = await supabase
      .from("news")
      .select("id,title,content,image_url,created_at")
      .order("created_at", { ascending: false })
      .limit(6);

    if (error) {
      console.error(error);
      setLoading(false);
      return;
    }

    setNews(data || []);
    setLoading(false);
  }

  async function loadGalleryImages() {
    const { data, error } = await supabase
      .from("school_gallery")
      .select("id,image_url,title,description,created_at")
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) {
      console.error("Gallery error:", error);
      return;
    }

    setGalleryImages(data || []);
  }

  async function loadRooms() {
    const { data, error } = await supabase
      .from("school_rooms")
      .select("id,name,description,image_url,sort_order,created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Rooms error:", error.message);
      return;
    }

    setSchoolRooms(data || []);
  }

  async function loadLeadership() {
    const { data, error } = await supabase
      .from("school_leadership")
      .select("id,full_name,position,image_url,phone,description,created_at,sort_order")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) {
      console.error("Leadership error:", error);
      return;
    }

    setLeadership(data || []);
  }

  async function loadSchoolSettings() {
    const { data, error } = await supabase
      .from("school_settings")
      .select(
        "school_name,slogan,about_text,students_count,teachers_count,classes_count,experience_years,school_image_url,address,legal_address,location_type,building_year,building_condition,renovation_year,renovation_type,education_language,shifts_count,teachers_highest_category_count,special_classrooms,assembly_hall_condition,sports_hall_condition,library_condition,cafeteria_condition,phone,email,working_hours",
      )
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("School settings error:", error);
      return;
    }

    setSchoolSettings(data);
  }

  async function loadSchoolPages() {
    const { data, error } = await supabase
      .from("school_pages")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("School pages error:", error.message);
      return;
    }

    setSchoolPages(data || []);
  }

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }



  
  // CMS orqali yaratilgan dinamik sahifani ko'rsatish
  if (currentPage && !staticPageSlugs.has(currentPageSlug)) {
    return (
      <>
      <div className="site">
        <header className="navbar">
          <div className="container nav-inner">
            <a href="/" className="logo">
              <span>7</span> MAKTAB
            </a>

            <nav className="nav-menu">
              <a href="/">Bosh sahifa</a>
             
            </nav>
          </div>
        </header>

        <main className="container">
          <section className="section">
            <div className="section-heading">
              <div>
                <p className="section-label">7-MAKTAB</p>
                <h1>{currentPage.title}</h1>
              </div>
            </div>

            {currentPage.image_url && (
              <img
                src={currentPage.image_url}
                alt={currentPage.title}
                loading="eager"
                decoding="async"
                style={{
                  width: "100%",
                  maxHeight: "450px",
                  objectFit: "cover",
                  borderRadius: "16px",
                  marginBottom: "24px",
                }}
              />
            )}

            {currentPage.description && (
              <p>{currentPage.description}</p>
            )}

            <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.8 }}>
              {currentPage.content}
            </div>
          </section>
        </main>

        <footer className="site-footer">
          <div className="container">
            <p>© 2026 7-MAKTAB. Barcha huquqlar himoyalangan.</p>
          </div>
        </footer>
      </div>
      {initialLoaderVisible && (
        <div className="site-initial-loader" role="status" aria-live="polite">
          <div className="site-loader-logo"><span>7</span></div>
          <p className="site-loader-kicker">BALIҚCHI TUMANI</p>
          <h2>7-MAKTAB</h2>
          <p className="site-loader-message">Maktab sayti yuklanmoqda...</p>
          <div className="site-loader-spinner" aria-hidden="true" />
          <div className="site-loader-progress">
            <span style={{ width: preloadImageTotal ? `${Math.round((preloadedImageCount / preloadImageTotal) * 100)}%` : "8%" }} />
          </div>
          <small>{initialDataReady
            ? `${preloadedImageCount} / ${preloadImageTotal} ta rasm yuklandi`
            : "Ma’lumotlar yuklanmoqda..."}</small>
        </div>
      )}
      </>
    );
  }


  

  return (
    <>
    <div className="site">
      <header className="navbar">
        <div className="container nav-inner">
          <a href="#home" className="logo">
            <span>7</span>
            MAKTAB
          </a>

          <nav id="main-navigation" className={menuOpen ? "nav-menu open" : "nav-menu"}>
            <a href="#home" onClick={() => setMenuOpen(false)}>Bosh sahifa</a>
            <a href="#about" onClick={() => setMenuOpen(false)}>Maktab haqida</a>
            <a href="#director" onClick={() => setMenuOpen(false)}>Rahbariyat</a>
            <a href="#news" onClick={() => setMenuOpen(false)}>Yangiliklar</a>
            <a href="#events" onClick={() => setMenuOpen(false)}>Tadbirlar</a>
            <a href="#gallery" onClick={() => setMenuOpen(false)}>Galereya</a>
            <a href="#achievements" onClick={() => setMenuOpen(false)}>Yutuqlar</a>

            
            <a href="#contact" onClick={() => setMenuOpen(false)}>Aloqa</a>
        

            

          </nav>

          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Menyuni yopish" : "Menyuni ochish"}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <section className="site-tools container" aria-label="Sayt vositalari">
        <div className="site-search-wrap">
          <label className="sr-only" htmlFor="site-search">Sayt bo‘ylab qidirish</label>
          <input id="site-search" type="search" value={siteSearch} placeholder="Saytdan qidirish..." onChange={(e) => { setSiteSearch(e.target.value); setShowSearchResults(true); }} onFocus={() => setShowSearchResults(true)} onKeyDown={(e) => { if (e.key === "Escape") setShowSearchResults(false); }} />
          <button type="button" onClick={() => setShowSearchResults((value) => !value)} aria-label="Qidiruv natijalarini ko‘rsatish">⌕</button>
          {showSearchResults && siteSearch.trim() && (
            <div className="site-search-results">
              {searchResults.length ? searchResults.map((result, index) => (
                <a key={`${result.href}-${index}`} href={result.href} onClick={() => { setShowSearchResults(false); setSiteSearch(""); }}>
                  <strong>{result.title}</strong><small>{result.detail}</small>
                </a>
              )) : <p>Hech narsa topilmadi.</p>}
            </div>
          )}
        </div>
        <div className="site-tool-actions">
          <div className="notification-wrap">
            <button type="button" className="site-tool-button" onClick={() => setShowNotifications((value) => !value)} aria-expanded={showNotifications}>
              🔔 <span>Bildirishnomalar</span>{recentNotifications.length > 0 && <b>{recentNotifications.length}</b>}
            </button>
            {showNotifications && <div className="notification-panel">
              <strong>So‘nggi xabarlar</strong>
              {recentNotifications.length ? recentNotifications.map((item, index) => (
                <a key={`${item.href}-${index}`} href={item.href} onClick={() => setShowNotifications(false)}>
                  <span>{item.title}</span><small>{item.detail}</small>
                </a>
              )) : <p>Hozircha yangi xabar yo‘q.</p>}
            </div>}
          </div>
          <button type="button" className="site-tool-button" onClick={() => setDarkMode((value) => !value)} aria-pressed={darkMode}>{darkMode ? "☀️" : "🌙"} <span>{darkMode ? "Yorug‘" : "Tungi rejim"}</span></button>
          <div className="font-size-tools" aria-label="Matn o‘lchami">
            <button type="button" onClick={() => setFontScale((value) => Math.max(90, value - 5))} aria-label="Matnni kichraytirish">A−</button>
            <span>{fontScale}%</span>
            <button type="button" onClick={() => setFontScale((value) => Math.min(120, value + 5))} aria-label="Matnni kattalashtirish">A+</button>
          </div>
        </div>
      </section>

      <main id="main-content">
        <section id="home" className="hero">
          <div className="container hero-grid">
            <div className="hero-text">
              <p className="eyebrow">
                {schoolSettings?.school_name || "Baliqchi tumani 7-umumiy o‘rta ta’lim maktabi"}
              </p>
              <h1>{schoolSettings?.slogan || "Kelajak sari birgalikda!"}</h1>
              <p className="hero-description">
                Bilimli, faol va zamonaviy fikrlaydigan yosh avlodni tarbiyalash — bizning asosiy maqsadimiz.
              </p>
              <div className="hero-buttons">
                <a href="#about" className="primary-btn">Maktab haqida</a>
                <a href="#news" className="secondary-btn">Yangiliklarni ko‘rish</a>
              </div>
            </div>

            <div className="hero-card">
              <img
                src={heroImage}
                alt="7-sonli umumiy o‘rta ta’lim maktabi"
                className="school-photo"
                width="900"
                height="600"
                fetchPriority="high"
                decoding="async"
              />
              <div className="hero-photo-overlay">
                <h3>7-sonli umumiy o‘rta ta’lim maktabi</h3>
                <p>Ta'lim • Tarbiya • Kelajak</p>
              </div>
            </div>
          </div>
        </section>

        <section className="stats scroll-reveal">
          <div className="container stats-grid">
            <div className="stat">
              <strong>{schoolSettings?.students_count ?? 906}</strong>
              <span>O‘quvchi</span>
            </div>
            <div className="stat">
              <strong>{schoolSettings?.teachers_count ?? 90}</strong>
              <span>Ustoz</span>
            </div>
            <div className="stat">
              <strong>{schoolSettings?.classes_count ?? "—"}</strong>
              <span>Sinf</span>
            </div>
            <div className="stat">
              <strong>{schoolSettings?.experience_years ?? "—"}</strong>
              <span>Tajriba yili</span>
            </div>
            <div className="stat">
              <strong>{news.length}</strong>
              <span>Yangilik</span>
            </div>
            <div className="stat">
              <strong>{events.length}</strong>
              <span>Tadbir</span>
            </div>
            <div className="stat">
              <strong>{achievements.length}</strong>
              <span>Yutuq</span>
            </div>
          </div>
        </section>

        <section id="about" className="section scroll-reveal">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="section-label">MAKTAB HAQIDA</p>
                <h2>
                  Har bir o‘quvchi —<span> kelajak bunyodkori</span>
                </h2>
              </div>
            </div>

            <div className="about-grid">
              <div className="about-main">
                <p>
                  {schoolSettings?.about_text ||
                    `Maktab ${schoolSettings?.legal_address || "Baliqchi tumani “Barkamol MFY”, Yangi yo‘l ko‘chasi 28-uy"} manzilida, ${schoolSettings?.location_type?.toLowerCase() || "qishloq"} hududida joylashgan. Bino ${schoolSettings?.building_year ?? 2018}-yilda ${schoolSettings?.building_condition?.toLowerCase() || "yaxshi"} holatda qurilgan.`}
                </p>
                <p>
                  Bino {schoolSettings?.renovation_year ?? 2018}-yilda {schoolSettings?.renovation_type?.toLowerCase() || "joriy ta’mir"} qilingan. Ta’lim {schoolSettings?.education_language?.toLowerCase() || "o‘zbek"} tilida olib boriladi.
                </p>
                <p>
                  Maxsus fan xonalari {schoolSettings?.special_classrooms?.toLowerCase() || "jihozlangan"}. Sport zali — {schoolSettings?.sports_hall_condition?.toLowerCase() || "mavjud, yaxshi"}; kutubxona — {schoolSettings?.library_condition?.toLowerCase() || "mavjud, yaxshi"}; oshxona — {schoolSettings?.cafeteria_condition?.toLowerCase() || "mavjud"}.
                </p>
              </div>

              <div className="about-features">
                <div className="feature-box">
                  <span>🎓</span>
                  <div>
                    <h3>Sifatli ta'lim</h3>
                    <p>Zamonaviy bilim va ko‘nikmalar.</p>
                  </div>
                </div>
                <div className="feature-box">
                  <span>💡</span>
                  <div>
                    <h3>Innovatsiya</h3>
                    <p>Yangi texnologiyalar va g‘oyalar.</p>
                  </div>
                </div>
                <div className="feature-box">
                  <span>🤝</span>
                  <div>
                    <h3>Hamjihatlik</h3>
                    <p>O‘quvchi, ustoz va ota-ona hamkorligi.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section why-section scroll-reveal">
          <div className="container">
            <div className="section-heading centered">
              <p className="section-label">NEGA BIZ?</p>
              <h2>Maktabimizning afzalliklari</h2>
            </div>

            <div className="why-grid">
              <div className="why-card">
                <div className="why-icon">📚</div>
                <h3>Bilimga e’tibor</h3>
                <p>O‘quvchilarning chuqur bilim olishi uchun barcha imkoniyatlarni yaratamiz.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">🏆</div>
                <h3>Yuqori natijalar</h3>
                <p>Fan olimpiadalari va turli tanlovlarda faol ishtirok etamiz.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">💻</div>
                <h3>Zamonaviy texnologiya</h3>
                <p>Ta'lim jarayonida zamonaviy texnologiyalardan foydalanamiz.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">❤️</div>
                <h3>Sog‘lom muhit</h3>
                <p>O‘quvchilar uchun do‘stona va xavfsiz ta'lim muhitini yaratamiz.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="director" className="section director-section scroll-reveal">
          <div className="container director-grid">
            <div className="director-photo">
              <div className="director-placeholder">👨‍🏫</div>
            </div>
            <div className="director-content">
              <p className="section-label">MAKTAB RAHBARIYATI</p>
              <h2>
                Maktab direktorining <span>murojaati</span>
              </h2>
              <p className="director-quote">
                “Farzandlarimizning bilimli, tarbiyali va Vatanga foydali inson bo‘lib ulg‘ayishi — barchamizning eng katta maqsadimizdir.”
              </p>
              <p>
                Maktabimiz jamoasi har bir o‘quvchining qobiliyatini ochish, ularni qo‘llab-quvvatlash va zamonaviy ta'lim berish yo‘lida birgalikda mehnat qiladi.
              </p>
            </div>
          </div>
        </section>

        <section id="leadership" className="section leadership-section scroll-reveal">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="section-label">RAHBARIYAT</p>
                <h2>Maktab rahbariyatlari</h2>
              </div>
            </div>
            <div className="leadership-grid">
              {leadership.map((person) => (
                <div className="leadership-card" key={person.id}>
                  {person.image_url ? (
                    <img src={person.image_url} alt={`${person.full_name} — ${person.position}`} loading="eager" decoding="async" width="600" height="700" />
                  ) : (
                    <div className="leadership-placeholder">👤</div>
                  )}
                  <div className="leadership-info">
                    <h3>{person.full_name}</h3>
                    <p className="leadership-position">{person.position}</p>
                    {person.description && <p>{person.description}</p>}
                    {person.phone && <a href={`tel:${person.phone}`}>📞 {person.phone}</a>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="news" className="section news-section scroll-reveal">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="section-label">SO‘NGGI YANGILIKLAR</p>
                <h2>Maktab hayotidan</h2>
              </div>
              <a href="#news" className="view-all">Barcha yangiliklar →</a>
            </div>

            {loading ? (
              <div className="loading">Yangiliklar yuklanmoqda...</div>
            ) : news.length === 0 ? (
              <div className="empty-news">Hozircha yangiliklar mavjud emas.</div>
            ) : (
              <div className="news-grid">
                {news.map((item) => (
                  <article className="news-card" key={item.id}>
                    <button type="button" className="news-card-button" onClick={() => setSelectedNews(item)} aria-label={`${item.title} yangiligini batafsil ko‘rish`}>
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.title} className="news-image" loading="eager" decoding="async" width="800" height="500" />
                      ) : (
                        <div className="news-image-placeholder" aria-hidden="true">7-MAKTAB</div>
                      )}
                      <div className="news-content">
                        <div className="news-meta">
                          <span>{new Date(item.created_at).toLocaleDateString("uz-UZ")}</span>
                          <span className="news-badge">YANGI</span>
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.content}</p>
                        <span className="news-read-more">Batafsil ko‘rish →</span>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {selectedNews && (
          <div className="news-modal" onClick={() => setSelectedNews(null)}>
            <div className="news-modal-content" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="news-modal-close" onClick={() => setSelectedNews(null)} aria-label="Yangilik oynasini yopish">×</button>
              {selectedNews.image_url && (
                <img src={selectedNews.image_url} alt={selectedNews.title} className="news-modal-image" loading="eager" decoding="async" width="1200" height="700" />
              )}
              <div className="news-modal-body">
                <p className="news-modal-date">{new Date(selectedNews.created_at).toLocaleDateString("uz-UZ")}</p>
                <h2>{selectedNews.title}</h2>
                <p>{selectedNews.content}</p>
              </div>
            </div>
          </div>
        )}

        <section id="events" className="section events-section scroll-reveal">
          <div className="container">
            <div className="section-heading centered">
              <p className="section-label">MAKTAB HAYOTI</p>
              <h2>Tadbirlar va faoliyat</h2>
              <p className="gallery-description">Maktabimizda o‘tkazilayotgan tadbirlar, musobaqalar va loyihalar.</p>
            </div>

            {events.length === 0 ? (
              <div className="events-empty">
                <div>📅</div>
                <h3>Hozircha tadbirlar mavjud emas</h3>
                <p>Tez orada maktabimiz tadbirlari shu yerda eʼlon qilinadi.</p>
              </div>
            ) : (
              <>
                <div className="events-grid">
                  {(showAllEvents ? events : events.slice(0, 6)).map((event) => (
                    <article className="event-card" key={event.id}>
                      {event.image_url ? (
                        <img src={event.image_url} alt={event.title} className="event-image" loading="eager" decoding="async" width="800" height="500" />
                      ) : (
                        <div className="event-image-placeholder">📅</div>
                      )}
                      <div className="event-number">
                        {event.event_date ? new Date(event.event_date).toLocaleDateString("uz-UZ", { day: "2-digit", month: "2-digit" }) : "EVENT"}
                      </div>
                      <div className="event-content">
                        <h3>{event.title}</h3>
                        {event.description && <p>{event.description}</p>}
                        {event.event_date && (
                          <time dateTime={event.event_date} className="event-date">📅 {new Date(event.event_date).toLocaleDateString("uz-UZ")}</time>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
                {events.length > 6 && (
                  <div className="show-all-wrapper">
                    <button type="button" className="show-all-button" onClick={() => setShowAllEvents((prev) => !prev)}>
                      {showAllEvents ? "Yopish" : `Barchasini ko‘rish (${events.length})`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <section className="section school-calendar-section scroll-reveal" aria-label="Tadbirlar kalendari">
          <div className="container">
            <div className="section-heading">
              <div><p className="section-label">KALENDAR</p><h2>Maktab tadbirlari taqvimi</h2></div>
              <div className="calendar-controls">
                <button type="button" onClick={() => setCalendarMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))} aria-label="Oldingi oy">←</button>
                <strong>{calendarMonth.toLocaleDateString("uz-UZ", { month: "long", year: "numeric" })}</strong>
                <button type="button" onClick={() => setCalendarMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))} aria-label="Keyingi oy">→</button>
              </div>
            </div>
            <div className="school-calendar-grid">
              {["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((day) => <strong key={day}>{day}</strong>)}
              {calendarDays.map((item, index) => item ? (
                <div key={item.dateKey} className={item.events.length ? "calendar-day has-event" : "calendar-day"}>
                  <span>{item.date.getDate()}</span>
                  {item.events.slice(0, 2).map((event) => <small key={event.id} title={event.title}>{event.title}</small>)}
                  {item.events.length > 2 && <small>+{item.events.length - 2} ta</small>}
                </div>
              ) : <div key={`empty-${index}`} className="calendar-day empty" />)}
            </div>
          </div>
        </section>

        <section id="gallery" className="section gallery-section scroll-reveal">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="section-label">GALEREYA</p>
                <h2>Maktabimizdan lavhalar</h2>
                <p className="gallery-description">Maktabimiz hayoti, tadbirlari va o‘quvchilarimiz faoliyatidan suratlar.</p>
              </div>
            </div>
            {galleryImages.length > 0 && (
              <div className="gallery-slideshow">
                <img src={galleryImages[gallerySlide % galleryImages.length].image_url} alt={galleryImages[gallerySlide % galleryImages.length].title || "7-Maktab galereyasi"} />
                <div className="gallery-slideshow-caption">
                  <strong>{galleryImages[gallerySlide % galleryImages.length].title || "7-MAKTAB"}</strong>
                  <span>{gallerySlide + 1} / {galleryImages.length}</span>
                </div>
                <button type="button" className="gallery-slide-prev" onClick={() => setGallerySlide((index) => (index - 1 + galleryImages.length) % galleryImages.length)} aria-label="Oldingi surat">←</button>
                <button type="button" className="gallery-slide-next" onClick={() => setGallerySlide((index) => (index + 1) % galleryImages.length)} aria-label="Keyingi surat">→</button>
                <button type="button" className="gallery-autoplay" onClick={() => setGalleryAutoplay((value) => !value)}>{galleryAutoplay ? "⏸ Slayd-shouni to‘xtatish" : "▶ Slayd-shouni boshlash"}</button>
              </div>
            )}
            <div className="gallery-grid">
              {galleryImages.map((image, index) => (
                <button type="button" key={`${image.id}-${index}`} className={`gallery-item ${index === 0 ? "large" : ""}`} onClick={() => setSelectedImage(index)} aria-label={`${image.title || "7-Maktab"} rasmini kattalashtirish`}>
                  <img src={image.image_url} alt={image.title || "7-Maktab"} loading="eager" decoding="async" width="800" height="600" />
                  <div className="gallery-overlay">
                    <strong>{image.title || "7-Maktab"}</strong>
                    <small>{image.description || "Maktab hayoti"}</small>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {selectedImage !== null && (
          <div className="lightbox" onClick={() => setSelectedImage(null)}>
            <button type="button" className="lightbox-close" onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }} aria-label="Rasmni yopish">×</button>
            <button type="button" className="lightbox-prev" onClick={(e) => { e.stopPropagation(); setSelectedImage((current) => { const images = galleryImages; if (current === null) return 0; return current === 0 ? images.length - 1 : current - 1; }); }} aria-label="Oldingi rasm">←</button>
            <img src={galleryImages[selectedImage]?.image_url} alt="7-Maktab" className="lightbox-image" loading="eager" decoding="async" width="1200" height="900" onClick={(e) => e.stopPropagation()} />
            <button type="button" className="lightbox-next" onClick={(e) => { e.stopPropagation(); setSelectedImage((current) => { const images = galleryImages; if (current === null) return 0; return current === images.length - 1 ? 0 : current + 1; }); }} aria-label="Keyingi rasm">→</button>
            <div className="lightbox-counter">{selectedImage + 1} / {galleryImages.length}</div>
          </div>
        )}

        <section id="achievements" className="section achievements-section scroll-reveal">
          <div className="container">
            <div className="section-heading">
              <div>
                <p className="section-label">YUTUQLAR</p>
                <h2>Maktabimiz yutuqlari</h2>
                <p className="gallery-description">O‘quvchilarimiz va ustozlarimizning ta’lim, fan, sport va turli tanlovlardagi yutuqlari.</p>
              </div>
            </div>

            {achievements.length === 0 ? (
              <div className="achievements-empty-public">
                <div>🏆</div>
                <h3>Hozircha yutuqlar mavjud emas</h3>
                <p>Tez orada maktabimiz yutuqlari shu yerda eʼlon qilinadi.</p>
              </div>
            ) : (
              <div className="achievements-public-grid">
                {achievements.map((achievement) => (
                  <article className="achievement-public-card" key={achievement.id}>
                    {achievement.image_url ? (
                      <div className="achievement-public-image-wrap">
                        <img src={achievement.image_url} alt={achievement.title} className="achievement-public-image" loading="eager" decoding="async" width="800" height="500" />
                      </div>
                    ) : (
                      <div className="achievement-public-placeholder">🏆</div>
                    )}
                    <div className="achievement-public-content">
                      {achievement.category && <span className="achievement-public-category">{achievement.category}</span>}
                      <h3>{achievement.title}</h3>
                      {achievement.description && <p>{achievement.description}</p>}
                      {achievement.achievement_date && <div className="achievement-public-date">📅 {achievement.achievement_date}</div>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="section faq-section scroll-reveal">
          <div className="container">
            <div className="section-heading centered">
              <p className="section-label">SAVOLLAR</p>
              <h2>Ko‘p beriladigan savollar</h2>
            </div>
            <div className="faq-grid">
              <details>
                <summary>Maktabda nechta o‘quvchi tahsil oladi?</summary>
                <p>Hozirda maktabimizda <strong>{schoolSettings?.students_count ?? 906}</strong> dan ortiq o‘quvchi tahsil oladi.</p>
              </details>
              <details>
                <summary>Maktabda qanday tadbirlar o‘tkaziladi?</summary>
                <p>Fan olimpiadalari, sport musobaqalari, madaniy tadbirlar va turli loyihalar muntazam tashkil etiladi.</p>
              </details>
              <details>
                <summary>Maktab bilan qanday bog‘lanish mumkin?</summary>
                <p>Aloqa bo‘limidagi telefon raqami yoki maktab manzili orqali bog‘lanishingiz mumkin.</p>
              </details>
              <details>
                <summary>Yangiliklarni qayerdan ko‘rish mumkin?</summary>
                <p>Barcha yangi ma'lumotlar saytning “Yangiliklar” bo‘limida e'lon qilinadi.</p>
              </details>
            </div>
          </div>
        </section>

        <section id="contact" className="contact-section">
          <div className="container">
            <div className="section-heading contact-heading">
              <div>
                <p className="section-label">ALOQA</p>
                <h2>Biz bilan bog‘laning 📞</h2>
                <p>Maktabimiz faoliyati, ta’lim jarayoni va boshqa savollar bo‘yicha biz bilan bog‘lanishingiz mumkin.</p>
              </div>
            </div>
            <div className="contact-grid">
              <div className="contact-card">
                <div className="contact-icon">📍</div>
                <div>
                  <span>Manzil</span>
                  <strong>{schoolSettings?.legal_address || schoolSettings?.address || "Baliqchi tumani “Barkamol MFY”, Yangi yo‘l ko‘chasi 28-uy"}</strong>
                  <p>Maktab manzili</p>
                </div>
              </div>

              <div className="contact-card">
                <div className="contact-icon">📞</div>
                <div>
                  <span>Telefon</span>
                  <strong>{schoolSettings?.phone || "+998 97 169 08 07"}</strong>
                  <p>Biz bilan telefon orqali bog‘laning</p>
                </div>
              </div>

              {schoolSettings?.email && (
                <div className="contact-card">
                  <div className="contact-icon">✉️</div>
                  <div>
                    <span>Elektron pochta</span>
                    <strong>{schoolSettings.email}</strong>
                    <p>Savollaringizni elektron pochta orqali yuboring</p>
                  </div>
                </div>
              )}
              <div className="contact-card">
                <div className="contact-icon">🕐</div>
                <div>
                  <span>Ish vaqti</span>
                  <strong>{schoolSettings?.working_hours || "Dushanba — Shanba"}</strong>
                  <p>Maktab ish kunlari</p>
                </div>
              </div>
            </div>
            <form className="public-contact-form" onSubmit={submitContactMessage}>
              <h3>✉️ Maktabga murojaat yuborish</h3>
              <p>Ma’lumotlaringiz faqat murojaatga javob berish uchun ishlatiladi.</p>
              <label>Ismingiz<input required maxLength={100} value={contactName} onChange={(e) => setContactName(e.target.value)} /></label>
              <label>Email (ixtiyoriy)<input type="email" maxLength={160} value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} /></label>
              <label>Telefon (ixtiyoriy)<input type="tel" maxLength={40} value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} /></label>
              <label>Murojaat matni<textarea required maxLength={3000} rows={5} value={contactMessage} onChange={(e) => setContactMessage(e.target.value)} /></label>
              <label className="contact-honeypot" aria-hidden="true">Sayt<input tabIndex={-1} autoComplete="off" value={contactWebsite} onChange={(e) => setContactWebsite(e.target.value)} /></label>
              <button type="submit" disabled={contactSending}>{contactSending ? "Yuborilmoqda..." : "Murojaatni yuborish"}</button>
              {contactFeedback && <p role="status" className="contact-feedback">{contactFeedback}</p>}
            </form>
          </div>
        </section>
      </main>
      
      
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand">
              <div className="footer-logo">7</div>
              <div>
                <strong>7-MAKTAB</strong>
                <p>Kelajak sari birgalikda!</p>
              </div>
            </div>

            <div className="footer-column">
              <h3>Tezkor havolalar</h3>
              <a href="#home">Bosh sahifa</a>
              <a href="#about">Maktab haqida</a>
              <a href="#news">Yangiliklar</a>
              <a href="#gallery">Galereya</a>
            </div>

            <div className="footer-column">
              <h3>Maktab</h3>
              <a href="#leadership">Rahbariyat</a>
              <a href="#events">Tadbirlar</a>
              <a href="#achievements">Yutuqlar</a>
              <a href="#contact">Aloqa</a>
            </div>

            <div className="footer-column footer-contact">
              <h3>Manzil 📍</h3>
              <strong>
                {schoolSettings?.legal_address || schoolSettings?.address || "Baliqchi tumani “Barkamol MFY”, Yangi yo‘l ko‘chasi 28-uy"}
              </strong>
              <h5>Aloqa 📞</h5>
              <strong>{schoolSettings?.phone || "+998 97 169 08 07"}</strong>
              {schoolSettings?.email && <p>✉️ {schoolSettings.email}</p>}
            </div>
          </div>

          <div className="footer-bottom">
            <p>© 2026 7-MAKTAB. Barcha huquqlar himoyalangan.</p>
            <p>Kelajak sari birgalikda! 🎓</p>
          </div>
        </div>
      </footer>

      {showTop && (
        <button type="button" className="back-to-top" onClick={scrollTop} aria-label="Sahifaning yuqorisiga chiqish">
          ↑
        </button>
      )}




      
    </div>
    {initialLoaderVisible && (
        <div className="site-initial-loader" role="status" aria-live="polite">
          <div className="site-loader-logo"><span>7</span></div>
          <p className="site-loader-kicker">BALIҚCHI TUMANI</p>
          <h2>7-MAKTAB</h2>
          <p className="site-loader-message">Maktab sayti yuklanmoqda...</p>
          <div className="site-loader-spinner" aria-hidden="true" />
          <div className="site-loader-progress">
            <span style={{ width: preloadImageTotal ? `${Math.round((preloadedImageCount / preloadImageTotal) * 100)}%` : "8%" }} />
          </div>
          <small>{initialDataReady
            ? `${preloadedImageCount} / ${preloadImageTotal} ta rasm yuklandi`
            : "Ma’lumotlar yuklanmoqda..."}</small>
        </div>
      )}
    </>
  );
}

export default App;
