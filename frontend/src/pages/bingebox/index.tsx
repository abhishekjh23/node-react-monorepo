import { useMemo, useState } from "react";

const img = (path: string) => `https://image.tmdb.org/t/p/w500${path}`;
const backdrop = (path: string) => `https://image.tmdb.org/t/p/original${path}`;

const movies = [
  { id: 1, title: "Interstellar", year: 2014, genre: "Sci-Fi", rating: "8.7", description: "A team of explorers travels beyond this galaxy to discover whether mankind has a future among the stars.", poster: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg", category: "Trending" },
  { id: 2, title: "The Dark Knight", year: 2008, genre: "Action", rating: "9.0", description: "Batman faces his greatest challenge as Gotham is plunged into chaos by a criminal mastermind.", poster: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", category: "Popular" },
  { id: 3, title: "Inception", year: 2010, genre: "Sci-Fi", rating: "8.8", description: "A skilled thief enters people's dreams to steal secrets, but his latest mission is his most dangerous.", poster: "/pIkRyD18kl4FhoCNQuWxWu5cBLM.jpg", category: "Trending" },
  { id: 4, title: "Dune", year: 2021, genre: "Adventure", rating: "8.0", description: "A gifted young man travels to the most dangerous planet in the universe to secure his family's future.", poster: "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", category: "Popular" },
  { id: 5, title: "Fight Club", year: 1999, genre: "Drama", rating: "8.8", description: "An office worker and a charismatic stranger create an underground fight club that spirals out of control.", poster: "/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg", category: "Trending" },
  { id: 6, title: "The Lord of the Rings", year: 2001, genre: "Fantasy", rating: "8.9", description: "A young hobbit begins an epic journey to destroy a powerful ring and save Middle-earth.", poster: "/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg", category: "Popular" },
  { id: 7, title: "The Shawshank Redemption", year: 1994, genre: "Drama", rating: "9.3", description: "Two imprisoned men build a remarkable friendship over the years, finding hope in the darkest place.", poster: "/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg", category: "Popular" },
  { id: 8, title: "Oppenheimer", year: 2023, genre: "Drama", rating: "8.3", description: "The story of the scientist whose work changed the course of history forever.", poster: "/ptpr0kGAckfQkJeJIt8st5dglvd.jpg", category: "New Releases" },
  { id: 9, title: "Avatar: The Way of Water", year: 2022, genre: "Adventure", rating: "7.5", description: "Jake Sully and his family explore the oceans of Pandora while protecting their home.", poster: "/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg", category: "New Releases" },
  { id: 10, title: "Top Gun: Maverick", year: 2022, genre: "Action", rating: "8.2", description: "An elite pilot returns to train a new generation for a mission unlike anything before.", poster: "/62HCnUTziyWcpDaBO2i1DX17ljH.jpg", category: "Trending" },
  { id: 11, title: "The Batman", year: 2022, genre: "Action", rating: "7.8", description: "A young Batman investigates corruption in Gotham and uncovers a dangerous mystery.", poster: "/74xTEgt7R36Fpooo50r9T25onhq.jpg", category: "New Releases" },
  { id: 12, title: "Back to the Future", year: 1985, genre: "Adventure", rating: "8.5", description: "A teenager accidentally travels through time and must make sure his parents fall in love.", poster: "/7lyBcpYB0Qt8gYhXYaEZUNlNQAv.jpg", category: "Popular" },
];

const genres = ["All", "Action", "Adventure", "Drama", "Fantasy", "Sci-Fi"];

export default function BingeBox() {
  const [page, setPage] = useState("Home");
  const [genre, setGenre] = useState("All");
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState<number[]>([]);
  const [selected, setSelected] = useState<(typeof movies)[number] | null>(null);

  const filtered = useMemo(() => movies.filter(movie =>
    (genre === "All" || movie.genre === genre) &&
    `${movie.title} ${movie.genre}`.toLowerCase().includes(search.toLowerCase()) &&
    (page !== "My List" || saved.includes(movie.id))
  ), [genre, search, page, saved]);

  const toggleSaved = (id: number) =>
    setSaved(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);

  const sections = page === "Home" && !search
    ? [
        { title: "Trending Now", items: filtered.filter(m => m.category === "Trending") },
        { title: "Popular on BingeBox", items: filtered.filter(m => m.category === "Popular") },
        { title: "Freshly Added", items: filtered.filter(m => m.category === "New Releases") },
      ]
    : [{ title: page === "My List" ? "Your Watchlist" : "Explore the Collection", items: filtered }];

  const card = (movie: (typeof movies)[number]) => (
    <article className="movie-card" key={movie.id}>
      <button className="poster-button" onClick={() => setSelected(movie)} aria-label={`View ${movie.title}`}>
        <div className="poster-art">
          <img
            className="real-poster"
            src={img(movie.poster)}
            alt={`${movie.title} movie poster`}
            loading="lazy"
            onError={e => { e.currentTarget.style.display = "none"; }}
          />
          <span className="poster-play">▶</span>
        </div>
      </button>
      <div className="movie-info">
        <div>
          <h3>{movie.title}</h3>
          <p>{movie.year} <span>•</span> {movie.genre} <span>•</span> ★ {movie.rating}</p>
        </div>
        <button className={`save-button ${saved.includes(movie.id) ? "saved" : ""}`} onClick={() => toggleSaved(movie.id)}>
          {saved.includes(movie.id) ? "✓" : "+"}
        </button>
      </div>
    </article>
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => setPage("Home")}>
          <span className="brand-mark">B</span>
          <span>BINGE<span className="brand-light">BOX</span></span>
        </a>
        <nav className="main-nav">
          {["Home", "Movies", "TV Shows", "My List"].map(item =>
            <button key={item} className={`nav-link ${page === item ? "active" : ""}`} onClick={() => setPage(item)}>
              {item}{item === "My List" && saved.length > 0 ? ` (${saved.length})` : ""}
            </button>
          )}
        </nav>
        <div className="topbar-right">
          <label className="search-box">
            <span>⌕</span>
            <input placeholder="Search titles, genres..." value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button onClick={() => setSearch("")}>×</button>}
          </label>
          <div className="profile-avatar">A</div>
        </div>
      </header>

      <main>
        {page === "Home" && !search && (
          <section className="hero real-hero" style={{ backgroundImage: `linear-gradient(90deg, #090a10 0%, rgba(9,10,16,.88) 32%, rgba(9,10,16,.2) 100%), linear-gradient(0deg,#090a10,transparent 45%), url("${backdrop("/xJHokMbljvjADYdit5fK5VQsXEG.jpg")}")` }}>
            <div className="hero-content">
              <div className="eyebrow"><span /> BINGEBOX FEATURED</div>
              <p className="hero-kicker">A JOURNEY BEYOND THE STARS</p>
              <h1>Inter<span>stellar.</span></h1>
              <div className="hero-meta">
                <span className="match">★ 8.7 IMDb</span><span>2014</span><span>•</span><span>2h 49m</span><span className="quality">4K UHD</span>
              </div>
              <p className="hero-description">{movies[0].description}</p>
              <div className="hero-actions">
                <button className="primary-button" onClick={() => setSelected(movies[0])}>▶ Explore title</button>
                <button className="secondary-button" onClick={() => toggleSaved(1)}>{saved.includes(1) ? "✓ Added to My List" : "+ My List"}</button>
              </div>
              <div className="hero-note">✦ YOUR NEXT FAVORITE STORY STARTS HERE</div>
            </div>
            <div className="hero-index"><span>01</span> / 12</div>
            <div className="hero-bottom-fade" />
          </section>
        )}

        <section className="catalog">
          <div className="catalog-heading">
            <div><p className="section-overline">YOUR ENTERTAINMENT UNIVERSE</p><h2>{search ? "Search results" : page === "My List" ? "My List" : page === "Movies" ? "Discover Movies" : page === "TV Shows" ? "Explore Stories" : "Explore the collection"}</h2></div>
            <span className="catalog-count">{filtered.length} TITLES</span>
          </div>
          <div className="genre-bar">
            {genres.map(g => <button key={g} className={`genre-chip ${genre === g ? "selected" : ""}`} onClick={() => setGenre(g)}>{g}</button>)}
          </div>

          {sections.map(section => section.items.length > 0 && (
            <section className="movie-section" key={section.title}>
              <div className="row-heading"><h2>{section.title}</h2><span>{section.items.length} titles</span></div>
              <div className="movie-grid">{section.items.map(card)}</div>
            </section>
          ))}

          {filtered.length === 0 && <div className="empty-state"><div>⌕</div><h3>{page === "My List" ? "Your list is waiting" : "No titles found"}</h3><p>Add titles to your list or try another search.</p><button className="secondary-button" onClick={() => { setPage("Home"); setGenre("All"); setSearch(""); }}>Browse collection</button></div>}
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#"><span className="brand-mark">B</span><span>BINGE<span className="brand-light">BOX</span></span></a>
        <p>Your next favorite story starts here.</p><span>© 2026 BingeBox. Demo experience.</span>
      </footer>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="movie-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)}>×</button>
            <img className="modal-poster" src={img(selected.poster)} alt={`${selected.title} poster`} />
            <div className="modal-content">
              <p className="section-overline">BINGEBOX FEATURED TITLE</p>
              <h2>{selected.title}</h2>
              <div className="hero-meta"><span className="match">★ {selected.rating}</span><span>{selected.year}</span><span>•</span><span>{selected.genre}</span></div>
              <p>{selected.description}</p>
              <button className="primary-button" onClick={() => toggleSaved(selected.id)}>{saved.includes(selected.id) ? "✓ Added to My List" : "+ Add to My List"}</button>
              <p className="demo-disclaimer">Preview experience only — video playback is not enabled.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
