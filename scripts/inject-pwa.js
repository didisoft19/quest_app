#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const distIndexPath = path.resolve(__dirname, '../dist/index.html');
const publicDir = path.resolve(__dirname, '../public');
const distDir = path.resolve(__dirname, '../dist');

const PWA_META_TAGS = `<meta name="theme-color" content="#1B7F79">
<meta name="description" content="Explore Nigerian destinations through immersive virtual tours and AI-powered trip planning">
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="Quest" />
<link rel="manifest" href="/manifest.json" />
<link rel="apple-touch-icon" href="/pwa-icons/icon-192x192.png" />
<link rel="icon" href="/favicon.ico" />
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
      navigator.serviceWorker.register('/service-worker.js').then(function(reg) {
        reg.addEventListener('updatefound', function() {
          var newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', function() {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                newWorker.postMessage({ type: 'SKIP_WAITING' });
                window.location.reload();
              }
            });
          }
        });
      });
    });
  }
</script>`;

function injectPWATags() {
  console.log('Injecting PWA meta tags into dist/index.html...');
  
  if (!fs.existsSync(distIndexPath)) {
    console.error('Error: dist/index.html not found. Run expo export first.');
    process.exit(1);
  }
  
  let html = fs.readFileSync(distIndexPath, 'utf-8');
  
  html = html.replace(/<meta name="theme-color"[^>]*>/g, '');
  html = html.replace(/<meta name="description"[^>]*>/g, '');
  html = html.replace(/<link rel="icon"[^>]*>/g, '');
  
  if (html.includes('rel="manifest"')) {
    console.log('PWA tags already present, skipping injection.');
  } else {
    html = html.replace('</head>', `${PWA_META_TAGS}\n</head>`);
    fs.writeFileSync(distIndexPath, html);
    console.log('PWA meta tags injected successfully.');
  }
}

function copyPWAAssets() {
  console.log('Copying PWA assets to dist folder...');
  
  const filesToCopy = [
    'manifest.json',
    'service-worker.js',
    'favicon.ico'
  ];
  
  filesToCopy.forEach(file => {
    const src = path.join(publicDir, file);
    const dest = path.join(distDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`  Copied ${file}`);
    }
  });
  
  const pwaIconsSrc = path.join(publicDir, 'pwa-icons');
  const pwaIconsDest = path.join(distDir, 'pwa-icons');
  
  if (fs.existsSync(pwaIconsSrc)) {
    if (!fs.existsSync(pwaIconsDest)) {
      fs.mkdirSync(pwaIconsDest, { recursive: true });
    }
    const icons = fs.readdirSync(pwaIconsSrc);
    icons.forEach(icon => {
      fs.copyFileSync(
        path.join(pwaIconsSrc, icon),
        path.join(pwaIconsDest, icon)
      );
    });
    console.log(`  Copied ${icons.length} PWA icons`);
  }
}

copyPWAAssets();
injectPWATags();
console.log('PWA build complete!');
