/* ============================================================
   IoT Web Book - Main JavaScript
   ============================================================ */

(function() {
  'use strict';

  // --- Theme Toggle ---
  const THEME_KEY = 'iot-book-theme';

  function getPreferredTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored) return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '\u2600' : '\u263E';
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  function initTheme() {
    setTheme(getPreferredTheme());
    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        setTheme(current === 'dark' ? 'light' : 'dark');
      });
    }
  }

  // --- Reading Progress Bar ---
  function initReadingProgress() {
    const bar = document.querySelector('.reading-progress');
    if (!bar) return;

    function updateProgress() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width = Math.min(progress, 100) + '%';
    }

    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // --- Copy Code Buttons ---
  function initCopyButtons() {
    document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const codeBlock = btn.closest('.code-block');
        const code = codeBlock.querySelector('code');
        if (!code) return;

        try {
          await navigator.clipboard.writeText(code.textContent);
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
          }, 2000);
        } catch (err) {
          // Fallback
          const range = document.createRange();
          range.selectNodeContents(code);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('copy');
          sel.removeAllRanges();
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
          }, 2000);
        }
      });
    });
  }

  // --- Table of Contents Highlighting ---
  function initTOCHighlight() {
    const tocLinks = document.querySelectorAll('.toc-list a');
    if (tocLinks.length === 0) return;

    const sections = [];
    tocLinks.forEach(link => {
      const id = link.getAttribute('href');
      if (id && id.startsWith('#')) {
        const el = document.querySelector(id);
        if (el) sections.push({ el, link });
      }
    });

    function updateActive() {
      const scrollY = window.scrollY + 120;
      let currentSection = null;

      for (let i = sections.length - 1; i >= 0; i--) {
        if (sections[i].el.offsetTop <= scrollY) {
          currentSection = sections[i];
          break;
        }
      }

      tocLinks.forEach(l => l.classList.remove('active'));
      if (currentSection) {
        currentSection.link.classList.add('active');
      }
    }

    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  // --- Smooth Scroll for Anchor Links ---
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', e => {
        const target = document.querySelector(link.getAttribute('href'));
        if (target) {
          e.preventDefault();
          const offset = 80;
          const top = target.getBoundingClientRect().top + window.scrollY - offset;
          window.scrollTo({ top, behavior: 'smooth' });
          history.pushState(null, '', link.getAttribute('href'));
        }
      });
    });
  }

  // --- Intersection Observer for Animations ---
  function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-fade-up');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.chapter-card, .part-section').forEach(el => {
      el.style.opacity = '0';
      observer.observe(el);
    });
  }

  // --- Interactive Network Layer Diagram ---
  function initNetworkLayers() {
    document.querySelectorAll('.network-layers').forEach(container => {
      const layers = container.querySelectorAll('.network-layer');
      layers.forEach(layer => {
        // Remove any inline onclick attributes to prevent double-toggle
        layer.removeAttribute('onclick');
        layer.addEventListener('click', () => {
          const wasActive = layer.classList.contains('active');
          layers.forEach(l => l.classList.remove('active'));
          if (!wasActive) {
            layer.classList.add('active');
          }
        });
      });
    });
  }

  // --- Margin Notes ---
  function initMarginNotes() {
    const terms = document.querySelectorAll('.key-term[data-note-id]');
    if (terms.length === 0) return;

    terms.forEach(term => {
      const noteId = term.getAttribute('data-note-id');
      const note = document.getElementById(noteId);
      if (!note) return;

      // Move the note to appear right after the term's parent paragraph
      // (browsers auto-close <p> before <aside>, so we ensure correct placement)
      const parentBlock = term.closest('p, li, div, blockquote');
      if (parentBlock && parentBlock.parentNode) {
        parentBlock.parentNode.insertBefore(note, parentBlock.nextSibling);
      }

      // Click to toggle
      term.addEventListener('click', () => {
        const isVisible = note.classList.contains('visible');
        // Close any other open notes and clear their positioning
        document.querySelectorAll('.margin-note.visible').forEach(n => {
          n.classList.remove('visible');
          n.style.top = '';
        });
        if (!isVisible) {
          note.classList.add('visible');
          // On wide screens, align note vertically with the clicked term
          if (window.innerWidth >= 1400) {
            const contentEl = term.closest('.chapter-content');
            if (contentEl) {
              const termTop = term.getBoundingClientRect().top - contentEl.getBoundingClientRect().top;
              note.style.top = termTop + 'px';
            }
          }
        }
      });
    });

    // Close notes when clicking elsewhere
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.key-term') && !e.target.closest('.margin-note')) {
        document.querySelectorAll('.margin-note.visible').forEach(n => {
          n.classList.remove('visible');
          n.style.top = '';
        });
      }
    });
  }

  // --- Diagram Interactivity (centralized) ---
  function initDiagramInteractivity() {
    // Handle click-to-expand detail panels on SVG diagrams
    document.querySelectorAll('.interactive-diagram[data-expandable]').forEach(diagram => {
      const nodes = diagram.querySelectorAll('[data-detail]');
      nodes.forEach(node => {
        node.style.cursor = 'pointer';
        node.addEventListener('click', () => {
          const detailId = node.getAttribute('data-detail');
          const detailEl = diagram.querySelector('#' + detailId);
          if (!detailEl) return;

          // Toggle
          const isVisible = detailEl.style.display !== 'none';
          // Hide all details in this diagram first
          diagram.querySelectorAll('.diagram-detail-panel').forEach(d => {
            d.style.display = 'none';
          });
          if (!isVisible) {
            detailEl.style.display = 'block';
          }
        });
      });
    });

    // IoT architecture diagram: make layers clickable with detail panels
    document.querySelectorAll('.iot-arch-diagram .arch-node').forEach(node => {
      node.style.cursor = 'pointer';
      node.addEventListener('click', () => {
        const detail = node.querySelector('.arch-detail');
        if (detail) {
          detail.style.display = detail.style.display === 'none' ? 'block' : 'none';
        }
      });
    });
  }

  // --- Quiz Interactivity ---
  function initQuizzes() {
    document.querySelectorAll('.chapter-quiz').forEach(quiz => {
      // Reveal answer button
      const revealBtn = quiz.querySelector('.reveal-link');
      const answerText = quiz.querySelector('.answer-text');
      if (revealBtn && answerText) {
        revealBtn.addEventListener('click', () => {
          answerText.classList.toggle('shown');
          revealBtn.textContent = answerText.classList.contains('shown')
            ? 'Hide Answer' : 'Reveal Answer';
        });
      }

      // Multiple choice option selection
      const options = quiz.querySelectorAll('.quiz-options li');
      options.forEach(opt => {
        opt.addEventListener('click', () => {
          if (quiz.classList.contains('answered')) return;
          quiz.classList.add('answered');
          const isCorrect = opt.hasAttribute('data-correct');
          opt.classList.add(isCorrect ? 'correct' : 'incorrect');
          if (!isCorrect) {
            // Highlight the correct answer
            options.forEach(o => {
              if (o.hasAttribute('data-correct')) o.classList.add('correct');
            });
          }
        });
      });
    });
  }

  // --- Interactive Terminal ---
  function initTerminals() {
    document.querySelectorAll('.interactive-terminal').forEach(terminal => {
      const input = terminal.querySelector('.terminal-input');
      const output = terminal.querySelector('.terminal-output');
      const commands = JSON.parse(terminal.getAttribute('data-commands') || '{}');

      if (!input) return;

      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          const cmd = input.value.trim();
          if (!cmd) return;

          // Show command
          const cmdLine = document.createElement('div');
          cmdLine.innerHTML = '<span class="prompt">$ </span><span class="command">' +
            escapeHtml(cmd) + '</span>';
          output.appendChild(cmdLine);

          // Show response
          const response = commands[cmd] || 'Command not found: ' + cmd;
          const respLine = document.createElement('div');
          respLine.className = 'output';
          respLine.textContent = response;
          output.appendChild(respLine);

          input.value = '';
          output.scrollTop = output.scrollHeight;
        }
      });
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // --- Mobile TOC Toggle ---
  function initMobileTOC() {
    const sidebar = document.querySelector('.chapter-sidebar');
    if (!sidebar) return;

    // Create toggle button for mobile
    const toggle = document.createElement('button');
    toggle.className = 'mobile-toc-toggle';
    toggle.textContent = 'Table of Contents';
    toggle.style.cssText = `
      display: none;
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 50;
      background: var(--text-primary);
      color: var(--text-inverse);
      border: none;
      padding: 10px 20px;
      border-radius: var(--radius-full);
      font-family: var(--font-sans);
      font-size: var(--text-sm);
      font-weight: 500;
      cursor: pointer;
      box-shadow: var(--shadow-lg);
    `;

    document.body.appendChild(toggle);

    const mq = window.matchMedia('(max-width: 1024px)');
    function handleMQ(e) {
      toggle.style.display = e.matches ? 'block' : 'none';
    }
    mq.addEventListener('change', handleMQ);
    handleMQ(mq);

    toggle.addEventListener('click', () => {
      sidebar.style.display = sidebar.style.display === 'block' ? 'none' : 'block';
      if (sidebar.style.display === 'block') {
        sidebar.style.cssText = `
          display: block;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 200;
          background: var(--bg-primary);
          padding: 80px 30px 30px;
          overflow-y: auto;
          max-height: 100vh;
        `;
        // Add close button
        const close = document.createElement('button');
        close.textContent = '\u00D7';
        close.className = 'mobile-toc-close';
        close.style.cssText = `
          position: absolute;
          top: 20px;
          right: 20px;
          background: none;
          border: none;
          font-size: 2rem;
          cursor: pointer;
          color: var(--text-primary);
        `;
        close.addEventListener('click', () => {
          sidebar.style.cssText = '';
          sidebar.style.display = 'none';
          close.remove();
        });
        sidebar.prepend(close);
      }
    });
  }

  // --- Init All ---
  function init() {
    initTheme();
    initReadingProgress();
    initCopyButtons();
    initTOCHighlight();
    initSmoothScroll();
    initScrollAnimations();
    initNetworkLayers();
    initTerminals();
    initMobileTOC();
    initMarginNotes();
    initDiagramInteractivity();
    initQuizzes();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
