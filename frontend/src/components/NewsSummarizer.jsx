import { useEffect, useMemo, useRef, useState } from 'react';

const THEME_KEY = 'dns-theme';
const WORDS_PER_MINUTE = 200;
const TOPICS = ['All', 'Markets', 'Technology', 'Climate', 'Sports', 'Health', 'Business'];

function apiUrl(path) {
  const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim();
  return `${configuredBase ? configuredBase.replace(/\/$/, '') : ''}${path}`;
}

function fetchErrorMessage(error, fallback) {
  if (error instanceof TypeError || error?.message === 'Failed to fetch') {
    return 'Unable to connect to the server. Please refresh and try again.';
  }
  return error?.message || fallback;
}

function getInitialTheme() {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved) return saved;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function NewsSummarizer() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeTopic, setActiveTopic] = useState('All');
  const [articleText, setArticleText] = useState('');
  const [inputStats, setInputStats] = useState('0 words · 0 characters · ~0 min read');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [displayedSummary, setDisplayedSummary] = useState('');
  const [copyDisabled, setCopyDisabled] = useState(true);
  const [error, setError] = useState('');
  const [trendingArticles, setTrendingArticles] = useState([]);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [trendingError, setTrendingError] = useState('');
  const [refreshStatus, setRefreshStatus] = useState('Loading latest stories...');
  const canvasRef = useRef(null);
  const outputBodyRef = useRef(null);
  const revealTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (!menuOpen) return;
      const mobileNav = document.getElementById('mobileNav');
      const menuToggle = document.getElementById('menuToggle');
      if (!mobileNav || !menuToggle) return;
      if (mobileNav.contains(event.target) || menuToggle.contains(event.target)) return;
      setMenuOpen(false);
    };

    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, [menuOpen]);

  useEffect(() => {
    const text = articleText.trim();
    const words = text.length ? text.split(/\s+/).length : 0;
    const chars = articleText.length;
    const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE)) || 0;
    setInputStats(
      text.length
        ? `${words} words · ${chars} characters · ~${minutes} min read`
        : '0 words · 0 characters · ~0 min read'
    );
  }, [articleText]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    };

    const initParticles = () => {
      const count = Math.min(70, Math.floor(canvas.offsetWidth / 18));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
      }));
    };

    const getAccentColor = () => (theme === 'light' ? '30,111,224' : '94,200,242');

    const drawFrame = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      const rgb = getAccentColor();

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      });

      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const a = particles[i];
          const b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 130) {
            ctx.strokeStyle = `rgba(${rgb},${0.12 * (1 - dist / 130)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      particles.forEach((p) => {
        ctx.fillStyle = `rgba(${rgb},0.75)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      });

      animId = window.requestAnimationFrame(drawFrame);
    };

    const startWireField = () => {
      resizeCanvas();
      initParticles();
      if (animId) window.cancelAnimationFrame(animId);
      if (!reduceMotion) drawFrame();
      else drawFrame();
    };

    const handleResize = () => {
      resizeCanvas();
      initParticles();
    };

    startWireField();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [theme]);

  useEffect(() => {
    if (!summary) return undefined;

    setDisplayedSummary('');
    setCopyDisabled(true);
    let index = 0;
    const speed = summary.length > 400 ? 4 : 12;

    const tick = () => {
      if (index < summary.length) {
        setDisplayedSummary((current) => current + summary.charAt(index));
        index += 1;
        if (outputBodyRef.current) {
          outputBodyRef.current.scrollTop = outputBodyRef.current.scrollHeight;
        }
        revealTimerRef.current = window.setTimeout(tick, speed);
      } else {
        setCopyDisabled(false);
      }
    };

    tick();

    return () => {
      if (revealTimerRef.current) {
        window.clearTimeout(revealTimerRef.current);
      }
    };
  }, [summary]);

  useEffect(() => {
    let isMounted = true;
    const loadTrendingNews = async () => {
      try {
        setTrendingLoading(true);
        setTrendingError('');
        const response = await fetch(apiUrl('/trending-news'));
        const data = await response.json();

        if (!isMounted) return;

        if (!response.ok) {
          throw new Error(data.error || 'Unable to load trending news.');
        }

        const articles = Array.isArray(data.articles) ? data.articles : [];
        setTrendingArticles(articles);
        setRefreshStatus(
          articles.length
            ? `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'No trending stories available right now.'
        );
        if (!articles.length) {
          setTrendingError('No trending stories are available right now.');
        }
      } catch (err) {
        if (!isMounted) return;
        setTrendingArticles([]);
        setTrendingError(fetchErrorMessage(err, 'Unable to load trending news. Please try again.'));
        setRefreshStatus('Unable to refresh trending news.');
      } finally {
        if (isMounted) {
          setTrendingLoading(false);
        }
      }
    };

    loadTrendingNews();
    return () => {
      isMounted = false;
    };
  }, []);

  const visibleArticles = useMemo(() => {
    if (!trendingArticles.length) return [];
    if (activeTopic === 'All') return trendingArticles;
    return trendingArticles.filter((article) => {
      const category = (article.category || '').toLowerCase();
      return category === activeTopic.toLowerCase();
    });
  }, [activeTopic, trendingArticles]);

  const handleThemeToggle = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  const handleMenuToggle = () => {
    setMenuOpen((current) => !current);
  };

  const handleRefreshFeed = async () => {
    try {
      setTrendingLoading(true);
      setTrendingError('');
      const response = await fetch(apiUrl('/trending-news?refresh=1'));
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load trending news.');
      }

      const articles = Array.isArray(data.articles) ? data.articles : [];
      setTrendingArticles(articles);
      setRefreshStatus(
        articles.length
          ? `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
          : 'No trending stories available right now.'
      );
      if (!articles.length) {
        setTrendingError('No trending stories are available right now.');
      }
    } catch (err) {
      setTrendingArticles([]);
      setTrendingError(fetchErrorMessage(err, 'Unable to load trending news. Please try again.'));
      setRefreshStatus('Unable to refresh trending news.');
    } finally {
      setTrendingLoading(false);
    }
  };

  const handleTrendingTopicClick = (topic) => {
    setActiveTopic(topic);
  };

  const buildArticleDraft = (article) => {
    const title = article.title || article.headline || '';
    const description = article.description || article.summary || '';
    const source = article.source || article.provider?.name || '';
    const publishedAt = article.publishedAt || article.pubDate || article.time || '';
    const note = article.content
      ? ''
      : 'Note: The feed provided a headline and summary rather than the full article text. Open the article link above for the complete report, then paste more content here for a fuller summary.';

    return [title, description, source ? `Source: ${source}` : '', publishedAt ? `Published: ${publishedAt}` : '', note]
      .filter(Boolean)
      .join('\n\n')
      .trim();
  };

  const handleUseTrendingArticle = (article) => {
    const articleDraft = buildArticleDraft(article);
    setArticleText(articleDraft);
    setError('');
    setSummary('');
    setDisplayedSummary('');
    setCopyDisabled(true);

    const summarizeSection = document.getElementById('summarize');
    summarizeSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleArticleChange = (event) => {
    setArticleText(event.target.value);
    setError('');
    setSummary('');
    setDisplayedSummary('');
    setCopyDisabled(true);
  };

  const handleSummarize = async () => {
    if (!articleText.trim()) {
      setError('Please enter some news text to summarize.');
      return;
    }

    setLoading(true);
    setError('');
    setSummary('');
    setDisplayedSummary('');
    setCopyDisabled(true);

    try {
      const response = await fetch(apiUrl('/summarize'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: articleText,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to summarize this article.');
      }

      setSummary(data.summary || '');
    } catch (err) {
      setError(fetchErrorMessage(err, 'Unable to summarize this article.'));
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setArticleText('');
    setError('');
    setSummary('');
    setDisplayedSummary('');
    setCopyDisabled(true);
  };

  const handleCopy = async () => {
    if (!summary && !displayedSummary) return;
    try {
      await navigator.clipboard.writeText(summary || displayedSummary);
    } catch {
      // Ignore clipboard errors.
    }
  };

  return (
    <>
      <header className="masthead" id="masthead">
        <div className="masthead__inner">
          <a href="#top" className="masthead__brand">
            <span className="masthead__mark">📰</span>
            <span className="masthead__name">Daily News Summarizer</span>
          </a>

          <nav className="masthead__nav" aria-label="Primary">
            <a href="#top">Home</a>
            <a href="#trending">Trending</a>
            <a href="#summarize">Summarize</a>
            <a href="#about">About</a>
          </nav>

          <div className="masthead__actions">
            <button
              id="menuToggle"
              className="menu-toggle"
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobileNav"
              onClick={handleMenuToggle}
            >
              <svg className="icon icon-menu" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <svg className="icon icon-close" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <button
              id="themeToggle"
              className="theme-toggle"
              type="button"
              aria-label="Toggle dark and light mode"
              aria-pressed={theme === 'light'}
              onClick={handleThemeToggle}
            >
              <span className="theme-toggle__icon" aria-hidden="true">
                <svg className="icon icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="4.2" />
                  <path d="M12 2.5v2.4M12 19.1v2.4M4.2 4.2l1.7 1.7M18.1 18.1l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.2 19.8l1.7-1.7M18.1 5.9l1.7-1.7" />
                </svg>
                <svg className="icon icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5Z" />
                </svg>
              </span>
            </button>
          </div>
        </div>
        <div className="masthead__wire" aria-hidden="true" />

        <nav className={`mobile-nav${menuOpen ? ' is-open' : ''}`} id="mobileNav" aria-label="Mobile">
          <a href="#top" onClick={() => setMenuOpen(false)}>
            Home
          </a>
          <a href="#trending" onClick={() => setMenuOpen(false)}>
            Trending
          </a>
          <a href="#summarize" onClick={() => setMenuOpen(false)}>
            Summarize
          </a>
          <a href="#about" onClick={() => setMenuOpen(false)}>
            About
          </a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
          <div className="hero__scrim" aria-hidden="true" />

          <div className="hero__content">
            <p className="hero__eyebrow">
              <span className="pulse-dot" aria-hidden="true" />
              LIVE WIRE — AI DESK ONLINE
            </p>
            <h1 className="hero__title">
              Turn Long News Into
              <br />
              <em>Clear, Concise Summaries</em>
            </h1>
            <p className="hero__subtitle">
              Paste a news article, let the model extract the key points, and receive a polished summary in seconds.
            </p>
            <div className="hero__cta">
              <a href="#summarize" className="btn btn--primary">
                Start Summarizing
                <svg className="btn__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
              <a href="#trending" className="btn btn--ghost">
                Explore trending stories
              </a>
            </div>
          </div>

          <div className="hero__ticker" aria-hidden="true">
            <div className="hero__ticker-track">
              {visibleArticles.length > 0 ? (
                visibleArticles.map((article, index) => (
                  <span key={`${article.title || article.headline}-${index}`}>
                    ● {article.title || article.headline}
                  </span>
                ))
              ) : (
                <span>● Fresh stories will appear here as soon as the live feed responds.</span>
              )}
            </div>
          </div>
        </section>

        <section className="summarizer" id="summarize">
          <div className="section-inner">
            <div className="section-head">
              <p className="section-head__eyebrow">The AI Desk</p>
              <h2 className="section-head__title">Turn any article into a dispatch</h2>
              <p className="section-head__desc">Paste the full text of a story, or use one of the live headlines above and let the model produce a clean summary.</p>
            </div>

            <div className="desk">
              <div className="desk__panel desk__panel--input glass">
                <div className="desk__panel-head">
                  <span className="desk__label">Source article</span>
                  <span className="desk__stats">{inputStats}</span>
                </div>

                <textarea
                  className="desk__textarea"
                  placeholder="Paste a news article here and let AI summarize it..."
                  spellCheck="false"
                  value={articleText}
                  onChange={handleArticleChange}
                />

                <p className="desk__helper">The summarizer keeps your existing AI workflow intact while making it easier to start from a live headline.</p>

                <div className="desk__actions">
                  <button className={`btn btn--primary btn--block${loading ? ' is-loading' : ''}`} type="button" onClick={handleSummarize} disabled={loading}>
                    <span className="btn__label">✨ Summarize</span>
                    <span className="btn__spinner" aria-hidden="true" />
                  </button>
                  <button className="btn btn--ghost" type="button" onClick={handleClear}>
                    🗑 Clear
                  </button>
                </div>
                <p className="desk__error" role="alert" hidden={!error}>
                  {error}
                </p>
              </div>

              <div className="desk__panel desk__panel--output glass" id="outputPanel">
                <div className="desk__panel-head">
                  <span className="desk__label">AI Summary</span>
                  <span className="desk__stamp">{summary ? 'Summary ready' : 'Awaiting input'}</span>
                </div>

                <div ref={outputBodyRef} className={`desk__output${displayedSummary ? ' is-dispatch' : ''}`}>
                  {displayedSummary ? (
                    <>
                      {displayedSummary}
                      {loading ? <span className="cursor" /> : null}
                    </>
                  ) : (
                    <p className="desk__placeholder">Your AI-generated summary will appear here, created from the article you provide.</p>
                  )}
                </div>

                <div className="desk__actions">
                  <button className="btn btn--ghost" type="button" onClick={handleCopy} disabled={copyDisabled}>
                    📋 Copy Summary
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="trending" id="trending">
          <div className="section-inner">
            <div className="section-head">
              <p className="section-head__eyebrow">🔥 On the wire right now</p>
              <h2 className="section-head__title">Trending News</h2>
              <p className="section-head__desc">Browse the latest headlines, then send any story into the summarizer with one click.</p>
            </div>

            <div className="topic-chips" role="group" aria-label="Filter trending news by topic">
              {TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className={`topic-chip${topic === activeTopic ? ' is-active' : ''}`}
                  onClick={() => handleTrendingTopicClick(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>

            <div className="trending__toolbar">
              <span className="status-pill">{trendingLoading ? 'Refreshing feed…' : refreshStatus}</span>
              <button type="button" className="link-btn" onClick={handleRefreshFeed} disabled={trendingLoading}>
                {trendingLoading ? 'Refreshing…' : 'Refresh feed'}
              </button>
            </div>

            {trendingError ? <p className="news-card__error">{trendingError}</p> : null}

            <div className="trending__grid" aria-live="polite">
              {trendingLoading && !trendingArticles.length ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <article key={`loading-${index}`} className="news-card news-card--loading">
                    <div className="news-card__image placeholder" />
                    <div className="news-card__body">
                      <div className="placeholder placeholder--line" />
                      <div className="placeholder placeholder--short" />
                      <div className="placeholder placeholder--tiny" />
                    </div>
                  </article>
                ))
              ) : null}

              {!trendingLoading && !visibleArticles.length ? (
                <div className="news-card news-card--empty">
                  <div className="news-card__body">
                    <h3 className="news-card__headline">Live stories are temporarily unavailable.</h3>
                    <p className="news-card__summary">Try refreshing the feed in a moment. The summarizer itself remains fully available.</p>
                  </div>
                </div>
              ) : null}

              {visibleArticles.map((article, index) => (
                <article key={`${article.title || article.headline}-${index}`} className="news-card" style={{ animationDelay: `${index * 70}ms` }}>
                  <div className="news-card__image" style={{ backgroundImage: `url('${article.image || 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=600&q=60'}')` }}>
                    <span className="news-card__category">{article.category || 'News'}</span>
                  </div>
                  <div className="news-card__body">
                    <h3 className="news-card__headline">{article.title || article.headline}</h3>
                    <p className="news-card__summary">{article.description || article.summary || 'Open the source article for the full context.'}</p>
                    <div className="news-card__meta">
                      <span>{article.source || article.provider?.name || 'Live source'}</span>
                      <span>{article.publishedAt || article.pubDate || article.time || 'Recently published'}</span>
                    </div>
                    <div className="news-card__actions">
                      {article.url ? (
                        <a className="news-card__read" href={article.url} target="_blank" rel="noopener noreferrer">
                          Read article
                        </a>
                      ) : null}
                      <button type="button" className="news-card__action" onClick={() => handleUseTrendingArticle(article)}>
                        Summarize this
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about" id="about">
          <div className="section-inner about__inner">
            <div className="section-head">
              <p className="section-head__eyebrow">About the desk</p>
              <h2 className="section-head__title">Fewer words. Same story.</h2>
              <p className="section-head__desc">
                Daily News Summarizer runs a fine-tuned language model on your own hardware to distill long-form
                reporting into a few clear sentences — no cloud subscription, no tracking, just a faster way to
                stay informed.
              </p>
            </div>
            <div className="about__grid">
              <div className="about__card">
                <span className="about__card-icon">⚡</span>
                <h3>Fast</h3>
                <p>Summaries typically file in a few seconds, straight from a locally-run model.</p>
              </div>
              <div className="about__card">
                <span className="about__card-icon">🎯</span>
                <h3>Concise</h3>
                <p>Tuned to keep the facts and cut the filler — the lede, not the length.</p>
              </div>
              <div className="about__card">
                <span className="about__card-icon">🔒</span>
                <h3>Private</h3>
                <p>Articles are processed on-device through the local model. Nothing is stored.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="section-inner footer__inner">
          <div className="footer__brand">
            <span className="masthead__mark">📰</span>
            <span>Daily News Summarizer</span>
          </div>
          <p className="footer__powered">
            Powered by <strong>Flask</strong> · <strong>Ollama</strong> · <strong>Qwen2.5</strong> · <strong>LoRA</strong>
          </p>
          <p className="footer__copy">&copy; {new Date().getFullYear()} Daily News Summarizer. All summaries generated by AI.</p>
        </div>
      </footer>
    </>
  );
}

export default NewsSummarizer;
