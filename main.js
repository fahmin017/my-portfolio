import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/* ==========================================================================
   FRAME-BY-FRAME CANVAS SCROLL ENGINE
   ========================================================================== */
const FRAME_COUNT = 240;
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d', { alpha: false });

const images = new Array(FRAME_COUNT);
let renderedFrameIndex = -1;
let currentFrame = 0;
let targetFrame = 0;

// Generate all frame URLs
const framePaths = [];
for (let i = 1; i <= FRAME_COUNT; i++) {
  const padded = String(i).padStart(3, '0');
  framePaths.push(`/frames/ezgif-frame-${padded}.jpg`);
}

// Find nearest loaded frame if current target frame is still decoding
function getClosestLoadedImage(index) {
  if (images[index] && images[index].complete && images[index].naturalWidth > 0) {
    return images[index];
  }
  for (let offset = 1; offset < FRAME_COUNT; offset++) {
    const left = index - offset;
    if (left >= 0 && images[left] && images[left].complete && images[left].naturalWidth > 0) {
      return images[left];
    }
    const right = index + offset;
    if (right < FRAME_COUNT && images[right] && images[right].complete && images[right].naturalWidth > 0) {
      return images[right];
    }
  }
  return null;
}

// Draw image covering the entire canvas while maintaining aspect ratio and centering
function drawFrame(img) {
  ctx.fillStyle = '#07030a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!img) return;

  const imgW = img.naturalWidth || 1280;
  const imgH = img.naturalHeight || 720;
  const scale = Math.max(canvas.width / imgW, canvas.height / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const drawX = (canvas.width - drawW) / 2;
  const drawY = (canvas.height - drawH) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

// Render specific frame index
function renderFrame(index) {
  const img = getClosestLoadedImage(index);
  if (img) {
    drawFrame(img);
    renderedFrameIndex = index;
  }
}

// Responsive canvas resize with DPR support
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;

  const frameToDraw = renderedFrameIndex >= 0 ? renderedFrameIndex : 0;
  renderFrame(frameToDraw);
}

// Preload all frames asynchronously
function preloadFrames() {
  for (let i = 0; i < FRAME_COUNT; i++) {
    const img = new Image();
    img.src = framePaths[i];
    img.onload = () => {
      if (renderedFrameIndex === -1 && i === 0) {
        renderFrame(0);
      } else if (Math.round(currentFrame) === i && renderedFrameIndex !== i) {
        renderFrame(i);
      }
    };
    images[i] = img;
  }
}

/* ==========================================================================
   LENIS SMOOTH SCROLL INTEGRATION
   ========================================================================== */
const lenis = new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
  wheelMultiplier: 0.95,
  touchMultiplier: 1.5,
  infinite: false,
});

// Update scroll progress mapped to the 240 frames
function updateProgress(scrollY) {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0;
  targetFrame = progress * (FRAME_COUNT - 1);

  // Update active nav links
  updateActiveNavLink();
}

lenis.on('scroll', (e) => {
  updateProgress(e.scroll);
});

window.addEventListener('scroll', () => {
  updateProgress(window.scrollY);
}, { passive: true });

// Animation Loop: smooth frame interpolation with requestAnimationFrame
function animate(time) {
  lenis.raf(time);

  const delta = targetFrame - currentFrame;
  if (Math.abs(delta) > 0.001) {
    currentFrame += delta * 0.12;
  } else {
    currentFrame = targetFrame;
  }

  const targetIndex = Math.round(currentFrame);
  if (targetIndex !== renderedFrameIndex) {
    renderFrame(targetIndex);
  }

  requestAnimationFrame(animate);
}

// Start Canvas Engine
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
preloadFrames();
requestAnimationFrame(animate);

/* ==========================================================================
   INTERACTIVE NAVIGATION & SCROLL TO ANCHORS
   ========================================================================== */
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function (e) {
    const targetId = this.getAttribute('href');
    if (targetId === '#') return;
    const targetElem = document.querySelector(targetId);
    if (targetElem) {
      e.preventDefault();
      lenis.scrollTo(targetElem, { offset: -60, duration: 1.4 });
    }
  });
});

function updateActiveNavLink() {
  const sections = ['home', 'about', 'projects', 'skills', 'contact'];
  const scrollPos = window.scrollY + 200;

  for (const id of sections) {
    const section = document.getElementById(id);
    if (section) {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        document.querySelectorAll('.nav-link').forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
        break;
      }
    }
  }
}

/* ==========================================================================
   INTERACTIVE PROJECT MODAL (LIGHTBOX)
   ========================================================================== */
const projectData = {
  ml: {
    title: 'Customer Churn & Predictive Neural Engine',
    category: 'Machine Learning • Python',
    image: '/projects/ml_model.jpg',
    specs: [
      { label: 'Model Accuracy', value: '96.8%' },
      { label: 'F1 Score', value: '0.952' },
      { label: 'Training Loss', value: '0.124 Min' },
    ],
    description:
      'Developed an end-to-end predictive machine learning solution to forecast enterprise customer attrition before contract renewals. Implemented deep neural network architectures and ensemble gradient boosted trees (XGBoost) with SHAP (SHapley Additive exPlanations) values to empower retention teams with clear interpretability and actionable intervention scores.',
    tools: ['Python', 'Scikit-Learn', 'PyTorch', 'Pandas', 'Seaborn', 'SHAP'],
  },
  powerbi: {
    title: 'Global Enterprise Revenue Intelligence',
    category: 'Business Intelligence • Power BI',
    image: '/projects/powerbi_dashboard.jpg',
    specs: [
      { label: 'Tracked Revenue', value: '$412M' },
      { label: 'Net Profit', value: '$98M (24.5%)' },
      { label: 'Enterprise Clients', value: '1,150' },
    ],
    description:
      'Engineered an executive business intelligence suite deployed across leadership boards to monitor global revenue, profit margins, and regional sales distribution in real time. Formulated complex DAX calculations, dynamic row-level security (RLS), and star-schema dimensional modeling connecting disparate ERP and CRM databases.',
    tools: ['Power BI', 'DAX Measures', 'SQL Server', 'Power Query (M)', 'Data Modeling'],
  },
  tableau: {
    title: 'Infrastructure & Node Dynamics Visualization',
    category: 'Visual Analytics • Tableau',
    image: '/projects/tableau_analytics.jpg',
    specs: [
      { label: 'Live Active Nodes', value: '8.4K' },
      { label: 'Average Latency', value: '21ms' },
      { label: 'Global Hubs', value: 'NYC, London, Tokyo, Singapore' },
    ],
    description:
      'Architected a 3D geospatial interactive Tableau visualizer illustrating real-time network traffic flow, server node saturation, and latency bottlenecks. Utilized Level of Detail (LOD) expressions, parameter-driven forecasting, and automated data pipelines to provide DevOps and infrastructure teams instantaneous operational visibility.',
    tools: ['Tableau Desktop', 'Tableau Server', 'LOD Calculations', 'Geospatial Mapping', 'Python ETL'],
  },
};

const modal = document.getElementById('project-modal');
const modalContent = document.getElementById('modal-content');
const modalClose = document.getElementById('modal-close');

function openModal(projectId) {
  const p = projectData[projectId];
  if (!p) return;

  const specsHtml = p.specs
    .map(
      (s) => `
      <div class="modal-spec-item">
        <span class="modal-spec-label">${s.label}</span>
        <span class="modal-spec-value">${s.value}</span>
      </div>`
    )
    .join('');

  const toolsHtml = p.tools.map((t) => `<span class="skill-pill">${t}</span>`).join('');

  modalContent.innerHTML = `
    <div class="modal-img-wrap">
      <img src="${p.image}" alt="${p.title}" />
    </div>
    <div class="modal-header-info">
      <span class="tag-accent">${p.category}</span>
    </div>
    <h2 class="modal-title">${p.title}</h2>
    <div class="modal-specs-grid">
      ${specsHtml}
    </div>
    <p class="modal-long-desc">${p.description}</p>
    <div class="card-footer">
      ${toolsHtml}
    </div>
  `;

  modal.classList.add('active');
}

function closeModal() {
  modal.classList.remove('active');
}

document.querySelectorAll('.project-card').forEach((card) => {
  card.addEventListener('click', () => {
    const pid = card.getAttribute('data-project');
    openModal(pid);
  });
});

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal.classList.contains('active')) {
    closeModal();
  }
});

/* ==========================================================================
   CONTACT FORM SUBMISSION FEEDBACK
   ========================================================================== */
const contactForm = document.getElementById('portfolio-contact-form');
const formFeedback = document.getElementById('form-feedback');

if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    formFeedback.className = 'form-feedback success';
    formFeedback.textContent = `Thank you, ${name}! Your inquiry has been sent. Muhammed will be in touch soon.`;
    contactForm.reset();
    setTimeout(() => {
      formFeedback.textContent = '';
    }, 6000);
  });
}
